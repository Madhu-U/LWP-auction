import { memo } from 'react'

function random(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const star = 'M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10'
function Pine({
  x,
  y,
  h,
  lit = false,
}: {
  x: number
  y: number
  h: number
  lit?: boolean
}) {
  const rand = random(x + 600)
  return (
    <g transform={`translate(${x} ${y - h}) scale(${h / 200})`}>
      <path d="M-5 165h11v35H-5z" fill="#462d24" />
      {[4, 3, 2, 1, 0].map((i) => (
        <g
          key={i}
          transform={`translate(0 ${i * 27 + 2}) scale(${0.52 + i * 0.148} ${0.76 + i * 0.09})`}
        >
          <path
            d="M0 0Q-20 41 -51 60l14 -1 -14 10q18 2 29 -3l-7 6 21 -5 -1 6 20 -5 12 5 -2 -6q15 6 30 3l-15 -12 13 2Q17 35 0 0"
            fill={i % 2 ? '#0d4c42' : '#0a4038'}
          />
          <path
            d="M0 0Q-12 35 -51 60q8 2 25 -4 -5 9 -11 12 23 -5 37 -20 15 14 36 14l-8 -7 20 5Q15 31 0 0"
            fill="#226254"
          />
          <path
            d="M0 -2Q-15 29 -43 50Q-38 56 -15 44Q-20 52 -27 55Q-11 57 0 47Q14 57 21 53L15 45Q30 54 41 50Q13 27 0 -2"
            fill="#a2cec1"
          />
          <path
            d="M0 -3Q-14 26 -42 49Q-30 48 -9 36L-17 47Q-6 45 0 38Q9 45 15 45L10 37Q27 49 39 49Q10 21 0 -3"
            fill="#f2f6e9"
          />
          {lit &&
            Array.from({ length: 4 }, (_, j) => (
              <g
                key={j}
                transform={`translate(${(j - 1.5) * 20 + rand() * 6} ${53 + rand() * 10})`}
              >
                <circle r="13" fill="url(#glow)" />
                <circle r="2.9" fill={rand() < 0.23 ? '#f54c37' : '#ffdd86'} />
              </g>
            ))}
        </g>
      ))}
      {lit && (
        <path
          d="M0 -13L3 -5 12 -5 5 1 8 10 0 5 -8 10 -5 1 -12 -5 -3 -5Z"
          fill="#ffce67"
        />
      )}
    </g>
  )
}
function House({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M65 -68q-13 -13 1 -17t2 -20q29 16 8 22t-1 16"
        fill="#f8fff5"
        opacity=".35"
      />
      <path d="M65 -49v-22h9v24" fill="#982f29" />
      <path
        d="M64 -71h11"
        stroke="white"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 0v-39l27 -27 28 29V0" fill="#c04531" />
      <path d="M55 0v-38h48V0" fill="#852e28" />
      <path d="M26 -67h55l30 32H55z" fill="#badbd1" />
      <path
        d="M-5 -33l32 -34 29 32h52l-28 -31H27"
        stroke="#f8fbef"
        strokeWidth="7"
        fill="#f8fbef"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path d="M20 0v-19a7 7 0 0 1 14 0V0" fill="#5d3027" />
      <circle cx="30" cy="-9" r="1.5" fill="#ffca6a" />
      {[
        [26, -41],
        [9, -17],
        [44, -17],
        [67, -18],
        [90, -18],
      ].map(([a, b]) => (
        <g key={a} transform={`translate(${a} ${b})`}>
          <circle r="24" fill="url(#glow)" />
          <rect x="-5" y="-7" width="10" height="14" rx="1" fill="#ffe191" />
          <path d="M0 -7v14M-5 0H5" stroke="#be652f" />
        </g>
      ))}
    </g>
  )
}
function Snowman() {
  return (
    <g transform="translate(928 198) rotate(6)">
      <path
        d="M-12 -3l-28 -17m6 3 -2 -9m48 21 29 -29m-6 6 1 -8"
        stroke="#754632"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle r="29" cy="5" fill="#d6eae2" />
      <circle r="26" cx="-3" cy="2" fill="#fffdf3" />
      <circle r="21" cy="-32" fill="#f9fcf4" />
      <path
        d="M-23 -46l47 -2 -1 7 -46 2zM-15 -46l2 -21 26 1 2 21"
        fill="#102e31"
      />
      <path d="M-14 -51h29v5h-29z" fill="#e24834" />
      <path
        d="M-15 -15q14 7 31 -1m-24 3 -6 25"
        stroke="#d7382b"
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M-16 1l8 2m-7 -8 8 2" stroke="#f8b741" strokeWidth="3" />
      <path d="M-7 -34l-25 5 25 1" fill="#f58726" />
      {[
        [0, -36],
        [-13, -36],
        [2, -2],
        [2, 9],
      ].map(([a, b]) => (
        <circle key={a + '-' + b} cx={a} cy={b} r="2.4" fill="#253738" />
      ))}
      <path
        d="M-12 -25q6 5 12 -1"
        stroke="#47413f"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </g>
  )
}
export const Winter = memo(function Winter() {
  const rand = random(23)
  return (
    <svg
      aria-hidden="true"
      className="winter"
      viewBox="0 0 1160 250"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#073931" />
          <stop offset="1" stopColor="#14604c" />
        </linearGradient>
        <radialGradient id="glow">
          <stop stopColor="#ffdc69" stopOpacity=".68" />
          <stop offset="1" stopColor="#ffae39" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist">
          <stop stopColor="#91c5ae" stopOpacity=".45" />
          <stop offset=".4" stopColor="#91c5ae" stopOpacity="0" />
          <stop offset=".6" stopColor="#91c5ae" stopOpacity="0" />
          <stop offset="1" stopColor="#91c5ae" stopOpacity=".45" />
        </linearGradient>
      </defs>
      <path fill="url(#sky)" d="M0 0h1160v250H0z" />
      <path
        fill="url(#mist)"
        d="M0 90Q130 93 370 227H810Q930 130 1160 90v160H0z"
      />
      {Array.from({ length: 205 }, (_, i) => {
        const x = rand() * 1160,
          y = rand() * 246
        return x > 350 && x < 810 && y > 22 && y < 222 ? null : (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={0.5 + rand() * 1.45}
            opacity={rand() * 0.68 + 0.23}
            fill="#fafbee"
          />
        )
      })}
      {[
        [146, 72],
        [268, 128],
        [329, 53],
        [400, 169],
        [821, 101],
        [901, 53],
        [995, 116],
        [733, 24],
        [227, 92],
        [1071, 62],
      ].map(([x, y], i) => (
        <path
          key={x}
          d={star}
          transform={`translate(${x} ${y}) scale(${i % 2 ? 0.68 : 1})`}
          fill="#ffda81"
        />
      ))}
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(1160 0) scale(-1 1)' : ''}>
          {Array.from({ length: 48 }, (_, i) => {
            const x = i * 9,
              y = 135 + x * 0.27 + rand() * 13
            return (
              <path
                key={i}
                transform={`translate(${x} ${y}) scale(${0.4 + rand()})`}
                d="M0 -25L-8 -4H-5L-12 9H-8L-17 27H-12L-23 49H23L12 27H17L8 9H12L5 -4H8Z"
                fill={i % 2 ? '#216556' : '#246554'}
              />
            )
          })}
          <path fill="#8fbeb1" d="M0 173Q140 166 400 244L420 250H0Z" />
          <path fill="#e0ede4" d="M0 184Q127 175 390 244L420 250H0Z" />
          <path
            d="M-15 4Q139 85 309 -17"
            stroke="#102720"
            strokeWidth="3"
            fill="none"
          />
          {Array.from({ length: 10 }, (_, i) => {
            const t = (i + 0.6) / 10
            return (
              <g
                key={i}
                transform={`translate(${-15 + 308 * t + 16 * t * t} ${4 + 162 * t - 183 * t * t}) rotate(${24 - t * 50})`}
              >
                <path d="M-2 -1h4v8h-4z" fill="#24362c" />
                <circle cy="10" r="19" fill="url(#glow)" />
                <ellipse
                  cy="10"
                  rx="3.8"
                  ry="5.8"
                  fill={
                    ['#ffdc76', '#ff7051', '#ffeba4', '#9fe9c2'][(i + side) % 4]
                  }
                />
              </g>
            )
          })}
        </g>
      ))}
      <Pine x={238} y={212} h={89} />
      <Pine x={276} y={223} h={59} />
      <House x={112} y={218} s={1.04} />
      <Pine x={24} y={218} h={157} />
      <Pine x={95} y={237} h={136} lit />
      <Pine x={-4} y={247} h={110} />
      <Pine x={866} y={227} h={65} />
      <Pine x={980} y={211} h={92} />
      <Pine x={1119} y={214} h={157} />
      <Pine x={1048} y={227} h={138} lit />
      <Pine x={1153} y={235} h={105} />
      <path
        fill="#f3f7ef"
        d="M0 223Q132 190 295 231T584 260Q720 269 895 221T1160 226V250H0Z"
      />
      <Snowman />
      <path
        fill="#c3ded6"
        d="M0 206Q145 244 263 240T445 261H704Q808 219 932 226T1160 207V250H0Z"
      />
      <path
        fill="#f8faf3"
        d="M0 205Q138 238 255 237T452 260H696Q808 227 935 230T1160 207V250H0Z"
      />
    </svg>
  )
})

export function Tree() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 70" width="39" height="44">
      <rect x="27" y="49" width="10" height="19" rx="2" fill="#905630" />
      <path
        d="M32 7L13 32H21L7 48H16L3 61Q32 66 61 61L48 48H57L43 32H51Z"
        fill="#116347"
      />
      <path
        d="M32 9L13 32Q34 36 51 32ZM21 32L7 48Q27 52 44 45L32 33Z"
        fill="#188159"
      />
      <path
        d="M14 43Q30 46 45 32M24 24Q30 30 45 31M17 48Q34 49 51 59"
        stroke="#ffcc5b"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M32 0L35 7 43 8 37 13 39 21 32 17 25 21 27 13 21 8 29 7Z"
        fill="#efaa25"
      />
      {[
        [31, 29],
        [39, 43],
        [20, 54],
        [44, 55],
        [20, 39],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r="3.7"
          fill={i % 2 ? '#fff4c9' : '#ef4334'}
        />
      ))}
    </svg>
  )
}
