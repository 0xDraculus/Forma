const by=id=>document.getElementById(id)
let active=false
async function change(action){
  by('share').disabled=true
  try{
    const r=await fetch('/manage',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Forma':'iPhone'},body:JSON.stringify({action,ip:by('addr').value})})
    if(!r.ok) throw Error()
    if(action==='quit'){document.querySelector('main').textContent='توقف البرنامج. تقدر تغلق هذه الصفحة.';return}
    const {addresses,ip,url,svg}=await r.json()
    const select=by('addr')
    const prev=select.value
    select.replaceChildren()
    for(const a of addresses)select.add(new Option(a.name+'   ·   '+a.ip,a.ip))
    if(ip)select.value=ip
    else if(addresses.some(a=>a.ip===prev))select.value=prev
    active=Boolean(ip)
    select.disabled=active
    by('share').classList.toggle('active',active)
    by('share').textContent=active?'إيقاف المشاركة':'إظهار رمز QR'
    by('status').textContent=active?'الرابط جاهز على الشبكة المختارة.':addresses.length?'استخدم شبكة منزلية موثوقة فقط.':'اتصل بشبكة البيت ثم حدّث الصفحة.'
    by('share').disabled=!active&&!addresses.length
    by('url').textContent=url
    by('qr').innerHTML=svg
    by('empty').hidden=active
    by('code').hidden=!active
  }catch{
    by('status').textContent='تعذر الاتصال. تأكد من الشبكة وأعد تشغيل البرنامج.'
    by('share').disabled=false
  }
}
by('share').onclick=()=>change(active?'stop':'start')
by('quit').onclick=()=>change('quit')
change('state')
