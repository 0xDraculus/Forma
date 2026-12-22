(()=>{
  if(!crypto.randomUUID)Object.defineProperty(crypto,'randomUUID',{value:()=>{
    const bytes=crypto.getRandomValues(new Uint8Array(16))
    bytes[6]=(bytes[6]&15)|64
    bytes[8]=(bytes[8]&63)|128
    const a=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
    return [a.slice(0,8),a.slice(8,12),a.slice(12,16),a.slice(16,20),a.slice(20)].join('-')
  }})
  const send=window.fetch.bind(window)
  const pending=new Map()
  let seq=0
  window.formaReply=(id,status,body)=>{
    const cb=pending.get(id)
    if(cb){pending.delete(id);cb(status,body)}
  }
  window.fetch=(resource,opts={})=>{
    const u=new URL(typeof resource==='string'?resource:resource.url,location.href)
    if(u.origin===location.origin)return send(resource,opts)
    if(u.protocol!=='http:'||u.pathname!=='/v1/merge'||opts.method!=='POST'||u.search||u.hash||u.username||u.password)return Promise.reject(Error('Local sync only'))
    return new Promise((resolve,reject)=>{
      const id=++seq
      const cancel=()=>{pending.delete(id);reject(Error('Timeout'))}
      if(opts.signal?.aborted)return cancel()
      opts.signal?.addEventListener('abort',cancel,{once:true})
      pending.set(id,(status,body)=>{
        opts.signal?.removeEventListener('abort',cancel)
        if(!status)return reject(Error('Local connection failed'))
        resolve(new Response(body||null,{status,headers:{'Content-Type':'application/json'}}))
      })
      try{window.FormaNetwork.merge(id,u.hostname,Number(u.port||80),opts.body)}catch{cancel()}
    })
  }
})()
