(()=>{
  'use strict'
  if(!globalThis.crypto?.getRandomValues) {
    document.querySelector('.load').textContent='Please update Safari to use Forma.'
    return
  }
  if(!crypto.randomUUID) Object.defineProperty(crypto,'randomUUID',{configurable:true,value:()=>{
    const bytes=crypto.getRandomValues(new Uint8Array(16))
    bytes[6]=(bytes[6]&15)|64
    bytes[8]=(bytes[8]&63)|128
    const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
  }})
  const originalFetch=window.fetch.bind(window)
  const native=location.protocol==='forma:' && window.webkit?.messageHandlers?.merge
  window.fetch=async (resource,options={})=>{
    const url=new URL(typeof resource==='string'?resource:resource.url||String(resource),location.href)
    if(url.protocol===location.protocol && url.host===location.host && url.pathname!=='/v1/merge')return originalFetch(resource,options)
    if(url.protocol!=='http:'||url.username||url.password||url.search||url.hash||url.pathname!=='/v1/merge'||options.method!=='POST'||typeof options.body!=='string')throw Error('Home sync only')
    const port=Number(url.port||80)
    if(native){
      const result=await native.postMessage({host:url.hostname,port,body:options.body})
      return new Response(result.body||null,{status:result.status,headers:{'Content-Type':'application/json'}})
    }
    if(url.hostname!==location.hostname || port!==43821) throw Error('Use the local Forma host.')
    return originalFetch('/v1/merge',{...options,mode:'same-origin',credentials:'omit',redirect:'error'})
  }
  const start=Date.now()
  const timer=setInterval(()=>{
    const target=document.querySelector('.load')
    if(!target)clearInterval(timer)
    else if(Date.now()-start>15000){target.textContent='تعذر فتح التطبيق. تأكد من اتصال الكمبيوتر بالشبكة ثم أعد تحميل الصفحة.';clearInterval(timer)}
  },1000)
})()
