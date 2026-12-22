from pathlib import Path
import re,shutil,json,zipfile,plistlib,hashlib,struct
root=Path('build/Forma-iPhone')
app=root/'Forma'
project=root/'Forma.xcodeproj'
icon=app/'Assets.xcassets'/'AppIcon.appiconset'
icon.mkdir(exist_ok=True,parents=True)
project.mkdir(exist_ok=True,parents=True)
shutil.copyfile('Apple/Phone.swift',app/'Phone.swift')
shutil.copytree('build/web',app/'web',dirs_exist_ok=True)
img=Path('build/icon1024.png').read_bytes()
assert struct.unpack('>II',img[16:24])==(1024,1024) and img[25]==2
(icon/'Icon.png').write_bytes(img)
def jsonfile(path,d):
    path.write_text(json.dumps(d,indent=2)+'\n',encoding='utf8')
common={'info':{'author':'xcode','version':1}}
jsonfile(icon.parent/'Contents.json',common)
jsonfile(icon/'Contents.json',{**common,'images':[{'filename':'Icon.png','idiom':'universal','platform':'ios','size':'1024x1024'}]})
privacy={'NSPrivacyTracking':False,'NSPrivacyTrackingDomains':[],'NSPrivacyCollectedDataTypes':[],'NSPrivacyAccessedAPITypes':[]}
info={
 'CFBundleDevelopmentRegion':'$(DEVELOPMENT_LANGUAGE)','CFBundleDisplayName':'Forma Home','CFBundleExecutable':'$(EXECUTABLE_NAME)',
 'CFBundleIdentifier':'$(PRODUCT_BUNDLE_IDENTIFIER)','CFBundleInfoDictionaryVersion':'6.0','CFBundleName':'$(PRODUCT_NAME)',
 'CFBundlePackageType':'APPL','CFBundleShortVersionString':'$(MARKETING_VERSION)','CFBundleVersion':'$(CURRENT_PROJECT_VERSION)',
 'LSRequiresIPhoneOS':True,'UILaunchScreen':{},'UIUserInterfaceStyle':'Dark','UIStatusBarStyle':'UIStatusBarStyleLightContent',
 'UIApplicationSceneManifest':{'UIApplicationSupportsMultipleScenes':False,'UISceneConfigurations':{}},
 'UISupportedInterfaceOrientations':['UIInterfaceOrientationPortrait','UIInterfaceOrientationLandscapeLeft','UIInterfaceOrientationLandscapeRight'],
 'NSLocalNetworkUsageDescription':'Forma syncs your records with your home computer when you choose Sync now or Auto-sync.',
 'NSAppTransportSecurity':{'NSAllowsLocalNetworking':True,'NSExceptionDomains':{k:{'NSExceptionAllowsInsecureHTTPLoads':True} for k in ('192.168.0.0/16','172.16.0.0/12','10.0.0.0/8')}}}
for n,d in [('Info.plist',info),('PrivacyInfo.xcprivacy',privacy)]:
    (app/n).write_bytes(plistlib.dumps(d))
    assert plistlib.loads((app/n).read_bytes())==d
objects={}
def ref(n):
    return 'F07A'+str(n).zfill(20)
def put(n,kind,content):
    objects[n]='{ isa = '+kind+'; '+content+' };'
def refs(*ids):
    return '('+''.join(ref(i)+', ' for i in ids)+')'
for i,name,kind in [(1,'Phone.swift','sourcecode.swift'),(2,'web','folder'),(3,'Assets.xcassets','folder.assetcatalog'),(4,'Info.plist','text.plist.xml'),(5,'PrivacyInfo.xcprivacy','text.xml')]:
    put(i,'PBXFileReference',f'lastKnownFileType = {kind}; path = "{name}"; sourceTree = "<group>";')
    if i!=4: put(i+10,'PBXBuildFile',f'fileRef = {ref(i)};')
    assert (app/name).exists()
put(6,'PBXFileReference','explicitFileType = wrapper.application; includeInIndex = 0; path = Forma.app; sourceTree = BUILT_PRODUCTS_DIR;')
put(20,'PBXGroup',f'children = {refs(21,22)}; sourceTree = "<group>";')
put(21,'PBXGroup',f'children = {refs(1,2,3,4,5)}; path = Forma; sourceTree = "<group>";')
put(22,'PBXGroup',f'children = {refs(6)}; name = Products; sourceTree = "<group>";')
for i,k,ids in [(30,'Sources',[11]),(31,'Frameworks',[]),(32,'Resources',[12,13,15])]:
    put(i,'PBX'+k+'BuildPhase',f'buildActionMask = 2147483647; files = {refs(*ids)}; runOnlyForDeploymentPostprocessing = 0;')
settingsProject='SDKROOT = iphoneos; IPHONEOS_DEPLOYMENT_TARGET = 16.0; CLANG_ENABLE_MODULES = YES; CLANG_ENABLE_OBJC_ARC = YES; SWIFT_VERSION = 5.0; ENABLE_USER_SCRIPT_SANDBOXING = YES;'
settingsTarget='ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon; CODE_SIGN_STYLE = Automatic; CURRENT_PROJECT_VERSION = 1; MARKETING_VERSION = 1.1.0; GENERATE_INFOPLIST_FILE = NO; INFOPLIST_FILE = Forma/Info.plist; PRODUCT_BUNDLE_IDENTIFIER = local.formahome.iphone.k91e7; PRODUCT_NAME = "$(TARGET_NAME)"; TARGETED_DEVICE_FAMILY = 1; SUPPORTED_PLATFORMS = "iphoneos iphonesimulator"; SUPPORTS_MACCATALYST = NO; SWIFT_VERSION = 5.0;'
for i,settings in [(40,settingsProject),(43,settingsTarget)]:
    for j,mode,extra in [(i,'Debug','SWIFT_OPTIMIZATION_LEVEL = "-Onone"; DEBUG_INFORMATION_FORMAT = dwarf;'),(i+1,'Release','SWIFT_OPTIMIZATION_LEVEL = "-O"; DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym";')]:
        put(j,'XCBuildConfiguration','buildSettings = { '+settings+' '+extra+' }; name = '+mode+';')
    put(i+2,'XCConfigurationList',f'buildConfigurations = {refs(i,i+1)}; defaultConfigurationIsVisible = 0; defaultConfigurationName = Release;')
put(50,'PBXNativeTarget',f'buildConfigurationList = {ref(45)}; buildPhases = {refs(30,31,32)}; buildRules = (); dependencies = (); name = Forma; productName = Forma; productReference = {ref(6)}; productType = "com.apple.product-type.application";')
put(51,'PBXProject','attributes = { BuildIndependentTargetsInParallel = 1; LastSwiftUpdateCheck = 1600; LastUpgradeCheck = 1600; }; '+f'buildConfigurationList = {ref(42)}; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; hasScannedForEncodings = 0; knownRegions = (en, Base,); mainGroup = {ref(20)}; productRefGroup = {ref(22)}; projectDirPath = ""; projectRoot = ""; targets = {refs(50)};')
pbx='// !$*UTF8*$!\n{\n archiveVersion = 1;\n classes = {};\n objectVersion = 56;\n objects = {\n'
pbx+=''.join('  '+ref(i)+' = '+obj+'\n' for i,obj in sorted(objects.items()))+' };\n rootObject = '+ref(51)+';\n}\n'
assert set(re.findall(r'F07A[0-9]{20}',pbx))==set(ref(i) for i in objects)
(project/'project.pbxproj').write_text(pbx,encoding='utf8')
(root/'README.md').write_text("""# Forma Home for iPhone

## تشغيل المشروع
تحتاج جهاز Mac عليه Xcode حديث. افتح ملف Forma.xcodeproj واختر الهدف Forma، ثم اختر فريقك من Signing & Capabilities. غيّر Bundle Identifier إذا طلب Xcode معرّفًا مختلفًا. وصّل آيفون بنظام iOS 16 أو أحدث واختره من قائمة الأجهزة واضغط Run. وافق على وضع المطور إذا طلب الجهاز ذلك. الحساب الشخصي المجاني يُجدد التوقيع دوريًا وفق شروط Apple.

بعد البناء والتثبيت، يفتح التطبيق محليًا من دون كمبيوتر. المزامنة اختيارية. شغّل Forma Home على الكمبيوتر واختر Settings & Data Vault ثم Home network ثم Enable home sync. اكتب عنوان شبكة البيت والمنفذ ورمز الاقتران على الهاتف واسمح باتصال الشبكة المحلية. اضغط Sync now. خذ نسخة احتياطية قبل حذف أي تطبيق.

## Build

Use a recent Xcode on macOS. Open Forma.xcodeproj, select the Forma target and use your own signing team. Set a unique bundle identifier if needed. Select an iPhone running iOS 16 or later and press Run. Xcode can also use the simulator. There are no package downloads or signing identities in this project. The build includes the complete UI, fonts and 176 exercises. A SwiftUI shell loads the bundled Expo Web app in WKWebView. A native bridge handles encrypted home sync requests over Wi-Fi. No account, analytic service, public hosting or developer certificate is bundled.

The Windows build environment validated the project structure, resource references and web payload. Actual Xcode compilation, signing and physical iPhone testing require Apple tooling. See [Apple developer account options](https://developer.apple.com/help/account/basics/about-your-developer-account/).
""",encoding='utf8')
with zipfile.ZipFile('build/Forma-iPhone-Xcode.zip','w',compression=zipfile.ZIP_DEFLATED) as archive:
    for file in sorted(root.rglob('*')):
        if file.is_file():archive.write(file,file.relative_to(root.parent).as_posix())
with zipfile.ZipFile('build/Forma-iPhone-Xcode.zip') as archive:
    assert archive.testzip() is None
    assert all(not n.endswith(('.p12','.mobileprovision','.dpapi')) for n in archive.namelist())
    print('PASS project files, native resources, iPhone-only target, plists and complete zip,',len(archive.namelist()),'files')
