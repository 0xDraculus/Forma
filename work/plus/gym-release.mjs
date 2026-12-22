import {readFileSync as read, writeFileSync as write, readdirSync as ls, existsSync as exists, cpSync as copy, mkdirSync as mkdir} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve, join, dirname} from 'node:path'
import assert from 'node:assert/strict'
const base = resolve('../../outputs')
const sha = file => createHash('sha256').update(read(file)).digest('hex').toUpperCase()
const original = {
 'Forma-guide.md':'D6175EB0AE24C9C442540AE00C533B489A0CCC55F9D5BE2D80342E8F74307A4A',
 'Forma-preview.png':'BDF9F4265085A264F05F7B19DE46F90F997ACD78A54D4D9E5CE4EBE0B61D10CB',
 'Forma-source.zip':'4748A76BEDD27C5353B9C8CB828DF49694430B1286724EBFDA37240E7E542C70',
 'Forma.html':'C47B13FC6EF67D33EA42AB011EAD152E5C25D8270F59FA958624D94E4581770B',
}
for(const [name,hash] of Object.entries(original))assert.equal(sha(join(base,name)),hash,name)
assert.equal(sha('desktop/Forma.html'),original['Forma.html'])
console.log('PASS hashes for all four original outputs and the unchanged copy.')
const locked = ['package-lock.json','package.json','index.html','tsconfig.json','vite.config.ts','verify.mjs','flows.mjs',...['src','tests'].flatMap(dir=>ls('../'+dir).map(file=>dir+'/'+file))]
for(const name of locked)assert.equal(sha('../'+name),sha('../Forma-source/'+name),name)
console.log('PASS original app source, configuration and test files match the saved original ('+locked.length+' files).')
const out=resolve('gym-release/Forma-Home')
const active=join(base,'Forma-Home')
const files=['.gitignore','Start Forma.cmd','README.md','Exercises.html','tests/RESULTS.md',
 ...['phone','tablet','training','desktop','exercise','gym','gym-phone','gym-guide'].map(n=>'tests/results/'+n+'.png'),
 ...['start.ts','server.ts','start.cjs'].map(n=>'bridge/'+n),
 ...['index.html','Forma.html','addon.ts','addon.js','THIRD-PARTY-NOTICES.txt'].map(n=>'desktop/'+n),
 ...['.npmrc','App.tsx','Health.tsx','Plans.tsx','Training.tsx','state.tsx','ui.tsx','index.ts','app.json','package.json','package-lock.json','tsconfig.json','build-addons.mjs','check-core.ts','check-ui.mts','preview-library.ts'].map(n=>'mobile/'+n),
 ...['art.ts','gym.ts','library.ts','ledger.ts','model.ts','original-art.json','replica.ts','seed.ts','wire.ts'].map(n=>'mobile/shared/'+n),
 ...ls('mobile/bundle',{recursive:true,withFileTypes:true}).filter(x=>x.isFile()).map(x=>join(x.parentPath,x.name))]
files.push('Open Forma.cmd','Stop Forma.cmd','bridge/desktop.cjs','THIRD-PARTY-NOTICES.txt')
const previous = new Set(['Start Forma.cmd','Open Forma.cmd','Stop Forma.cmd','bridge/desktop.cjs','THIRD-PARTY-NOTICES.txt'])
assert.equal(files.length,59)
for (const f of files){
 const dest=join(out,f)
 const from=previous.has(f)?join(active,f):f
 mkdir(dirname(dest),{recursive:true})
 copy(from,dest)
 assert.equal(sha(dest),sha(from),f)
}
console.log('PASS portable archive staging, 59 whitelisted files, no database or user preferences.')
