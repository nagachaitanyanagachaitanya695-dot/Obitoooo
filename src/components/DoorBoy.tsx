/**
 * An original anime-style character for the "tap to enter" door: sharp spiky black hair
 * with one crimson streak, glowing red eyes, and a black high-collar cloak lined in crimson,
 * the KNC colours. He breathes, blinks and pokes his finger toward the words.
 * Pure SVG + CSS: a few kilobytes and no script.
 */
export default function DoorBoy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 320" className={`door-boy ${className}`} aria-hidden>
      <defs>
    <linearGradient id="db-skin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#fbe3d4"/>
      <stop offset="100%" stopColor="#eec0a6"/>
    </linearGradient>
    <linearGradient id="db-hair" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stopColor="#3a3550"/>
      <stop offset="55%" stopColor="#16131f"/>
      <stop offset="100%" stopColor="#07060a"/>
    </linearGradient>
    <linearGradient id="db-cloak" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stopColor="#2c2934"/>
      <stop offset="100%" stopColor="#0a090d"/>
    </linearGradient>
    <linearGradient id="db-lining" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#ff3347"/>
      <stop offset="100%" stopColor="#7c0b17"/>
    </linearGradient>
    <radialGradient id="db-iris" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stopColor="#ffd0d3"/>
      <stop offset="30%" stopColor="#ff2b3f"/>
      <stop offset="100%" stopColor="#5c0510"/>
    </radialGradient>
    <linearGradient id="db-fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="70%" stopColor="#fff"/>
      <stop offset="100%" stopColor="#000"/>
    </linearGradient>
    <mask id="db-bodyfade"><rect width="260" height="320" fill="url(#db-fade)"/></mask>
    <clipPath id="db-eyeL"><path d="M86 108 Q98 100 113 106 L111 118 Q99 122 89 117 Z"/></clipPath>
    <clipPath id="db-eyeR"><path d="M124 106 Q135 100 147 104 L145 115 Q135 120 126 116 Z"/></clipPath>
  </defs>
      <g className="db-body">
  

  <g mask="url(#db-bodyfade)">
    <path d="M24 320 L32 234 Q40 200 78 188 L106 180 L136 180 L166 190 Q198 202 206 232 L216 320 Z" fill="url(#db-cloak)"/>
    <path d="M106 182 L120 236 L136 182 L131 320 L109 320 Z" fill="url(#db-lining)"/>
    <path d="M111 204 L120 238 L130 204 L127 320 L113 320 Z" fill="#0d0b11"/>
    <path d="M58 236 Q62 276 56 320 M86 224 Q92 272 90 320 M178 236 Q180 274 188 320" fill="none" stroke="#3b3746" strokeWidth="1.5" opacity="0.8"/>
    <path d="M24 320 L32 234 Q40 200 78 188" fill="none" stroke="#ff2b3f" strokeWidth="1.2" opacity="0.5"/>
  </g>
  {/* high collar, inside seen behind the neck */}
  <path d="M82 190 L78 146 Q120 132 162 144 L158 192 Z" fill="#141219"/>
  <path d="M80 150 Q120 136 160 148 L160 152 Q120 140 80 154 Z" fill="url(#db-lining)"/>
  {/* neck */}
  <path d="M106 140 L134 140 L136 176 Q120 184 104 176 Z" fill="#e2ac91"/>
  <path d="M106 150 Q120 164 134 150 L134 140 L106 140 Z" fill="#c98b72" opacity="0.7"/>
  {/* collar fronts */}
  <path d="M82 190 L78 146 Q92 156 108 180 Z" fill="url(#db-cloak)" stroke="#45404f" strokeWidth="1"/>
  <path d="M78 146 Q92 156 108 180" fill="none" stroke="#ff2b3f" strokeWidth="1.6"/>
  <path d="M158 192 L162 144 Q148 156 132 180 Z" fill="url(#db-cloak)" stroke="#45404f" strokeWidth="1"/>
  <path d="M162 144 Q148 156 132 180" fill="none" stroke="#ff2b3f" strokeWidth="1.6"/>
  <g className="db-head">
    {/* face */}
    <path d="M84 82 C84 60 104 50 122 52 C142 54 152 70 151 90 L149 110 C147 126 138 142 124 154 L118 158 C106 154 96 144 90 130 C86 120 84 102 84 82 Z" fill="url(#db-skin)"/>
    {/* cel shadow on the left cheek and under the hair */}
    <path d="M84 82 C84 100 86 120 90 130 C96 144 106 154 118 158 C106 148 98 132 96 116 C94 102 92 92 84 82 Z" fill="#e5ad94" opacity="0.8"/>
    <path d="M86 86 Q118 74 150 86 L150 96 Q118 86 86 96 Z" fill="#d99c84" opacity="0.55"/>
    <path d="M149 110 C147 126 138 142 124 154 L118 158 C130 146 140 130 143 112 Z" fill="#e5ad94" opacity="0.6"/>
    {/* ear */}
    <path d="M85 104 Q76 100 77 112 Q79 124 89 126 Z" fill="#e8b49b"/>

    {/* brows: sharp and angled */}
    <path d="M85 97 L112 102 L111 105.5 L86 100.5 Z" fill="#14111b"/>
    <path d="M124 102 L148 95 L148 98.5 L125 105.5 Z" fill="#14111b"/>

    {/* eyes */}
    <g className="db-eyes">
      <ellipse className="db-glow" cx="101" cy="112" rx="13" ry="9" fill="#ff2b3f" opacity="0.18"/>
      <ellipse className="db-glow" cx="136" cy="111" rx="12" ry="8" fill="#ff2b3f" opacity="0.18"/>
      <g clipPath="url(#db-eyeL)">
        <path d="M86 108 Q98 100 113 106 L111 118 Q99 122 89 117 Z" fill="#fff4f2"/>
        <ellipse cx="101" cy="111" rx="7.4" ry="9" fill="url(#db-iris)"/>
        <ellipse cx="101.6" cy="112" rx="2.2" ry="5" fill="#1a0206"/>
        <path d="M84 104 L114 104 L114 109 L84 111 Z" fill="#000" opacity="0.3"/>
      </g>
      <circle cx="98" cy="108" r="2" fill="#fff"/>
      <circle cx="104" cy="116" r="1" fill="#fff" opacity="0.7"/>
      <path d="M83 110 Q96 98 115 105" fill="none" stroke="#0c0a10" strokeWidth="4" strokeLinecap="round"/>
      <path d="M90 120 Q100 122 110 118" fill="none" stroke="#7a4a44" strokeWidth="1.2"/>

      <g clipPath="url(#db-eyeR)">
        <path d="M124 106 Q135 100 147 104 L145 115 Q135 120 126 116 Z" fill="#fff4f2"/>
        <ellipse cx="136" cy="110" rx="6.6" ry="8.4" fill="url(#db-iris)"/>
        <ellipse cx="136.5" cy="111" rx="2" ry="4.6" fill="#1a0206"/>
        <path d="M122 103 L149 102 L149 107 L122 109 Z" fill="#000" opacity="0.3"/>
      </g>
      <circle cx="133.4" cy="107" r="1.8" fill="#fff"/>
      <circle cx="139" cy="114.5" r="0.9" fill="#fff" opacity="0.7"/>
      <path d="M122 106 Q135 98 150 103" fill="none" stroke="#0c0a10" strokeWidth="3.6" strokeLinecap="round"/>
      <path d="M127 118 Q136 120 144 115" fill="none" stroke="#7a4a44" strokeWidth="1.2"/>
    </g>

    {/* nose and mouth */}
    <path d="M119 116 L115 128 L120 129" fill="none" stroke="#c9876f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M108 139 Q117 141 126 136" fill="none" stroke="#7a3a36" strokeWidth="2" strokeLinecap="round"/>
    <path d="M126 136 l3 -2" stroke="#7a3a36" strokeWidth="1.6" strokeLinecap="round"/>

    {/* hair */}
    <g className="db-hair">
      <path d="M86 126
        L80 112 L62 100 L38 88 L64 78 L32 54 L70 56 L50 22 L90 40 L96 4 L116 32 L146 2 L146 34 L180 18 L166 50 L198 56 L166 70 L184 92 L158 88
        L160 126 L152 104 L148 84 L141 104 L134 84 L127 106 L120 82 L114 116 L107 84 L99 102 L93 84 L88 108 Z"
        fill="url(#db-hair)"/>
      <path d="M90 100 L80 142 L96 118 Z M152 98 L158 138 L146 116 Z" fill="url(#db-hair)"/>
      <path d="M120 82 L114 116 L124 92 L132 60 L138 30 L124 54 Z" fill="#e0152b"/>
      <path d="M128 64 L124 92 L130 76 Z" fill="#ff6b7a" opacity="0.7"/>
      <path d="M70 58 Q96 38 128 36" fill="none" stroke="#6a6488" strokeWidth="2.5" strokeLinecap="round" opacity="0.75"/>
      <path d="M150 40 Q168 50 176 64" fill="none" stroke="#6a6488" strokeWidth="2" strokeLinecap="round" opacity="0.55"/>
      <path d="M66 82 Q74 90 82 100" fill="none" stroke="#4d4866" strokeWidth="2" strokeLinecap="round" opacity="0.6"/>
    </g>
  </g>

  {/* pointing arm (character's left, toward the words) */}
  <g className="db-arm">
    <path d="M158 198 Q188 190 206 150 L228 162 Q212 206 182 230 Z" fill="url(#db-cloak)" stroke="#45404f" strokeWidth="1"/>
    <path d="M204 146 L230 162 L234 154 L210 138 Z" fill="url(#db-lining)"/>
    <path d="M168 210 Q190 198 204 176" fill="none" stroke="#3b3746" strokeWidth="1.5"/>
    <path d="M210 140 Q212 124 226 122 Q238 122 238 134 Q236 146 222 148 Z" fill="url(#db-skin)"/>
    <path d="M226 124 Q232 128 230 136" fill="none" stroke="#c9876f" strokeWidth="1.2"/>
    <path d="M230 124 L248 100" stroke="#eec0a6" strokeWidth="8" strokeLinecap="round"/>
    <path d="M231 124 L248 102" stroke="#fbe3d4" strokeWidth="4.5" strokeLinecap="round"/>
    <path d="M214 136 Q222 134 228 138 M215 142 Q222 140 227 143" fill="none" stroke="#c9876f" strokeWidth="1.1"/>
    <g className="db-spark" stroke="#ff4a5a" strokeWidth="3" strokeLinecap="round">
      <path d="M252 90 l4 -8"/><path d="M256 100 l8 -2"/><path d="M244 88 l-1 -9"/>
    </g>
  </g>
      </g>
    </svg>
  );
}
