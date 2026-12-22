$ErrorActionPreference='Stop'
$csc='C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$opts=@('/nologo','/optimize+','/target:winexe','/platform:x64','/win32icon:build\forma.ico','/reference:System.IO.Compression.dll','/reference:System.Windows.Forms.dll','/reference:Microsoft.CSharp.dll','/reference:System.Drawing.dll')
& $csc @opts '/out:build\Forma.exe' Forma.cs
if($LASTEXITCODE -ne 0){throw 'Launcher compile failed'}
python winzip.py
if($LASTEXITCODE -ne 0){throw 'Payload failed'}
& $csc @opts '/define:SETUP' '/resource:build\payload.zip,payload' '/out:build\Forma-Setup-Windows-x64.exe' Forma.cs
if($LASTEXITCODE -ne 0){throw 'Setup compile failed'}
$setup=Start-Process -FilePath (Resolve-Path 'build\Forma-Setup-Windows-x64.exe').Path -ArgumentList '--verify-package' -PassThru -WindowStyle Hidden -Wait
if($setup.ExitCode -ne 0){throw 'Extract test failed'}
$launch=Start-Process -FilePath (Resolve-Path 'build\test-install\Forma.exe').Path -ArgumentList '--verify-package' -PassThru -WindowStyle Hidden
if(!$launch.WaitForExit(30000) -or $launch.ExitCode -ne 0){throw 'Launcher verification failed'}
Get-Item -LiteralPath '.\build\Forma-Setup-Windows-x64.exe'|Select-Object Name,Length
