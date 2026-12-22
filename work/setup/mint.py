import os,sys,lzma,io,tarfile,hashlib,time,struct
from pathlib import Path
from collections import OrderedDict
D=Path('deps')
runtime=(D/'node').read_bytes()
assert runtime[:5]==b'\x7fELF\x02' and runtime[18:20]==b'>\x00'
files={}
def add(file,blob,exec=False):
    files[file]=(blob if type(blob)==bytes else blob.encode('utf8'),0o755 if exec else 0o644)
root=Path('build/desktop')
for file in root.rglob('*'):
    if file.is_file(): add('opt/forma-home/'+file.relative_to(root).as_posix(),file.read_bytes())
add('opt/forma-home/node',runtime,True)
add('usr/share/doc/forma-home/copyright',(D/'LICENSE').read_bytes()+b'\n'+(root/'NOTICES.txt').read_bytes()+b'\n'+(root/'desktop/THIRD-PARTY-NOTICES.txt').read_bytes())
for size in (32,48,64,128,256,512):
    add(f'usr/share/icons/hicolor/{size}x{size}/apps/forma-home.png',Path(f'build/icon{size}.png').read_bytes())
add('usr/share/applications/forma-home.desktop','''[Desktop Entry]
Type=Application
Name=Forma Home
Comment=Daily planner, gym and health log
Comment[ar]=التمارين والمهام والصحة
Exec=/opt/forma-home/open
TryExec=/opt/forma-home/open
Icon=forma-home
Terminal=false
Categories=Office;Utility;
StartupNotify=false
Keywords=Gym;Fitness;Health;Planner;Tasks;
''')
add('opt/forma-home/open','''#!/bin/sh
set -eu
umask 077
cd /opt/forma-home
data="${XDG_DATA_HOME:-$HOME/.local/share}/forma-home"
unset NODE_OPTIONS NODE_PATH
if ! ./node ./launch.cjs "$data" 43821; then
  if command -v zenity >/dev/null; then zenity --error --text="Forma could not start. Check local port 43821 and your data folder."; fi
  exit 1
fi
exec xdg-open 'http://127.0.0.1:43821/'
''',True)
def tar(entries):
    buf=io.BytesIO()
    with tarfile.open(fileobj=buf,mode='w',format=tarfile.GNU_FORMAT) as z:
        dirs=set()
        for path,(data,mode) in sorted(entries.items()):
            for parent in reversed(Path(path).parents):
                name=parent.as_posix()
                if name!='.' and name not in dirs:
                    t=tarfile.TarInfo('./'+name+'/')
                    t.type=tarfile.DIRTYPE;t.mode=0o755;t.uname=t.gname='root'
                    z.addfile(t);dirs.add(name)
            t=tarfile.TarInfo('./'+path);t.size=len(data);t.mode=mode;t.uname=t.gname='root'
            z.addfile(t,io.BytesIO(data))
    return lzma.compress(buf.getvalue(),preset=3)
size=sum((len(d)+1023)//1024 for d,_ in files.values())
control=f"""Package: forma-home
Version: 1.1.0-1
Architecture: amd64
Maintainer: Forma Home <local@localhost>
Section: utils
Priority: optional
Installed-Size: {size}
Depends: libc6 (>= 2.28), libstdc++6 (>= 8), libgcc-s1, xdg-utils
Description: Forma Home local planner and exercise library
 Desktop workspace with 176 exercises, plans, study, work and health logs.
 Includes a local runtime and optional encrypted home sync.
"""
checks=''.join(hashlib.md5(data).hexdigest()+'  '+name+'\n' for name,(data,_) in sorted(files.items()))
members=[('debian-binary',b'2.0\n'),('control.tar.xz',tar({'control':(control.encode(),0o644),'md5sums':(checks.encode(),0o644)})),('data.tar.xz',tar(files))]
deb=Path('build/Forma-Setup-LinuxMint-amd64.deb')
with deb.open('wb') as w:
    w.write(b'!<arch>\n')
    for name,data in members:
        w.write(f'{name:<16}{0:<12}{0:<6}{0:<6}{"100644":<8}{len(data):<10}''\x60\n'.encode('ascii'))
        w.write(data)
        if len(data)%2:w.write(b'\n')
with deb.open('rb') as fp:
    assert fp.read(8)==b'!<arch>\n'
    for name,data in members:
        hdr=fp.read(60)
        assert hdr[:16].strip().decode()==name and hdr[-2:]==b'\x60\n'
        n=int(hdr[48:58])
        content=fp.read(n)
        assert data==content
        if n%2:fp.read(1)
        if name=='data.tar.xz':
            with tarfile.open(fileobj=io.BytesIO(content),mode='r:xz') as z:
                for item,(blob,mode) in files.items():
                    rec=z.getmember('./'+item)
                    assert rec.mode==mode and z.extractfile(rec).read()==blob
print('PASS Linux DEB container, control and every file, launcher permissions, Node ELF x86-64, menu and icons:',deb.stat().st_size)
