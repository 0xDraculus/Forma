import zipfile,hashlib,subprocess,io,tarfile,lzma
from pathlib import Path
def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()
build=Path('build')
deps=Path('../setup/deps')
node=deps/'node.exe'
assert digest(node)=='48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'
files={k:build/k for k in ['panel.html','panel.js','host.cjs','licenses.txt']}
for k in ['app.js','phone.js','index.html','bold.ttf','regular.ttf','icon180.png','icon192.png','icon512.png','manifest.webmanifest','NOTICES.txt']:
    files['web/'+k]=build/'web'/k
with zipfile.ZipFile(build/'phone.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    for name,source in files.items():out.write(source,name)
    out.write(node,'node.exe')
with zipfile.ZipFile(build/'phone.zip') as z:
    assert not z.testzip()
print('Windows payload OK',flush=True)
runtime=deps/'node'
assert runtime.read_bytes()[:5]==b'\x7fELF\x02' and runtime.read_bytes()[18:20]==b'>\x00'
archive=deps/'mint.tar.xz'
assert digest(archive)=='e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17'
with tarfile.open(archive) as arc:
    assert arc.extractfile('node-v24.24.0-linux-x64/bin/node').read()==runtime.read_bytes()
data={'opt/forma-iphone/'+k:(v.read_bytes(),0o644) for k,v in files.items()}
data['opt/forma-iphone/node']=(runtime.read_bytes(),0o755)
data['opt/forma-iphone/open']=(b"""#!/bin/sh
set -eu
unset NODE_OPTIONS NODE_PATH
cd /opt/forma-iphone
if ! ./node host.cjs; then
  if command -v zenity >/dev/null; then zenity --error --text="Forma for iPhone could not open. Check port 43822."; fi
  exit 1
fi
exec xdg-open 'http://127.0.0.1:43822/'
""",0o755)
data['usr/share/icons/hicolor/192x192/apps/forma-iphone.png']=((build/'web/icon192.png').read_bytes(),0o644)
data['usr/share/applications/forma-iphone.desktop']=(b"""[Desktop Entry]
Type=Application
Name=Forma for iPhone
Comment=Connect an iPhone to Forma over your home Wi-Fi
Exec=/opt/forma-iphone/open
Icon=forma-iphone
Terminal=false
Categories=Utility;
StartupNotify=false
""",0o644)
data['usr/share/doc/forma-iphone/copyright']=((build/'licenses.txt').read_bytes()+b'\n'+(build/'web/NOTICES.txt').read_bytes(),0o644)
control=f"""Package: forma-iphone
Version: 1.0.0-1
Architecture: amd64
Maintainer: Forma Home <local@localhost>
Section: utils
Priority: optional
Installed-Size: {sum((len(blob)+1023)//1024 for blob,mode in data.values())}
Depends: libc6 (>= 2.28), libstdc++6 (>= 8), libgcc-s1, xdg-utils
Description: iPhone companion for Forma Home
 Local Safari web app, QR setup and optional encrypted sync relay.
"""
def archive(items):
    raw=io.BytesIO()
    with tarfile.open(mode='w',fileobj=raw,format=tarfile.GNU_FORMAT) as out:
        for name,(blob,mode) in sorted(items.items()):
            f=tarfile.TarInfo('./'+name);f.mode=mode;f.size=len(blob);f.uname=f.gname='root'
            out.addfile(f,io.BytesIO(blob))
    return lzma.compress(raw.getvalue(),preset=3)
members=[('debian-binary',b'2.0\n'),('control.tar.xz',archive({'control':(control.encode(),0o644)})),('data.tar.xz',archive(data))]
with open(build/'Forma-iPhone-LinuxMint-amd64.deb','wb') as fp:
    fp.write(b'!<arch>\n')
    for name,blob in members:
        header=f'{name:<16}{0:<12}{0:<6}{0:<6}{"100644":<8}{len(blob):<10}'+chr(96)+'\n'
        assert len(header)==60
        fp.write(header.encode()+blob)
        if len(blob)%2:fp.write(b'\n')
with tarfile.open(fileobj=io.BytesIO(members[-1][1]),mode='r:xz') as tf:
    for name,(blob,mode) in data.items():
        assert tf.getmember('./'+name).mode==mode and tf.extractfile('./'+name).read()==blob
print('Mint package contents and launcher permissions OK')
