const INK = '#5a3e2b'

/** Sunny café wall: window, shelf, pendant lamp, table edge. */
export function CozyScene() {
  return (
    <div className="scene-decor" aria-hidden>
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="wallpaper" width="64" height="64" patternUnits="userSpaceOnUse">
            <circle cx="16" cy="16" r="4" fill="#efcfb2" />
            <circle cx="48" cy="48" r="4" fill="#efcfb2" />
          </pattern>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfe0ef" />
            <stop offset="1" stopColor="#fde7c8" />
          </linearGradient>
          <radialGradient id="lampGlow">
            <stop offset="0" stopColor="#fff1c7" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff1c7" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sunGlow">
            <stop offset="0" stopColor="#fff6dc" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1600" height="1000" fill="#f7e2cc" />
        <rect width="1600" height="1000" fill="url(#wallpaper)" />
        <rect y="640" width="1600" height="360" fill="#ecc6a2" />
        <rect y="632" width="1600" height="16" fill="#f8dcc0" stroke={INK} strokeWidth="4" />
        {[80, 280, 1320, 1520].map((x) => (
          <rect key={x} x={x} y="680" width="150" height="230" rx="16" fill="none" stroke="#d9a982" strokeWidth="5" />
        ))}

        <ellipse cx="220" cy="300" rx="320" ry="300" fill="url(#sunGlow)" />
        <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
          <path d="M60 520 V170 a150 150 0 0 1 300 0 V520 Z" fill="url(#sky)" />
          <circle cx="250" cy="200" r="42" fill="#fff2c4" strokeWidth="5" />
          <path d="M100 300 q30 -26 62 -6 q22 -26 54 -6 q30 4 22 30 H96 q-14 -10 4 -18 Z" fill="#fffaf0" strokeWidth="4" />
          <path d="M210 120 V520 M60 340 H360" fill="none" strokeWidth="6" />
          <path d="M60 520 V170 a150 150 0 0 1 300 0 V520 Z" fill="none" strokeWidth="9" />
          <rect x="34" y="516" width="352" height="26" rx="10" fill="#fff3e3" />
          <path d="M150 516 q-6 -60 -40 -70 q30 6 44 40 q4 -60 -28 -96 q44 26 44 96 q16 -40 52 -46 q-34 22 -36 76 Z" fill="#9cc495" strokeWidth="4" />
          <path d="M128 474 h64 l-8 44 h-48 Z" fill="#e39672" strokeWidth="5" />
        </g>

        <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
          <rect x="1210" y="300" width="330" height="22" rx="8" fill="#d39b65" />
          <path d="M1240 322 l18 38 M1510 322 l-18 38" fill="none" />
          <rect x="1236" y="236" width="56" height="64" rx="12" fill="#fbe3b5" />
          <rect x="1244" y="224" width="40" height="16" rx="5" fill="#d39b65" />
          <path d="M1312 300 v-58 q0 -14 14 -14 h34 q14 0 14 14 v58 Z" fill="#f1a597" />
          <path d="M1374 252 q24 0 24 18 q0 18 -24 18" fill="none" />
          <path d="M1424 300 l8 -46 h56 l8 46 Z" fill="#cfe6f3" />
          <path d="M1460 254 q-18 -40 -48 -44 q34 -2 48 26 q8 -40 40 -52 q-24 24 -26 70" fill="#9cc495" />
          <rect x="1236" y="96" width="290" height="20" rx="8" fill="#d39b65" />
          <path d="M1262 96 v-30 h56 v30 M1340 96 v-44 h40 v44 M1400 96 v-36 h70 v36" fill="#fff8ec" />
          <path d="M1490 116 q4 50 -20 92 M1490 116 q20 40 4 110 M1490 116 q-30 30 -36 70" fill="none" stroke="#7fa77a" strokeWidth="6" strokeLinecap="round" />
        </g>

        <ellipse cx="800" cy="210" rx="260" ry="190" fill="url(#lampGlow)" />
        <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
          <path d="M800 0 V110" fill="none" strokeWidth="4" />
          <path d="M740 170 q0 -60 60 -60 q60 0 60 60 Z" fill="#f1a597" />
          <path d="M786 170 a14 14 0 0 0 28 0" fill="#fff2c4" strokeWidth="4" />
        </g>

        <g stroke={INK} strokeWidth="6" strokeLinejoin="round">
          <rect x="-20" y="890" width="1640" height="140" rx="20" fill="#d39b65" />
          <path d="M-20 932 H1620" fill="none" stroke="#b97f4d" strokeWidth="4" />
          <path d="M1360 892 v-70 q0 -10 10 -10 h84 q10 0 10 10 v70" fill="#fff8ec" />
          <path d="M1464 834 q30 0 30 22 q0 22 -30 22" fill="none" />
          <path d="M1390 790 q-14 -20 0 -40 q14 -20 0 -40 M1426 790 q-14 -20 0 -40 q14 -20 0 -40" fill="none" stroke="#c9a788" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="170" cy="890" rx="110" ry="22" fill="#fff8ec" />
          <path d="M100 884 q30 -60 70 -60 q40 0 70 60 Z" fill="#f3c37c" />
          <path d="M140 840 q10 20 0 40 M180 832 q10 24 0 50 M214 846 q8 18 0 36" fill="none" stroke="#c98b45" strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  )
}

/** Rainy night café in chunky pixels: window with city lights, neon sign, counter. */
export function PixelScene() {
  const lit: [number, number, string][] = [
    [22, 60, '#f4c26b'], [28, 60, '#f4c26b'], [22, 70, '#7fd1c7'], [40, 52, '#f4c26b'], [46, 64, '#f08aa6'],
    [62, 72, '#f4c26b'], [68, 58, '#7fd1c7'], [74, 72, '#f4c26b'], [86, 66, '#f4c26b'], [92, 54, '#f08aa6'],
  ]
  const rain = Array.from({ length: 28 }, (_, i) => [(i * 37) % 96 + 12, (i * 23) % 70 + 22] as const)
  return (
    <div className="scene-decor" aria-hidden>
      <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="320" height="200" fill="#2c2142" />
        {Array.from({ length: 20 }, (_, r) =>
          Array.from({ length: 12 }, (_, c) => (
            <rect key={`${r}-${c}`} x={c * 28 + (r % 2) * 14} y={r * 8} width="27" height="7" fill="#33264c" />
          )),
        )}

        <rect x="8" y="16" width="100" height="92" fill="#120d22" />
        <rect x="10" y="18" width="96" height="88" fill="#1c1a3c" />
        <rect x="10" y="18" width="96" height="22" fill="#232350" />
        <rect x="10" y="40" width="96" height="12" fill="#1f1e46" />
        <rect x="14" y="54" width="20" height="52" fill="#151230" />
        <rect x="36" y="46" width="16" height="60" fill="#18143a" />
        <rect x="56" y="62" width="24" height="44" fill="#151230" />
        <rect x="82" y="50" width="18" height="56" fill="#18143a" />
        {lit.map(([x, y, c], i) => (
          <rect key={i} x={x} y={y} width="3" height="3" fill={c} />
        ))}
        {rain.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="1" height="4" fill="#5b6aa0" opacity="0.7" />
        ))}
        <rect x="56" y="18" width="2" height="88" fill="#120d22" />
        <rect x="10" y="60" width="96" height="2" fill="#120d22" />
        <rect x="4" y="106" width="108" height="6" fill="#5a3c2a" />
        <rect x="4" y="106" width="108" height="2" fill="#7a5236" />
        <rect x="20" y="96" width="10" height="10" fill="#b5603f" />
        <rect x="18" y="88" width="4" height="8" fill="#5fa86a" />
        <rect x="24" y="84" width="4" height="12" fill="#4b8f58" />
        <rect x="28" y="90" width="4" height="6" fill="#5fa86a" />

        <rect x="230" y="22" width="70" height="26" fill="#1d1530" />
        <rect x="232" y="24" width="66" height="22" fill="#2a1d40" />
        {[[238, 30], [242, 30], [246, 30], [238, 34], [238, 38], [242, 38], [246, 38], [246, 34]].map(([x, y], i) => (
          <rect key={`o${i}`} x={x} y={y} width="3" height="3" fill="#f08aa6" />
        ))}
        {[[254, 30], [254, 34], [254, 38], [258, 30], [262, 30], [262, 34], [258, 34]].map(([x, y], i) => (
          <rect key={`p${i}`} x={x} y={y} width="3" height="3" fill="#f08aa6" />
        ))}
        {[[270, 30], [270, 34], [270, 38], [274, 30], [278, 30], [274, 34], [274, 38], [278, 38]].map(([x, y], i) => (
          <rect key={`e${i}`} x={x} y={y} width="3" height="3" fill="#f08aa6" />
        ))}
        {[[286, 30], [286, 34], [286, 38], [290, 34], [294, 30], [294, 34], [294, 38]].map(([x, y], i) => (
          <rect key={`n${i}`} x={x} y={y} width="3" height="3" fill="#f08aa6" />
        ))}

        <rect x="159" y="0" width="2" height="18" fill="#120d22" />
        <rect x="146" y="18" width="28" height="4" fill="#f4b55f" />
        <rect x="142" y="22" width="36" height="6" fill="#d98f3f" />
        <rect x="150" y="28" width="20" height="3" fill="#fff1c7" />
        <rect x="120" y="30" width="80" height="40" fill="#f4b55f" opacity="0.06" />
        <rect x="132" y="30" width="56" height="30" fill="#f4b55f" opacity="0.06" />

        <rect x="236" y="70" width="70" height="4" fill="#5a3c2a" />
        <rect x="244" y="56" width="10" height="14" fill="#73c7ba" />
        <rect x="258" y="60" width="8" height="10" fill="#f6e6c4" />
        <rect x="270" y="54" width="12" height="16" fill="#f08aa6" />
        <rect x="286" y="58" width="10" height="12" fill="#f4b55f" />

        <rect x="0" y="176" width="320" height="24" fill="#4a2c1e" />
        <rect x="0" y="176" width="320" height="4" fill="#7a4a32" />
        <rect x="0" y="180" width="320" height="2" fill="#5a3826" />
        <rect x="270" y="160" width="16" height="16" fill="#f6e6c4" />
        <rect x="286" y="164" width="4" height="8" fill="#f6e6c4" />
        <rect x="272" y="162" width="12" height="3" fill="#6b3f2a" />
        <rect x="274" y="150" width="2" height="6" fill="#b9a8c8" opacity="0.6" />
        <rect x="279" y="146" width="2" height="8" fill="#b9a8c8" opacity="0.6" />
        <rect x="26" y="164" width="22" height="12" fill="#b5603f" />
        <rect x="24" y="150" width="6" height="14" fill="#5fa86a" />
        <rect x="32" y="144" width="6" height="20" fill="#4b8f58" />
        <rect x="40" y="152" width="6" height="12" fill="#5fa86a" />
      </svg>
    </div>
  )
}
