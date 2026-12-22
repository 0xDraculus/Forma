from pathlib import Path
import hashlib,zipfile,subprocess,concurrent.futures,tarfile,re,os,time
D=Path('deps')
D.mkdir(exist_ok=True)
def request(url,chunk=None):
    args=['curl.exe','-q','--proto','=https','-fsSL','--max-time','60','--retry','1']
    if chunk: args+=['--range',chunk]
    return subprocess.check_output(args+[url])
def nodehash(name):
    return next(x.split()[0] for x in Path('node.sha256').read_text().splitlines() if x.endswith('  '+name))
def download(url,name,size,expected):
    target=D/name
    def verify(f):
        return hashlib.new('sha1' if len(expected)==40 else 'sha256',f.read_bytes()).hexdigest()==expected.strip().lower()
    if target.exists() and verify(target):
        print('verified cached',name,flush=True)
        return
    if not size:
        size=int(re.search(rb'/(\d+)',subprocess.check_output(['curl.exe','-q','-fsSL','--max-time','40','--range','0-7','--write-out','%header{content-range}','-o','NUL',url]))[1])
    def getpart(start):
        stop=min(size,start+2097152)-1
        part=D/(name+'.'+str(start))
        if part.is_file() and part.stat().st_size==stop+1-start:return part
        for i in range(4):
            try:
                data=request(url,f'{start}-{stop}')
                if len(data)==stop+1-start:
                    part.write_bytes(data)
                    return part
                if len(data)==size:
                    part.write_bytes(data[start:stop+1])
                    return part
            except subprocess.CalledProcessError:pass
            time.sleep(i+1)
        raise Exception((name,start))
    print('fetching',name,size,flush=True)
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        parts=list(ex.map(getpart,range(0,size,2097152)))
    with target.open('wb') as out:
        for part in parts:out.write(part.read_bytes())
    if not verify(target):raise Exception('Checksum mismatch for '+name)
    print('PASS',name,expected.strip(),flush=True)
base='https://nodejs.org/dist/v24.24.0/'
files=[
(base+'node-v24.24.0-linux-x64.tar.xz','mint.tar.xz',32331820,nodehash('node-v24.24.0-linux-x64.tar.xz')),
(base+'win-x64/node.exe','node.exe',None,nodehash('win-x64/node.exe')),
('https://dl.google.com/android/repository/build-tools_r35_windows.zip','build.zip',59878107,'af059bb67cf7786f45ee0db85e2d24985df1b4b6'),
('https://dl.google.com/android/repository/platform-35_r02.zip','android.zip',64273788,'0bb560a90a7a2cbd0dd8348224d518b638fe7949'),
('https://corretto.aws/downloads/latest/amazon-corretto-17-x64-windows-jdk.zip','java.zip',188398640,Path('jdk.sha256').read_text().strip())]
def run(f):
    download(*f)
    path=D/f[1]
    if path.name=='mint.tar.xz':
        with tarfile.open(path) as tf:
            for item in tf:
                if item.name.endswith(('/bin/node','-x64/LICENSE')):
                    (D/Path(item.name).name).write_bytes(tf.extractfile(item).read())
    if path.suffix=='.zip':
        with zipfile.ZipFile(path) as z:
            if path.name=='android.zip':
                (D/'android.jar').write_bytes(z.read(next(n for n in z.namelist() if n.endswith('/android.jar'))))
            else:
                z.extractall(D/path.stem)
with concurrent.futures.ThreadPoolExecutor(2) as ex:
    tasks=[ex.submit(run,f) for f in files]
    for task in concurrent.futures.as_completed(tasks):
        if task.exception():print('Error:',task.exception(),flush=True)
