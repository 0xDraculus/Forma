$ErrorActionPreference='Stop'
$env:JAVA_HOME=(Get-ChildItem -LiteralPath 'deps\java' -Directory | Select-Object -First 1).FullName
$jdk=Join-Path $env:JAVA_HOME 'bin'
$bt=(Resolve-Path -LiteralPath 'deps\build\android-15').Path
$stage=(Resolve-Path -LiteralPath 'build\android').Path
$jar=(Resolve-Path -LiteralPath 'deps\android.jar').Path
$env:ANDROID_USER_HOME=Join-Path $stage 'android-prefs'
$env:ANDROID_SDK_HOME=$stage
$env:JAVA_TOOL_OPTIONS='-Duser.home="'+$stage+'"'
function Confirm-AndroidTool([string]$step){if($LASTEXITCODE -ne 0){throw "$step failed ($LASTEXITCODE)"}}
New-Item -ItemType Directory -Force -Path "$stage\classes","$stage\dex" |Out-Null
& "$bt\aapt2.exe" compile --dir android/res -o "$stage\res.zip"
Confirm-AndroidTool 'Resources'
& "$bt\aapt2.exe" link -o "$stage\app.apk" --manifest android/AndroidManifest.xml -I $jar -A "$stage\assets" "$stage\res.zip" --min-sdk-version 26 --target-sdk-version 35
Confirm-AndroidTool 'Link'
& "$jdk\javac.exe" -source 8 -target 8 -encoding UTF-8 -bootclasspath "$jar;$bt\core-lambda-stubs.jar" -d "$stage\classes" android/Main.java
Confirm-AndroidTool 'Java'
& "$jdk\jar.exe" cf "$stage\classes.jar" -C "$stage\classes" .
Confirm-AndroidTool 'Classes'
& "$jdk\java.exe" -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --release --min-api 26 --lib $jar --output "$stage\dex" "$stage\classes.jar"
Confirm-AndroidTool 'D8'
python -c "import zipfile;z=zipfile.ZipFile('build/android/app.apk','a');z.write('build/android/dex/classes.dex','classes.dex',zipfile.ZIP_DEFLATED);z.close()"
Confirm-AndroidTool 'DEX packaging'
& "$bt\zipalign.exe" -f -p 4 "$stage\app.apk" "$stage\aligned.apk"
Confirm-AndroidTool 'Align'
& "$bt\aapt.exe" dump badging "$stage\aligned.apk" | Select-String 'package:|sdkVersion|targetSdkVersion|launchable-activity|application-label:|uses-permission:|supports-screens:'
Confirm-AndroidTool 'Metadata'
$private=Join-Path (Get-Location) 'private'
$store=Join-Path $private 'forma-android.p12'
$protected=Join-Path $private 'forma-android.dpapi'
if(!(Test-Path -LiteralPath $private)){New-Item -ItemType Directory -Path $private | Out-Null}
if(!(Test-Path -LiteralPath $protected)){
 if(Test-Path -LiteralPath $store){throw 'Missing password file. Signing store preserved.'}
 $random=[System.Security.Cryptography.RandomNumberGenerator]::GetBytes(36)
 $secret=ConvertTo-SecureString -AsPlainText -Force -String ([Convert]::ToBase64String($random))
 ConvertFrom-SecureString $secret|Set-Content -Encoding ascii -LiteralPath $protected
}
$secure=ConvertTo-SecureString -String ((Get-Content -Raw -LiteralPath $protected).Trim())
$pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try{
 $env:FORMA_ANDROID_SIGN=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
 if(!(Test-Path -LiteralPath $store)){
  & "$jdk\keytool.exe" -genkeypair -alias forma -keystore $store -storetype PKCS12 -storepass:env FORMA_ANDROID_SIGN -keypass:env FORMA_ANDROID_SIGN -keyalg RSA -keysize 3072 -sigalg SHA256withRSA -validity 12000 -dname 'CN=Forma Home, OU=Local Android Distribution'
  Confirm-AndroidTool 'Create Forma-only Android key'
 }
 & "$jdk\java.exe" -jar "$bt\lib\apksigner.jar" sign --ks $store --ks-type PKCS12 --ks-key-alias forma --ks-pass env:FORMA_ANDROID_SIGN --key-pass env:FORMA_ANDROID_SIGN --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out build/Forma-Android.apk "$stage\aligned.apk"
 Confirm-AndroidTool 'Sign'
}finally{
 $env:FORMA_ANDROID_SIGN=$null
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
& "$jdk\java.exe" -jar "$bt\lib\apksigner.jar" verify --verbose --print-certs build/Forma-Android.apk
Confirm-AndroidTool 'Signature check'
& "$bt\zipalign.exe" -c 4 build/Forma-Android.apk
Confirm-AndroidTool 'Verify alignment'
python -c "import pathlib,zipfile;z=zipfile.ZipFile('build/Forma-Android.apk');assert not z.testzip(); assert z.read('classes.dex')[:4]==b'dex\n';files=list(pathlib.Path('build/android/assets').iterdir());assert all(p.read_bytes()==z.read('assets/'+p.name) for p in files);assert not any(s.endswith(('.p12','.dpapi','.pem','.jks')) for s in z.namelist());print('PASS all assets identical',z.namelist())"
Confirm-AndroidTool 'APK checks'
Get-Item -LiteralPath build/Forma-Android.apk | Select-Object Name,Length
