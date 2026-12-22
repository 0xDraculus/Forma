const card=doc().createElement('section')
  card.className='stack'
  card.style.cssText='padding:14px;border:1px solid #66ffd438;border-radius:20px;background:#64f7cf09;gap:10px'
  card.innerHTML='<strong>Connect a phone or tablet</strong><small>Only enable sharing on your trusted home Wi-Fi. Use the details here on your mobile device.</small><select aria-label="Computer network address"></select><button type="button" data-share class="chip">Enable home sync</button><output style="white-space:pre-line;overflow-wrap:anywhere;user-select:text;line-height:1.6;color:#92ffe1" aria-live="polite"></output>'
  const addr=card.querySelector('select')!,share=card.querySelector('button')!,info=card.querySelector('output')!
  const quit=button('quit-forma','Stop Forma on this computer',()=>{
    if(confirm('Stop local sharing and close the server? Saved records will stay on this computer.'))void hostControl('quit')
  })
  dialog.querySelector('.stack')!.prepend(card)
  dialog.querySelector('.stack')!.append(quit)
  let enabled=false
  const hostControl=async(event:string)=>{
    share.disabled=true
    try{
      const response=await fetch('/desktop/control',{method:'POST',credentials:'omit',redirect:'error',headers:{'X-Forma-Desktop':'1','Content-Type':'application/json'},body:JSON.stringify({event,host:addr.value})})
      if(!response.ok)throw Error('Cannot start this address. Check your home network.')
      const state=await response.json()
      if(event==='quit'){
        reset()
        location.replace('about:blank')
        return
      }
      enabled=Boolean(state.address)
      addr.replaceChildren()
      for(const ip of state.choices){const option=doc().createElement('option');option.textContent=ip;option.value=ip;addr.append(option)}
      addr.disabled=enabled
      share.textContent=enabled?'Turn off home sync':'Enable home sync'
      share.disabled=!enabled&&!state.choices.length
      if(enabled){
        addr.value=state.address
        const pretty=state.code.match(/.{4}/g).join('-')
        info.textContent='Home host IP   '+state.address+'\nPort   '+state.port+'\nPairing code\n'+pretty
        if(event==='enable'||!home){
          input('host').value='127.0.0.1';input('port').value=String(state.port);input('pair').value=pretty
        }
        if(event==='enable'){
          auto=true;input('automatic').checked=true;home=target();void sync(home)
        }
      }else{
        if(event==='disable'){reset();input('pair').value=''}
        info.textContent=state.choices.length?'Local only':'Connect to home Wi-Fi and reopen this panel.'
      }
    }catch{info.textContent='Could not change sharing. Check your connection and try again.';share.disabled=false}
  }
  share.onclick=()=>void hostControl(enabled?'disable':'enable')
  void hostControl('state')
