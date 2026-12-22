'use strict'
const {createServer,request}=require('node:http')
const {networkInterfaces}=require('node:os')
const fs=require('node:fs'), path=require('node:path')
const {spawn}=require('node:child_process')
const {toQR}=require('../plus/mobile/node_modules/toqr')
const loop='127.0.0.1'
const trial=process.argv.includes('--trial')
const port=trial?43982:43822
const syncPort=trial?43981:43821
const consoleURL='http://'+loop+':'+port
const local=ip=>/^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(ip)
const addresses=()=>Object.entries(networkInterfaces()).flatMap(([name,entry])=>(entry||[]).filter(x=>x.family==='IPv4'&&!x.internal&&local(x.address)).map(x=>({name,ip:x.address}))).sort((a,b)=>Number(/virtual|vpn|vmware|vethernet|wsl|hyper-v/i.test(a.name))-Number(/virtual|vpn|vmware|vethernet|wsl|hyper-v/i.test(b.name)))
const read=name=>fs.readFileSync(path.join(__dirname,name))
const assets=new Map()
for(const [file,mime] of Object.entries({'index.html':'text/html; charset=utf-8','app.js':'text/javascript; charset=utf-8','phone.js':'text/javascript; charset=utf-8','manifest.webmanifest':'application/manifest+json','icon180.png':'image/png','icon192.png':'image/png','icon512.png':'image/png','bold.ttf':'font/ttf','regular.ttf':'font/ttf','NOTICES.txt':'text/plain; charset=utf-8'})){
  assets.set('/'+file,[mime,read('web/'+file)])
}
assets.set('/',assets.get('/index.html'))
assets.set('/apple-touch-icon.png',assets.get('/icon180.png'))
assets.set('/favicon.ico',assets.get('/icon180.png'))
const panel=read('panel.html'),script=read('panel.js')
let lan=null,ip='',busy=false,started=false
const qr=url=>{
  const matrix=toQR(url),n=Math.sqrt(matrix.length)
  let cells=''
  matrix.forEach((on,i)=>{if(on)cells+='M'+(4+i%n)+' '+(4+Math.floor(i/n))+'h1v1h-1z'})
  return '<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Forma QR" viewBox="0 0 '+(n+8)+' '+(n+8)+'"><rect width="100%" height="100%" fill="white"/><path fill="#061210" d="'+cells+'"/></svg>'
}
function state(){
  const url=ip?'http://'+ip+':'+port+'/':''
  return JSON.stringify({addresses:addresses(),ip,url,svg:url?qr(url):''})
}
function close(s){return new Promise(r=>{s.close(()=>r());s.closeAllConnections()})}
async function disable(){if(lan){const prev=lan;ip='';lan=null;await close(prev)}}
function listen(s,host){return new Promise((resolve,reject)=>{
  s.once('error',reject)
  s.listen(port,host,()=>{s.removeListener('error',reject);resolve()})
})}
function reply(res,status=200,body='',type='text/plain; charset=utf-8'){
  if(res.writableEnded||res.destroyed)return
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','Content-Length':Buffer.byteLength(body)})
  res.end(body)
}
async function readBody(req,limit){
  const chunks=[]
  let size=0
  for await(const chunk of req){
    size+=chunk.length
    if(size>limit)throw Error('oversize')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
async function mobile(req,res){
  if(!ip||!local(req.socket.remoteAddress)||req.socket.localAddress!==ip||req.headers.host!==ip+':'+port)return reply(res,403)
  const origin='http://'+ip+':'+port
  if(req.headers.origin&&req.headers.origin!==origin)return reply(res,403)
  if(req.method==='GET'){
    const asset=assets.get(req.url)
    if(!asset)return reply(res,404)
    return reply(res,200,asset[1],asset[0])
  }
  // The only relay destination is the existing Forma sync service on this same interface.
  if(req.method!=='POST'||req.url!=='/v1/merge'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return reply(res,403)
  const host=ip
  const body=await readBody(req,12582912)
  const packet=JSON.parse(body.toString('utf8'))
  if(ip!==host||Object.keys(packet).length!==2||!(/^[a-f0-9]{48}$/.test(packet.nonce))||typeof packet.body!=='string'||!/^[a-f0-9]+$/.test(packet.body))return reply(res,400)
  const proxy=request({host,port:syncPort,path:'/v1/merge',method:'POST',headers:{'Content-Type':'application/json','Content-Length':body.length},timeout:8500},answer=>{
    readBody(answer,12582912).then(data=>{
      if(answer.statusCode!==200)return reply(res,[401,413,422].includes(answer.statusCode)?answer.statusCode:503)
      const {nonce,body}=JSON.parse(data.toString('utf8'))
      if(!/^[a-f0-9]{48}$/.test(nonce)||typeof body!=='string'||!/^[a-f0-9]+$/.test(body))throw Error()
      reply(res,200,JSON.stringify({nonce,body}),'application/json')
    }).catch(()=>reply(res,502))
  })
  proxy.on('timeout',()=>proxy.destroy())
  proxy.on('error',()=>reply(res,503))
  proxy.end(body)
}
async function control(req,res){
  if(req.headers.host!==loop+':'+port||req.socket.remoteAddress!==loop)return reply(res,403)
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'")
  if(req.method==='GET'){
    if(req.url==='/')return reply(res,200,panel,'text/html; charset=utf-8')
    if(req.url==='/panel.js')return reply(res,200,script,'text/javascript; charset=utf-8')
    if(req.url==='/icon180.png'||req.url==='/favicon.ico')return reply(res,200,assets.get('/icon180.png')[1],'image/png')
    return reply(res,404)
  }
  if(req.method!=='POST'||req.url!=='/manage'||req.headers.origin!==consoleURL||req.headers['x-forma']!=='iPhone'||req.headers['content-type']!=='application/json')return reply(res,403)
  const data=JSON.parse((await readBody(req,256)).toString('utf8'))
  if(busy)return reply(res,409)
  busy=true
  try{
    if(data.action==='start'){
      if(!addresses().some(a=>a.ip===data.ip))return reply(res,400)
      if(ip!==data.ip){
        await disable()
        const s=makeServer(mobile)
        await listen(s,data.ip)
        lan=s;ip=data.ip
      }
    }else if(data.action==='stop'||data.action==='quit'){
      await disable()
      if(data.action==='quit')res.once('finish',()=>setTimeout(()=>process.exit(0),200))
    }else if(data.action!=='state')return reply(res,400)
    reply(res,200,state(),'application/json')
  }finally{busy=false}
}
function makeServer(route){
  const s=createServer((req,res)=>route(req,res).catch(()=>reply(res,400)))
  s.headersTimeout=7000;s.requestTimeout=15000;s.maxConnections=48
  return s
}
async function main(){
  if(process.argv.includes('--serve')){
    const app=makeServer(control)
    await listen(app,loop)
    setInterval(()=>{if(ip&&!addresses().some(a=>a.ip===ip))void disable()},5000).unref()
    return
  }
  async function ready(){
    try{
      const res=await fetch(consoleURL,{redirect:'error',signal:AbortSignal.timeout(2000)})
      if(res.status!==200||!panel.equals(Buffer.from(await res.arrayBuffer())))throw Error('Port conflict')
      return true
    }catch(e){if(e.cause?.code==='ECONNREFUSED')return false;throw e}
  }
  if(!await ready()){
    const child=spawn(process.execPath,[__filename,'--serve',...(trial?['--trial']:[])],{cwd:__dirname,windowsHide:true,detached:true,stdio:'ignore'})
    child.unref()
    for(let n=0;n<65;n++){
      await new Promise(r=>setTimeout(r,140))
      if(await ready()){started=true;break}
    }
    if(!started)throw Error('Unable to start local service.')
  }
  console.log(consoleURL+'/')
}
main().catch(()=>{console.error('Cannot open Forma. Check local port '+port+'.');process.exitCode=1})
