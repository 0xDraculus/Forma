import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { extra, describe, groups, tools, gymIds } from './shared/library'
import { seed } from './shared/seed'
import originals from './shared/original-art.json'
import { svg } from './shared/art'

const font = readFileSync(
  'node_modules/@expo-google-fonts/manrope/700Bold/Manrope_700Bold.ttf',
  'base64',
)
const all = [
  ...extra.filter((e) => gymIds.has(e.id)),
  ...seed(false).exercises,
  ...extra.filter((e) => !gymIds.has(e.id)),
]
const tags = all.map(describe)
const muscles = groups
const gear = tools
assert.equal(gymIds.size, 100)
assert.equal(all.length, 176)
for (const muscle of muscles) assert(tags.some((x) => x.muscle === muscle))
for (const g of gear) assert(tags.some((x) => x.gear === g))
const options = (values: readonly string[]) =>
  values.map((v) => '<option>' + v + '</option>').join('')
const cards = all
  .map((move) => {
    const { muscle, gear, cue, ar } = describe(move)
    return (
      '<article data-batch="' +
      (gymIds.has(move.id) ? 'gym' : 'old') +
      '" data-group="' +
      muscle +
      '" data-gear="' +
      gear +
      '"><figure>' +
      (originals.originals[Number(move.id.slice(1))] ?? svg(move)) +
      '</figure><h2>' +
      move.name +
      '</h2>' +
      (ar ? '<div dir="rtl" lang="ar">' + ar + '</div>' : '') +
      '<div>' +
      muscle +
      ' · ' +
      gear +
      ' · ' +
      move.level +
      '</div><p>' +
      cue +
      '</p></article>'
    )
  })
  .join('\n')
const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Forma · Gym 100</title>
<style>
@font-face{font-family:Manrope;font-weight:700;src:url(data:font/ttf;base64,${font})}
*{box-sizing:border-box}html{color-scheme:dark;background:#07090e}
body{margin:0;color:#f1f5fb;font:16px/1.55 'Segoe UI',sans-serif;background:radial-gradient(80vw 80vh at 100% 0,#112a2e,transparent),linear-gradient(#0d111a,#0a0b14);min-height:100vh;background-attachment:fixed}
main{width:min(1250px,94%);margin:auto;padding:clamp(24px,4vw,62px) 6px}
header,h1,h2,strong{font-family:Manrope,sans-serif;font-weight:700;line-height:1.2;letter-spacing:-.03em}
header{display:flex;align-items:center;gap:10px;font-size:24px}h1{font-size:clamp(30px,4vw,46px);margin:36px 0 10px}
nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:25px 0}
select,input{background:#121923;color:inherit;border:1px solid #ffffff30;padding:12px 18px;border-radius:24px;min-height:48px;max-width:100%;font:inherit}
input{flex:1;min-width:min(100%,210px)}select{flex:0 1 auto}input:focus-visible,select:focus-visible{outline:2px solid #63ebc9;outline-offset:3px}
output{color:#84f4db;font-variant-numeric:tabular-nums}
section{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,271px),1fr));gap:16px}
article{border:1px solid #c2faff23;box-shadow:inset 0 1px 1px #ffffff0a;background:linear-gradient(150deg,#88ffe314,#cdc4ff0c);border-radius:28px;padding:18px 20px 24px;break-inside:avoid}
article [lang="ar"]{color:#ecf2fa;font-size:16px;margin-bottom:5px;text-align:left}article div{color:#83f3d5;font-size:14px}h2{font-size:20px;margin:14px 0 6px}figure{margin:0;text-align:center;background:radial-gradient(ellipse,#13564755,transparent 70%)}figure svg{width:100%;height:147px;display:block}p{margin:10px 0 0;color:#c1ccda}
@media print{nav,header{display:none}section{grid-template-columns:repeat(2,1fr)}body,html,article{background:white;color:#0b1423}p,article div{color:#15423b}figure svg{height:118px}}
</style></head>
<body><main><header><svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><path fill="#61f3cf" d="M1 34 15.6 8.6Q17.2 5.5 21 5.5H39L35.2 12Q34 14 30.5 14H23L13 31Q11 34 7.6 34Z"/><path fill="#3bdcc9" d="M17 34 26 18H35L27.5 31Q26 34 22.5 34Z"/></svg>Forma</header>
<h1>Exercise library</h1><p>Gym 100 · ابحث في التمارين الجديدة بالعربي أو بالإنجليزي</p>
<nav aria-label="Filters"><select aria-label="Collection" id="collection"><option value="gym">Gym 100</option><option value="">All 176 exercises</option><option value="old">Original 76</option></select><input dir="auto" id="q" type="search" placeholder="Search · ابحث عن تمرين" aria-label="Search exercises"><select id="muscle" aria-label="Training focus"><option value="">All groups</option>${options(muscles)}</select><select id="gear" aria-label="Equipment"><option value="">All equipment</option>${options(gear)}</select><output>100 exercises</output></nav>
<section aria-label="New exercise library">${cards}</section></main>
<script>
const batch=document.querySelector('#collection'),q=document.querySelector('#q'),muscle=document.querySelector('#muscle'),gear=document.querySelector('#gear')
function filter(){
 let n=0
 for(const card of document.querySelectorAll('article')){
 card.hidden=(batch.value && card.dataset.batch!==batch.value)||(muscle.value && card.dataset.group!==muscle.value)||(gear.value && card.dataset.gear!==gear.value)||!card.textContent.toLowerCase().includes(q.value.trim().toLowerCase())
 if(!card.hidden)n++
 }
 document.querySelector('output').textContent=n===0?'No matches':n===1?'1 exercise':n+' exercises'
}
document.addEventListener('input',filter)
filter()
</script></body></html>`
writeFileSync('../Exercises.html', page)
console.log('PASS 100 bilingual exercises and all 76 earlier exercises')
