const {chromium}=require('../plus/mobile/node_modules/playwright-core')
const fs=require('node:fs')
async function render(){
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
 try{
 const p=await b.newPage({viewport:{width:512,height:512},offline:true})
 const parts=[]
 for(const size of [16,24,32,48,64,128,192,256,512]){
   await p.setContent('<body style="margin:0;background:transparent"><svg width="'+size+'" height="'+size+'" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="b" x2=".9" y2="1"><stop stop-color="#183839"/><stop offset=".65" stop-color="#101820"/><stop offset="1" stop-color="#16152a"/></linearGradient><linearGradient id="f" x2=".5" y2="1"><stop stop-color="#a8ffe5"/><stop offset="1" stop-color="#35e4bd"/></linearGradient></defs><rect x=".6" y=".6" width="62.8" height="62.8" fill="url(#b)" stroke="#356360" stroke-width="1.2" rx="15"/><g transform="translate(10,10) scale(1.1)"><path fill="url(#f)" d="M1 34 15.6 8.6Q17.2 5.5 21 5.5H39L35.2 12Q34 14 30.5 14H23L13 31Q11 34 7.6 34Z"/><path fill="#32dcca" d="M17 34 26 18H35L27.5 31Q26 34 22.5 34Z"/></g></svg>')
   const buf=await p.screenshot({clip:{x:0,y:0,width:size,height:size},omitBackground:true})
   fs.writeFileSync('build/icon'+size+'.png',buf)
   if(size<=256)parts.push({size,buf})
 }
 const header=Buffer.alloc(6+16*parts.length)
 header.writeUInt16LE(1,2);header.writeUInt16LE(parts.length,4)
 let offset=header.length
 parts.forEach(({size,buf},i)=>{const x=6+i*16;header[x]=header[x+1]=size%256;header.writeUInt16LE(1,x+4);header.writeUInt16LE(32,x+6);header.writeUInt32LE(buf.length,x+8);header.writeUInt32LE(offset,x+12);offset+=buf.length})
 fs.writeFileSync('build/forma.ico',Buffer.concat([header,...parts.map(p=>p.buf)]))
 } finally{await b.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
