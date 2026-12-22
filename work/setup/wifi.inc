let listener: ReturnType<typeof createServer> | undefined
  let address=''
  let changing=false
  const unbind=async()=>{
    const old=listener
    if(old){
      listener=undefined
      address=''
      code=randomBytes(16).toString('hex')
      await new Promise<void>(r=>{old.close(()=>r());old.closeAllConnections()})
    }
  }
  const enable=async(ip:string)=>{
    if(!addresses().includes(ip)) throw Error('Choose a home address on this computer.')
    if(ip===address)return
    await unbind()
    code=randomBytes(16).toString('hex')
    const extra=createServer((req,res)=>void request(req,res).catch(()=>{res.destroy()}))
    extra.requestTimeout=15000
    extra.headersTimeout=10000
    await new Promise<void>((resolve,reject)=>{extra.once('error',reject);extra.listen(port,ip,resolve)})
    listener=extra;address=ip
  }
