import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const b=await chromium.launch({channel:'msedge',headless:true})
try{
 const p=await b.newPage({offline:true,reducedMotion:'reduce'})
 const file=pathToFileURL(resolve('desktop/Forma.html')).href
 await p.goto(file)
 await p.waitForSelector('.anatomy')
 const anatomy=await p.locator('.anatomy').evaluate(el=>el.outerHTML)
 const water=await p.locator('.waterGlass').evaluate(el=>el.outerHTML)
 await p.goto(file+'#sports')
 await p.waitForSelector('.exerciseCard')
 const originals=await p.locator('.exerciseCard .motionArt').evaluateAll(els=>els.map(el=>el.outerHTML))
 if(originals.length!==20)throw Error('Missing exercise')
 await writeFile('mobile/shared/original-art.json',JSON.stringify({anatomy,water,originals}).replaceAll('aria-hidden=\\"true\\"','').replaceAll(/class=\\"\w+\\"/g,''))
 console.log('Original SVGs captured for native rendering',originals.length,water.match(/style="[^"]*"/g))
}finally{await b.close()}
