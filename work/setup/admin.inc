if (req.url==='/desktop/control'){
      if(!localClient||req.socket.remoteAddress!=='127.0.0.1'||origin!=='http://127.0.0.1:'+port||req.method!=='POST'||req.headers['x-forma-desktop']!=='1'||req.headers['content-type']!=='application/json')return end(403)
      const body:Buffer[]=[]
      let count=0
      for await(const part of req){count+=part.length;if(count>512)return end(413);body.push(part)}
      const arg=JSON.parse(Buffer.concat(body).toString('utf8'))
      if(changing)return end(409)
      changing=true
      try{
        if(arg.event==='enable')await enable(arg.host)
        else if(arg.event==='disable')await unbind()
        else if(arg.event==='quit'){
          await unbind()
          res.on('finish',()=>setTimeout(()=>process.exit(0),200))
        }else if(arg.event!=='state')return end(400)
        res.setHeader('Content-Type','application/json')
        return end(200,JSON.stringify({choices:addresses(),address,code:address?code:'',port}))
      }catch{return end(409)}
      finally{changing=false}
    }
