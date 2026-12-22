$ErrorActionPreference='Stop'
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /optimize+ /target:winexe /platform:x64 '/win32icon:..\setup\build\forma.ico' /reference:System.IO.Compression.dll /reference:System.Windows.Forms.dll '/resource:build\phone.zip,payload' '/out:build\Forma-iPhone-Windows-x64.exe' /codepage:65001 Start.cs
if($LASTEXITCODE -ne 0){throw 'Compiler error'}
$test=Start-Process -FilePath (Resolve-Path -LiteralPath 'build\Forma-iPhone-Windows-x64.exe').Path -ArgumentList '--check' -PassThru -WindowStyle Hidden
if(!$test.WaitForExit(40000) -or $test.ExitCode -ne 0){throw 'Launcher self test failed'}
Get-Item -LiteralPath 'build\Forma-iPhone-Windows-x64.exe'|Select-Object Name,Length
