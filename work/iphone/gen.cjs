const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {buildSync}=require('../plus/mobile/node_modules/esbuild')
const {PNG}=require('../plus/mobile/node_modules/pngjs')
const {webkit,chromium}=require('../plus/mobile/node_modules/playwright-core')
const read=p=>fs.readFileSync(p,'utf8')
async function build(){
  const orig='../setup/build/android/assets'
  for(const f of ['regular.ttf','bold.ttf','NOTICES.txt'])fs.copyFileSync(orig+'/'+f,'web/'+f)
  const js=read(orig+'/app.js'),needle="{host:'',port:'43821',code:''}"
  assert.equal(js.split(needle).length,2)
  assert(js.includes('plus-gym-100'))
  fs.writeFileSync('web/app.js',js.replace(needle,"{host:location.protocol==='http:'?location.hostname:'',port:'43821',code:''}"))
  fs.mkdirSync('build',{recursive:true})
  buildSync({entryPoints:['host.cjs'],platform:'node',outfile:'build/host.cjs',target:'node24',bundle:true,minify:true})
  fs.writeFileSync('build/licenses.txt',read('../setup/deps/LICENSE')+'\n\n'+read('../plus/mobile/node_modules/toqr/LICENSE.md'))
  for(const file of ['panel.js','panel.html'])fs.copyFileSync(file,'build/'+file)
  const icon=read('../setup/icon.cjs').match(/<defs>.*?<\/g>/)[0].replace('rx="15"','rx="0"')
  const b=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  try{
    const page=await b.newPage({viewport:{width:1024,height:1024},offline:true})
    for(const n of [180,192,512,1024]){
      await page.setContent('<body style="margin:0;background:#163236"><svg width="'+n+'" height="'+n+'" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">'+icon+'</svg>')
      const buf=await page.screenshot({clip:{x:0,y:0,width:n,height:n}})
      const png=PNG.sync.read(buf)
      fs.writeFileSync((n===1024?'build/':'web/')+'icon'+n+'.png',PNG.sync.write(png,{colorType:2}))
    }
  }finally{await b.close()}
  fs.cpSync('web','build/web',{recursive:true})
  console.log('PASS offline fonts, icons and application assets.')
  const w=await webkit.launch({headless:true})
  console.log('WebKit '+w.version());await w.close()
}
build().catch(e=>{console.error(e);process.exitCode=1})
