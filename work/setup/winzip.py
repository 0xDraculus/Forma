from pathlib import Path
import zipfile,hashlib
with zipfile.ZipFile('build/payload.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
    base=Path('build/desktop')
    for f in base.rglob('*'):
        if f.is_file():out.write(f,f.relative_to(base))
    out.write('build/Forma.exe','Forma.exe')
    assert hashlib.sha256(Path('deps/node.exe').read_bytes()).hexdigest()=='48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'
    out.write('deps/node.exe','node.exe')
    out.write('deps/LICENSE','LICENSE.txt')
with zipfile.ZipFile('build/payload.zip') as z:
    assert z.testzip() is None
    print('PASS Windows payload:',z.namelist())
