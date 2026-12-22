import { useId } from 'react'
import type { Exercise } from './model'

// Mirrored muscle groups with individually traced contours and muscle fibers.
export function Anatomy({ focus = '' }: { focus?: string }) {
  const id = useId()
  const fill = (name: string) => 'url(#' + id + name + ')'
  const core = /abs|core/i.test(focus)
  const pull = /back|bicep/i.test(focus)
  const lit = fill('lit'),
    shade = fill('skin')
  const half = (side: number) => (
    <g key={side} transform={'translate(135 0) scale(' + side + ' 1)'}>
      <path
        fill={shade}
        d="M0 45 L20 42 Q19 67 29 70 L60 84 C88 88 97 108 99 135 Q105 152 108 174 C124 202 118 216 132 258 L102 271 Q81 239 79 202 Q68 183 63 165 L53 184 Q44 221 55 260 L0 260Z"
      />
      <path fill={shade} d="M18 48Q19 68 28 71L58 83Q40 80 9 91L2 89Q16 75 18 48Z" />
      <path d="M21 59Q21 72 41 81M13 63Q12 75 4 85M47 83L19 87L8 93" opacity=".6" />
      <path
        fill={pull || core ? shade : lit}
        d="M44 91Q57 79 74 87Q100 94 98 132Q90 123 78 123Q63 117 59 107Q54 96 44 91Z"
      />
      <path
        fill={pull ? lit : shade}
        d="M71 121Q90 122 97 138Q104 150 106 180L94 193Q79 181 75 160Q70 140 71 121Z"
      />
      <path fill={shade} d="M67 121 Q64 149 66 162 L77 184 Q72 162 76 158 Q72 149 71 122Z" />
      <path
        fill={shade}
        d="M106 174Q120 198 121 222L130 260 L115 260Q97 239 92 211Q90 195 106 174Z"
      />
      <path
        d="M79 181Q85 193 91 197L88 211M103 185Q96 206 116 244M110 193L119 229M83 204L99 246M78 129Q81 150 91 161M91 133L99 159"
        opacity=".6"
      />
      <path
        fill={core || pull ? shade : lit}
        d="M3 98Q13 90 43 91Q54 96 69 122L57 139Q52 144 44 144L13 142Q2 140 2 130Z"
      />
      <g opacity=".48" strokeWidth=".75">
        {Array.from({ length: 8 }, (_, i) => (
          <path
            key={i}
            d={'M7 ' + (99 + i * 5.1) + ' Q33 ' + (90 + i * 8) + ' 65 ' + (117 + i * 0.6)}
          />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <path
            key={i}
            d={
              'M' +
              (52 + i * 5) +
              ' 88 Q' +
              (75 + i * 5) +
              ' 94 ' +
              (72 + i * 5) +
              ' ' +
              (116 + i * 2)
            }
          />
        ))}
      </g>
      <path
        fill={shade}
        d="M61 138Q44 157 31 153L33 164Q47 166 57 153L34 173L32 183L53 168L35 191L32 203L49 188L43 207L33 220L30 241L45 229L52 206L54 180L67 151L68 127Z"
      />
      <path
        fill={core ? lit : shade}
        d="M5 148L26 154Q32 157 29 173L4 172ZM4 177L30 179L29 198Q15 193 4 196ZM4 201L28 202L26 220L4 226ZM4 230L26 226L22 260L3 260Z"
      />
      <path
        d="M3 151L1 197M1 204L1 225M45 198L45 219L31 252M48 226L51 243M17 162L24 166M7 183L21 185M6 209L20 210"
        opacity=".5"
      />
    </g>
  )
  return (
    <svg className="anatomy" viewBox="0 0 270 270" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'skin'} x1="0" y1="0" x2=".9" y2="1">
          <stop stopColor="#235856" />
          <stop offset=".45" stopColor="#0b292e" />
          <stop offset="1" stopColor="#09171f" />
        </linearGradient>
        <linearGradient id={id + 'lit'} x1="0" y1="0" x2=".45" y2="1">
          <stop stopColor="#42edc5" />
          <stop offset=".46" stopColor="#1bc29f" />
          <stop offset="1" stopColor="#0b544d" />
        </linearGradient>
        <radialGradient id={id + 'aura'}>
          <stop stopColor="#11ecbf" stopOpacity=".35" />
          <stop offset="1" stopColor="#0ac7b5" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="135" cy="127" r="134" fill={fill('aura')} />
      <g stroke="#5eedcd" fill="none" strokeWidth=".8">
        <circle cx="135" cy="138" r="113" opacity=".21" />
        <circle cx="135" cy="138" r="103" strokeDasharray="1 5" strokeWidth="2" opacity=".37" />
        <circle cx="135" cy="138" r="128" opacity=".13" />
        <path opacity=".6" d="M18 138h10M242 138h9M135 20v10M47 53l8 8M216 60l6-6" />
        <path
          stroke="#6debcf"
          strokeLinejoin="round"
          strokeWidth="1.2"
          fill={fill('skin')}
          d="M115 41Q114 10 135 10Q159 10 156 42L156 58L135 83L114 56Z"
        />
        <g stroke="#64d9c2" strokeWidth="1.06" strokeLinejoin="round">
          {[-1, 1].map(half)}
        </g>
        <path
          strokeWidth="1.3"
          fill={fill('skin')}
          d="M113 38Q110 6 135 6Q160 6 157 38L160 36L157 49L154 50L151 59L141 68L129 68L118 59L115 50L112 49L110 37Z"
        />
        <g opacity=".35" strokeWidth=".9">
          <path d="M114 28L118 43L122 49L123 56L131 65M156 28L152 43L148 49L147 56L139 65M119 35Q134 40 151 35M135 11V60M119 43Q135 47 151 43" />
        </g>
      </g>
    </svg>
  )
}

export function WaterGlass({ value }: { value: number }) {
  const id = useId(),
    paint = (s: string) => 'url(#' + id + s + ')'
  const level = 133 - 108 * Math.min(value, 1)
  return (
    <svg viewBox="0 0 140 160" className="waterGlass" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'glass'}>
          <stop stopColor="#acfffe" stopOpacity=".6" />
          <stop offset=".05" stopColor="#37d0ec" stopOpacity=".2" />
          <stop offset=".14" stopColor="#b6ffff" stopOpacity=".26" />
          <stop offset=".28" stopColor="#51bfe7" stopOpacity=".04" />
          <stop offset=".64" stopColor="#125e84" stopOpacity=".12" />
          <stop offset=".9" stopColor="#7df5ff" stopOpacity=".2" />
          <stop offset="1" stopColor="#cbffff" stopOpacity=".55" />
        </linearGradient>
        <linearGradient id={id + 'liquid'} x2=".2" y2="1">
          <stop stopColor="#36eee4" />
          <stop offset=".36" stopColor="#07add3" />
          <stop offset="1" stopColor="#0751a1" />
        </linearGradient>
        <radialGradient id={id + 'shine'}>
          <stop stopColor="#3cf5ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#2783f2" stopOpacity="0" />
        </radialGradient>
        <clipPath id={id + 'inside'}>
          <path d="M23 20L33 130C35 144 105 144 107 130L117 20Z" />
        </clipPath>
      </defs>
      <ellipse cx="70" cy="141" rx="68" ry="17" fill={paint('shine')} />
      <path
        fill="#113846"
        fillOpacity=".5"
        stroke="#91effb"
        strokeWidth="1.4"
        d="M19 19L29 135C31 152 109 152 111 135L121 19Z"
      />
      <g clipPath={paint('inside')} opacity={value > 0 ? 1 : 0}>
        <g style={{ transform: 'translateY(' + level + 'px)' }} className="liquid">
          <path fill={paint('liquid')} d="M15 1Q46 -9 77 -3T125 -3V137H15Z" />
          <path d="M15 -3C55 -23 78 22 125 -7V3C80 27 49 -10 15 6Z" fill="#73fffa" opacity=".65" />
          <path d="M15 -3C55 -23 78 20 125 -7" stroke="#afffff" fill="none" strokeWidth="1.6" />
          <path d="M15 3C72 -16 88 11 125 2" stroke="#9afffb" fill="none" />
          {[
            [52, 23, 3],
            [81, 37, 2],
            [60, 45, 1.5],
            [96, 24, 1.5],
            [68, 15, 1.8],
            [55, 60, 1],
            [77, 71, 3],
            [90, 53, 2.4],
            [51, 83, 1.3],
          ].map(([x, y, r]) => (
            <circle
              key={y}
              cx={x}
              cy={y}
              r={r}
              fill="#9fffff"
              fillOpacity=".32"
              stroke="#b7ffff"
              strokeOpacity=".7"
              strokeWidth=".7"
            />
          ))}
        </g>
      </g>
      <path fill={paint('glass')} d="M19 19Q70 36 121 19L111 135C109 152 31 152 29 135Z" />
      <ellipse
        cx="70"
        cy="19"
        rx="51"
        ry="10"
        fill="#7be0ff"
        fillOpacity=".06"
        stroke="#bbfeff"
        strokeWidth="1.7"
      />
      <ellipse cx="70" cy="20" rx="47" ry="7.5" fill="none" stroke="#7adaff" opacity=".65" />
      <path
        d="M29 31L35 104M38 35L41 68M113 34L108 94M35 132Q71 145 105 132"
        strokeLinecap="round"
        fill="none"
        stroke="#d2ffff"
        strokeOpacity=".68"
        strokeWidth="2.5"
      />
    </svg>
  )
}

// Joint coordinates are in profile or front projection, in a 160 × 110 viewport.
type Point = [number, number]
type Pose = [Point, Point, Point, Point, Point, Point, Point, Point, Point, Point, Point]
const joints: Record<Exercise['pose'], Pose> = {
  press: [
    [29, 62],
    [47, 62],
    [100, 63],
    [49, 43],
    [52, 18],
    [38, 42],
    [40, 18],
    [126, 60],
    [139, 94],
    [119, 63],
    [128, 96],
  ],
  curl: [
    [80, 14],
    [80, 31],
    [80, 63],
    [57, 52],
    [48, 28],
    [103, 52],
    [112, 28],
    [70, 78],
    [68, 99],
    [90, 78],
    [92, 99],
  ],
  squat: [
    [75, 17],
    [73, 33],
    [54, 66],
    [56, 46],
    [56, 26],
    [84, 45],
    [92, 26],
    [87, 65],
    [78, 99],
    [99, 69],
    [91, 99],
  ],
  raise: [
    [80, 15],
    [80, 32],
    [80, 62],
    [45, 35],
    [18, 26],
    [115, 35],
    [142, 26],
    [69, 80],
    [64, 101],
    [91, 80],
    [96, 101],
  ],
  pushup: [
    [25, 47],
    [44, 51],
    [88, 64],
    [52, 70],
    [35, 89],
    [56, 74],
    [46, 92],
    [116, 76],
    [140, 86],
    [114, 79],
    [138, 89],
  ],
  row: [
    [110, 28],
    [94, 38],
    [54, 52],
    [70, 27],
    [82, 61],
    [76, 31],
    [91, 61],
    [75, 71],
    [61, 99],
    [86, 72],
    [72, 99],
  ],
  plank: [
    [32, 46],
    [49, 53],
    [91, 62],
    [47, 85],
    [20, 86],
    [57, 91],
    [29, 92],
    [116, 74],
    [143, 84],
    [118, 77],
    [140, 87],
  ],
  pullup: [
    [80, 23],
    [80, 40],
    [80, 72],
    [48, 41],
    [41, 9],
    [112, 41],
    [119, 9],
    [67, 90],
    [82, 102],
    [93, 90],
    [78, 102],
  ],
  lunge: [
    [77, 16],
    [77, 32],
    [75, 63],
    [63, 50],
    [60, 72],
    [91, 50],
    [94, 72],
    [39, 89],
    [13, 97],
    [111, 64],
    [114, 98],
  ],
  stretch: [
    [75, 13],
    [75, 30],
    [69, 68],
    [91, 43],
    [106, 60],
    [68, 46],
    [82, 63],
    [41, 93],
    [13, 95],
    [107, 63],
    [111, 98],
  ],
  fly: [
    [80, 17],
    [80, 34],
    [80, 68],
    [43, 44],
    [23, 20],
    [117, 44],
    [137, 20],
    [62, 77],
    [53, 97],
    [98, 77],
    [107, 97],
  ],
  overhead: [
    [80, 28],
    [80, 43],
    [80, 73],
    [51, 35],
    [51, 10],
    [109, 35],
    [109, 10],
    [70, 85],
    [69, 102],
    [90, 85],
    [91, 102],
  ],
  bridge: [
    [21, 84],
    [38, 79],
    [78, 57],
    [59, 87],
    [85, 87],
    [56, 92],
    [83, 93],
    [108, 42],
    [126, 87],
    [113, 46],
    [134, 90],
  ],
  deadlift: [
    [101, 21],
    [91, 35],
    [58, 61],
    [90, 57],
    [91, 83],
    [100, 57],
    [105, 83],
    [81, 73],
    [74, 98],
    [91, 73],
    [85, 98],
  ],
  dip: [
    [67, 25],
    [66, 42],
    [78, 78],
    [42, 43],
    [48, 67],
    [52, 47],
    [57, 70],
    [108, 77],
    [139, 95],
    [110, 81],
    [144, 99],
  ],
  crunch: [
    [49, 44],
    [59, 58],
    [85, 88],
    [39, 64],
    [46, 49],
    [49, 73],
    [55, 52],
    [104, 53],
    [130, 89],
    [113, 55],
    [138, 92],
  ],
}
export function MotionArt({ exercise }: { exercise: Exercise }) {
  const { pose, gear, muscle } = exercise
  const [head, shoulder, hip, e1, h1, e2, h2, k1, f1, k2, f2] = joints[pose]
  const front = ['pullup', 'raise', 'fly', 'curl', 'overhead'].includes(pose)
  const line = (a: Point, b: Point, width: number, lit = false) => (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#87f6e0" strokeWidth={width + 2} />
      <line
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={lit ? '#20ceab' : '#143638'}
        strokeWidth={width}
      />
      <line
        x1={a[0] - 1}
        y1={a[1] - 1}
        x2={b[0] - 1}
        y2={b[1] - 1}
        opacity=".48"
        stroke="#88ffe4"
        strokeWidth="1.4"
      />
    </g>
  )
  const arm = (sign: number, e: Point, h: Point) => (
    <g>
      {line(
        [shoulder[0] + (front ? sign * 12 : sign * 3), shoulder[1]],
        e,
        8,
        ['Shoulders', 'Biceps', 'Triceps'].includes(muscle),
      )}
      {line(e, h, 6)}
      {gear === 'Dumbbells' ? (
        <g
          transform={'translate(' + h.join(' ') + ')'}
          fill="#15957e"
          stroke="#a2ffe4"
          strokeWidth="1.5"
        >
          <path d="M-10 0H10" />
          <rect x="-10" y="-6" width="5" height="12" rx="2" />
          <rect x="5" y="-6" width="5" height="12" rx="2" />
        </g>
      ) : null}
    </g>
  )
  const leg = (k: Point, f: Point) => (
    <g>
      {line(hip, k, 12, muscle === 'Legs')}
      {line(k, f, 8)}
      {line(f, [f[0] + (front && f[0] < 80 ? -7 : 7), f[1] + 1], 5)}
    </g>
  )
  return (
    <svg
      viewBox="0 0 160 110"
      aria-hidden="true"
      className="motionArt"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g stroke="#518f91" strokeWidth="3" fill="none">
        <path d="M13 104H148" opacity=".45" />
        {pose === 'press' ? (
          <path d="M18 71H110M30 73V99M99 73V99" />
        ) : pose === 'pullup' ? (
          <path d="M19 9H141" />
        ) : pose === 'dip' ? (
          <path d="M13 71H61V99" />
        ) : null}
      </g>
      <g opacity=".68">
        {leg(k1, f1)}
        {arm(-1, e1, h1)}
      </g>
      {leg(k2, f2)}
      {line(hip, shoulder, front ? 23 : 16, muscle === 'Core')}
      {line(shoulder, head, 8)}
      {front ? (
        <path
          d={
            'M' +
            shoulder[0] +
            ' ' +
            shoulder[1] +
            'm-14 -4q12 -3 14 1q8 -3 14 0l-2 13l-12 2l-12 -2z'
          }
          stroke="#94ffe2"
          fill={muscle === 'Chest' ? '#31dbae' : '#21635d'}
        />
      ) : (
        line(
          shoulder,
          [(shoulder[0] * 2 + hip[0]) / 3, (shoulder[1] * 2 + hip[1]) / 3],
          17,
          ['Back', 'Chest'].includes(muscle),
        )
      )}
      <ellipse
        cx={head[0]}
        cy={head[1]}
        rx="8"
        ry="10"
        fill="#214b4b"
        stroke="#acffee"
        strokeWidth="1.8"
      />
      {arm(1, e2, h2)}
      {gear === 'Barbell' ? (
        <g
          transform={'translate(' + [(h1[0] + h2[0]) / 2, h1[1]].join(' ') + ')'}
          fill="#126459"
          stroke="#9fffea"
          strokeWidth="2"
        >
          <path d="M-39 0H39" />
          {[-1, 1].map((s) => (
            <g key={s} transform={'scale(' + s + ' 1)'}>
              <rect x="24" y="-12" width="7" height="24" rx="3" />
              <rect x="31" y="-9" width="5" height="18" rx="2" />
            </g>
          ))}
        </g>
      ) : null}
    </svg>
  )
}
