import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const probe=createServer()
probe.listen(0,'127.0.0.1')
await once(probe,'listening')
const {port}=probe.address()
await new Promise(r=>probe.close(r))
const launcher=spawn(process.execPath,['bridge/start.cjs','127.0.0.1',String(port)],{stdio:'ignore',windowsHide:true})
try{
const url='http://127.0.0.1:'+port
let res
for(let i=0;i<50&&!res;i++){
 await delay(100)
 res=await fetch(url).catch(()=>undefined)
}
assert.equal(res?.status,200)
assert.match(await res.text(),/addon\.js/)
for(const [page,file] of [['Forma.html','../../outputs/Forma.html'],['addon.js','desktop/addon.js']]){
 const response=await fetch(url+'/'+page)
 assert.equal(response.status,200)
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(file))
}
assert.equal((await fetch(url+'/data/home-v1.json')).status,404)
assert.equal((await fetch(url+'/v1/merge',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,401)
console.log('PASS prebuilt bridge serves the exact original and add-on, with no public database route, rejecting unsigned sync.')
}finally{launcher.kill();if(launcher.exitCode===null)await once(launcher,'exit')}
