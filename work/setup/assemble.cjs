const fs=require('node:fs'),path=require('node:path')
const {buildSync}=require('../plus/mobile/node_modules/esbuild')
const source='../plus', dest='build/desktop'
const read=p=>fs.readFileSync(p,'utf8')
const save=(p,body)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,body)}
const put=(p,out)=>save(out,fs.readFileSync(p))
function pack(name,src,from,platform){
  buildSync({stdin:{contents:src,loader:'ts',resolveDir:path.resolve(from)},bundle:true,target:'es2022',platform,minify:true,outfile:dest+'/'+name,legalComments:'inline'})
}
function swap(code,mark,t){ if(!code.includes(mark)) throw Error(mark); return code.replace(mark,()=>t) }
for(const file of ['Forma.html','index.html','THIRD-PARTY-NOTICES.txt'])put(source+'/desktop/'+file,dest+'/desktop/'+file)
put('../../outputs/Forma-Home/THIRD-PARTY-NOTICES.txt',dest+'/NOTICES.txt')
let s=read(source+'/bridge/server.ts')
s=swap(s,'  const request = async',read('wifi.inc')+'\n  const request = async')
s=swap(s,'    if (origin && req.url',read('admin.inc')+'\n    if (origin && req.url')
s=swap(s,'  return { port, stop }','  return { port, stop:async()=>{await unbind();await stop()} }')
s += '\n'+read('server-main.inc')
pack('server.cjs',s,source+'/bridge','node')
let a=read(source+'/desktop/addon.ts')
a=swap(a,'  dialog.querySelector<HTMLButtonElement>(\'[data-sync]\')!.onclick',read('controls.inc')+'\n  dialog.querySelector<HTMLButtonElement>(\'[data-sync]\')!.onclick')
pack('desktop/addon.js',a,source+'/desktop','browser')
put('launch.cjs',dest+'/launch.cjs')
console.log('Bundled local server and companion controls.')
