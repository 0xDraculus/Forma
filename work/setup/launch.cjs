const fs = require('node:fs')
const {join,resolve}=require('node:path')
const {spawn}=require('node:child_process')
const {setTimeout:wait}=require('node:timers/promises')
const data=resolve(process.argv[2])
const port=Number(process.argv[3]||43821)
const site='http://127.0.0.1:'+port+'/'
const known=fs.readFileSync(join(__dirname,'desktop/index.html'))
async function ready(){
  let r
  try{r=await fetch(site,{redirect:'error',signal:AbortSignal.timeout(2200)})}
  catch(e){if(e.cause?.code==='ECONNREFUSED')return false;throw Error('The local address is unavailable.')}
  if(r.status!==200||!known.equals(Buffer.from(await r.arrayBuffer())))throw Error('A different application is using this port.')
  return true
}
async function launch(){
  if(!await ready()){
    fs.mkdirSync(data,{recursive:true,mode:0o700})
    const proc=spawn(process.execPath,[join(__dirname,'server.cjs'),data,String(port)],{cwd:__dirname,detached:true,windowsHide:true,stdio:'ignore'})
    proc.unref()
    for(let n=0;n<70;n++){
      await wait(150)
      if(await ready())return
      if(proc.exitCode!==null)break
    }
    throw Error('Could not start the local server. Please check folder permissions or port 43821.')
  }
}
launch().then(()=>console.log(site)).catch(e=>{console.error(e.message);process.exitCode=1})
