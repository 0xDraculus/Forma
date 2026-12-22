import { describe } from './library'
import type { Exercise } from './model'
type P = [number, number]
const teal = '#39f0c2',
  steel = '#608c96',
  rim = '#9bfae1'
function line(a: P, b: P, color = steel, width = 2) {
  return (
    '<line x1="' +
    a[0] +
    '" y1="' +
    a[1] +
    '" x2="' +
    b[0] +
    '" y2="' +
    b[1] +
    '" stroke="' +
    color +
    '" stroke-width="' +
    width +
    '"/>'
  )
}
function disc(p: P, r: number, fill = '#143639', stroke = rim) {
  return (
    '<circle cx="' +
    p[0] +
    '" cy="' +
    p[1] +
    '" r="' +
    r +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="1.3"/>'
  )
}
const plus = ([x, y]: P, dx: number, dy: number): P => [x + dx, y + dy]
const between = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
function muscle(a: P, b: P, r: number, s: number, hot = false) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    l = Math.hypot(dx, dy) || 1
  const at = (t: number, w: number) =>
    plus(between(a, b, t), (-dy * w) / l, (dx * w) / l)
      .map((x) => x.toFixed(1))
      .join(',')
  return (
    '<path d="M' +
    at(0, r) +
    ' Q' +
    at(0.45, r * 1.28) +
    ' ' +
    at(1, s) +
    ' Q' +
    at(1 + (s / l) * 1.6, 0) +
    ' ' +
    at(1, -s) +
    ' Q' +
    at(0.45, -r * 1.28) +
    ' ' +
    at(0, -r) +
    ' Q' +
    at((-r / l) * 1.6, 0) +
    ' ' +
    at(0, r) +
    'Z" fill="' +
    (hot ? '#1fb698' : '#163239') +
    '" stroke="' +
    (hot ? '#86ffdb' : '#79d8cd') +
    '" stroke-width="1.25"/><path d="M' +
    at(0.08, -r * 0.45) +
    ' Q' +
    at(0.45, -r * 0.9) +
    ' ' +
    at(0.88, -s * 0.3) +
    '" fill="none" stroke="' +
    (hot ? '#afffe4' : '#45767b') +
    '" stroke-width="1"/>'
  )
}
function plate(p: P, bar = false) {
  const w = bar ? 27 : 8,
    h = bar ? 10 : 6
  return (
    line(plus(p, -w - 5, 0), plus(p, w + 5, 0), rim, 2.6) +
    [-w, w]
      .map(
        (x) =>
          line(plus(p, x, -h), plus(p, x, h), '#88ffe8', 6) +
          line(plus(p, x, 1 - h), plus(p, x, h - 1), '#126c5f', 3.5),
      )
      .join('')
  )
}
export function svg(e: Exercise) {
  const { drawing, muscle: group, gear } = describe(e)
  const parts = drawing.split(' ')
  const [head, neck, hip, ea, ha, eb, hb, ka, fa, kb, fb] = parts
    .slice(0, 11)
    .map((s) => s.split(',').map(Number) as P)
  const has = (v: string) => parts.includes(v),
    front = has('front')
  let bg = line([12, 109], [168, 109], '#31605e', 1)
  const plank = (x: number, y: number, r: number) =>
    line([x, y], [r, y], steel, 5) + line([x + 6, y], [x + 6, 107]) + line([r - 6, y], [r - 6, 107])
  if (has('bench')) bg += plank(33, 76, 117)
  if (has('benchrow')) bg += plank(31, 83, 123)
  if (has('box')) bg += plank(23, 72, 73)
  if (has('feet')) bg += plank(138, 36, 172)
  if (has('stepr')) bg += plank(105, 79, 156)
  if (has('thrust')) bg += plank(16, 71, 59)
  if (has('stool')) bg += plank(40, 83, 91)
  if (has('seat') || has('legpad') || has('preacher') || has('abductor'))
    bg +=
      plank(hip[0] - 17, hip[1] + 9, hip[0] + 31) +
      line(plus(hip, -13, 9), plus(hip, -17, -37), steel, 6)
  if (has('legpad')) bg += line(kb, fb, steel, 7) + disc(fb, 8, '#244450', steel)
  if (has('abductor')) bg += disc(ka, 12, '#244450', steel) + disc(kb, 12, '#244450', steel)
  if (has('preacher')) bg += line([78, 49], [106, 76], steel, 8)
  if (has('incline')) bg += line([62, 82], [116, 40], steel, 7) + line([94, 58], [94, 107])
  if (has('sled'))
    bg +=
      line([126, 10], [155, 42], steel, 6) +
      line([42, 57], [77, 98], steel, 7) +
      line([80, 102], [165, 35])
  if (has('wall')) bg += line([158, 9], [158, 109], steel, 4)
  if (has('bike'))
    bg +=
      disc([128, 85], 20, '#10272c', steel) +
      line([66, 57], [95, 87], steel, 5) +
      line([95, 87], [140, 44], steel, 4) +
      line([53, 64], [78, 64], steel, 5)
  if (has('machine') || has('bar') || has('lat')) bg += line([19, 9], [161, 9], steel, 4)
  if (has('lat')) bg += line([90, 9], [90, 25]) + line(ha, hb, rim, 3)
  if (has('machine')) bg += line([19, 9], ha) + line([161, 9], hb)
  if (has('seat') && gear === 'Machines' && !e.id.startsWith('plus-gym-'))
    bg += line([130, 105], [130, 28], steel, 5) + line([130, 33], ha)
  // Equipment is drawn behind the athlete. Handles follow the hands, and pads follow the legs.
  let overlay = ''
  const mid = has('land') ? hb : between(ha, hb, 0.5)
  const beam = (x: number, y: number, xx: number, yy: number, w = 4) =>
    line([x, y], [xx, yy], steel, w)
  const roll = (p: P, size = 6) => disc(p, size, '#193743', '#96d6db')
  if (has('upbench')) bg += beam(39, 35, 93, 83, 7) + plank(92, 83, 116) + beam(62, 56, 62, 106)
  if (has('downbench'))
    bg +=
      beam(35, 92, 129, 58, 7) +
      beam(48, 90, 48, 107) +
      beam(119, 62, 119, 107) +
      beam(131, 78, 152, 78, 7)
  if (has('chair')) bg += plank(64, hip[1] + 8, 116) + beam(90, 43, 90, 90, 17)
  if (has('pec'))
    bg +=
      beam(29, 99, 29, 21) +
      beam(151, 99, 151, 21) +
      beam(29, 21, 151, 21) +
      line([29, 21], ha) +
      line([151, 21], hb) +
      line(ea, ha, rim, 3) +
      line(eb, hb, rim, 3)
  if (has('dipbars') || has('dipmachine'))
    for (const [x, y] of [ha, hb]) bg += beam(x, y, x, 107) + beam(x - 12, y, x + 12, y, 5)
  if (has('smith')) {
    for (const x of [mid[0] - 26, mid[0] + 26])
      bg += beam(x, 6, x, 107) + beam(x - 9, 107, x + 9, 107)
    overlay += plate(mid, true)
  }
  if (has('inclinepress')) bg += beam(144, 105, 144, 12) + line([144, 12], hb) + line([144, 12], ha)
  if (has('tbar') || has('land')) bg += line(has('land') ? [154, 106] : [24, 106], mid, steel, 5)
  if (has('tbar') || has('land')) overlay += disc(mid, 10, '#146a5e') + disc(mid, 3)
  if (has('rowpad') || has('highrow') || has('biceppad'))
    bg +=
      beam(88, 107, 88, 46) +
      beam(88, 41, 92, 59, 9) +
      beam(146, 107, 146, 14) +
      line([146, has('highrow') ? 14 : 54], hb) +
      line([146, has('highrow') ? 14 : 54], ha)
  if (has('assist')) bg += plank(65, 98, 115) + beam(39, 10, 39, 107) + beam(141, 10, 141, 107)
  if (has('lowbar')) bg += beam(34, 106, 34, 28) + beam(144, 106, 144, 28) + beam(34, 28, 144, 28)
  if (has('rowseat')) bg += plank(53, 86, 88) + beam(119, 106, 146, 86)
  if (has('roman'))
    bg +=
      beam(25, 106, 88, 72, 6) +
      beam(76, 64, 94, 82, 8) +
      beam(23, 106, 106, 106) +
      beam(51, 91, 69, 104, 7)
  if (has('neutral')) bg += beam(72, 9, 72, 18) + beam(108, 9, 108, 18)
  if (has('ohmachine') || has('latpads') || has('yoke')) {
    for (const [x, arm, hand] of [
      [35, ea, ha],
      [145, eb, hb],
    ] as const) {
      bg += beam(x, 106, x, 15) + line([x, 15], hand, steel, 4)
      if (has('latpads')) bg += roll(arm, 9)
    }
    if (has('yoke')) bg += beam(60, 24, 120, 24, 8)
  }
  if (has('hack'))
    bg +=
      beam(44, 17, 102, 91, 8) +
      beam(64, 23, 141, 106) +
      beam(113, 106, 159, 92, 8) +
      beam(45, 12, 26, 99)
  if (has('footplate'))
    bg += beam(136, 46, 136, 96, 7) + beam(136, 71, 161, 71) + beam(161, 40, 161, 106)
  if (has('roller')) bg += line(ka, fa, steel, 5) + roll(fa, 9) + roll(fb, 9)
  if (has('anchor')) bg += beam(23, 106, 23, 91) + beam(23, 91, 47, 91, 7)
  if (has('standcurl'))
    bg += beam(136, 106, 136, 26) + beam(136, 32, 116, 32) + roll(fa, 9) + line(fa, ka)
  if (has('ball')) bg += roll([135, 86], 23) + beam(115, 85, 155, 85, 1)
  if (has('hipdrive'))
    bg +=
      beam(31, 69, 68, 69, 9) +
      beam(47, 70, 47, 106) +
      beam(100, 104, 150, 104, 6) +
      line([62, 103], hip, steel, 5) +
      roll(hip, 10)
  if (has('wheel')) overlay += roll(mid, 12) + disc(mid, 3)
  if (has('abpad')) bg += beam(142, 105, 142, 21) + line([142, 21], hb, steel, 4) + roll(ha, 9)
  if (has('treadmill'))
    bg +=
      beam(22, 104, 145, 104, 8) +
      beam(141, 103, 149, 26) +
      beam(134, 17, 153, 30, 7) +
      beam(107, 44, 146, 44)
  if (has('erg'))
    bg +=
      beam(24, 99, 161, 99, 5) +
      beam(53, 84, 93, 84, 7) +
      beam(74, 84, 74, 99) +
      roll([149, 78], 18) +
      line([149, 66], hb)
  if (has('steps'))
    bg +=
      beam(55, 105, 88, 105) +
      beam(88, 105, 88, 84) +
      beam(88, 84, 129, 84) +
      beam(129, 84, 129, 62) +
      beam(129, 62, 156, 62) +
      beam(151, 62, 151, 31) +
      beam(118, 31, 152, 31)
  if (has('skiprope'))
    bg += '<path d="M43 55 C8 121 172 121 137 55" fill="none" stroke="#97ffe0" stroke-width="2"/>'
  if (has('elliptical'))
    bg +=
      roll([42, 86], 19) +
      line(ha, fa, steel, 4) +
      line(hb, fb, steel, 4) +
      line(fa, fb, steel, 5) +
      beam(38, 106, 145, 106)
  if (has('hex'))
    overlay +=
      line(ha, hb, rim, 2) +
      line(ha, [67, 96], rim) +
      beam(67, 96, 113, 96, 2) +
      line([113, 96], hb, rim) +
      roll(ha, 10) +
      roll(hb, 10)
  if (gear === 'Kettlebell')
    overlay +=
      line(ha, hb, rim, 4) +
      disc(plus(mid, 0, 5), 6, 'none') +
      disc(plus(mid, 0, 16), 10, '#167466')
  if (has('twinlow') || has('crossed')) {
    const left: P = [13, has('twinlow') ? 98 : 29],
      right: P = [167, left[1]]
    bg +=
      beam(13, 8, 13, 105) +
      beam(167, 8, 167, 105) +
      roll(left) +
      roll(right) +
      line(left, has('twinlow') ? ha : hb) +
      line(right, has('twinlow') ? hb : ha)
  } else if (gear === 'Cables') {
    const origin: P = [
      has('cross') || has('sideline') ? 12 : 168,
      has('cablelow') || has('ankle') || has('cross')
        ? 95
        : has('sideline') || has('cablemid')
          ? 50
          : 15,
    ]
    bg += line([origin[0], 8], [origin[0], 105], steel, 4) + disc(origin, 5)
    if (has('front') && has('cablehigh'))
      bg += line([12, 9], [12, 105], steel, 4) + disc([12, 15], 5) + line([12, 15], ha)
    bg += line(origin, has('ankle') ? fa : hb, '#9bbfcb', 1.6)
    if (has('link') || has('rope')) overlay += line(ha, hb, rim, has('rope') ? 2 : 4)
  }
  const leg = (k: P, f: P, sign: number) =>
    muscle(
      plus(hip, front ? sign * 6 : 0, 0),
      k,
      7,
      4,
      ['Quads', 'Hamstrings', 'Cardio'].includes(group),
    ) +
    muscle(k, f, 4.8, 2.6, group === 'Calves') +
    line(f, plus(f, front ? sign * 9 : has('left') ? -10 : 10, has('toes') ? 8 : 1), rim, 4)
  const arm = (el: P, hand: P, sign: number) => {
    const shoulder = plus(neck, sign * (front ? 13 : 3), 1)
    return (
      muscle(shoulder, el, 4.7, 3.1, ['Biceps', 'Triceps', 'Shoulders'].includes(group)) +
      muscle(el, hand, 3.6, 2.4) +
      disc(shoulder, 4.3, group === 'Shoulders' ? teal : '#183a40') +
      disc(hand, 3) +
      (gear === 'Dumbbells' && (!has('goblet') || sign === 1) && !(has('benchrow') && sign === -1)
        ? plate(hand)
        : '')
    )
  }
  const chest = between(neck, hip, 0.37)
  const body =
    muscle(hip, chest, front ? 10 : 8, front ? 12 : 8, ['Core / Abs', 'Mobility'].includes(group)) +
    muscle(neck, chest, front ? 14 : 9, front ? 11 : 8, group === 'Chest' || group === 'Back') +
    (front ? line(neck, chest, '#367975', 1) : '') +
    disc(hip, 7, group === 'Glutes' ? teal : '#1c4040') +
    line(neck, head, '#73cabb', 6) +
    disc(head, 8.5, '#22494c') +
    line(plus(head, -4, 1), plus(head, 5, 1), '#4f8b8d', 1)
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="116" viewBox="0 0 180 116" stroke-linecap="round" stroke-linejoin="round"><g opacity=".82">' +
    bg +
    '</g><g opacity=".62">' +
    leg(ka, fa, -1) +
    arm(ea, ha, -1) +
    '</g>' +
    leg(kb, fb, 1) +
    body +
    arm(eb, hb, 1) +
    overlay +
    (gear === 'Barbell' && !has('tbar') && !has('land') && !has('hex') ? plate(mid, true) : '') +
    '</svg>'
  )
}
