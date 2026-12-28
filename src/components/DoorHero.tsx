/**
 * An original cloaked figure for the door scene, seen from below: tattered high-collar
 * cloak with a crimson rim light from the moon behind him, one glowing eye, and an open
 * hand reaching toward the viewer and the "tap to enter" words. Pure SVG; CSS animates it.
 */
export default function DoorHero({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 720" className={className} aria-hidden>
      <defs>
    <linearGradient id="dh-cl" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0%" stopColor="#1d1424"/>
      <stop offset="60%" stopColor="#0d0910"/>
      <stop offset="100%" stopColor="#050307"/>
    </linearGradient>
    <linearGradient id="dh-sk" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#f1ddd6"/>
      <stop offset="100%" stopColor="#b98f86"/>
    </linearGradient>
    <radialGradient id="dh-eg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#fff2f2"/>
      <stop offset="35%" stopColor="#ff3347"/>
      <stop offset="100%" stopColor="#ff2b3f" stopOpacity="0"/>
    </radialGradient>
  </defs>
  

  <g className="hero">
    {/* cloak back panel, blowing right */}
    <g className="hero-cape">
      <path d="M146 160 C136 260 116 380 70 600 L96 584 L104 616 L132 590 L150 628 L174 600 L198 640 L226 606 L252 644 L276 600 L306 626 L322 588 L356 604 L344 566 L392 566 L350 520 C320 420 300 300 270 160 Z" fill="url(#dh-cl)"/>
      <path d="M146 160 C136 260 116 380 70 600" fill="none" stroke="#ff2b3f" strokeWidth="2.5" opacity="0.9"/>
      <path d="M270 160 C300 300 320 420 350 520 L392 566" fill="none" stroke="#ff2b3f" strokeWidth="2" opacity="0.7"/>
      <path d="M150 330 Q140 450 120 560 M200 320 Q205 460 200 600 M240 330 Q270 450 300 580" fill="none" stroke="#2c1e33" strokeWidth="2"/>
    </g>

    {/* legs, seen from below */}
    <path d="M186 430 L170 640 L150 690 L198 694 L206 640 L214 440 Z" fill="#0b080e"/>
    <path d="M222 440 L232 640 L240 694 L284 690 L262 640 L246 430 Z" fill="#0b080e"/>
    <path d="M150 690 L198 694 L200 704 L146 702 Z M240 694 L284 690 L288 702 L238 704 Z" fill="#000"/>
    <path d="M168 650 L206 652 M232 652 L264 650" stroke="#ff2b3f" strokeWidth="2" opacity="0.8"/>
    <path d="M170 640 L150 690" stroke="#ff2b3f" strokeWidth="1.5" opacity="0.6"/>
    <path d="M262 640 L284 690" stroke="#ff2b3f" strokeWidth="1.5" opacity="0.6"/>

    {/* front of the cloak, open over the legs */}
    <path d="M150 162 C152 280 150 360 140 470 L176 452 L186 430 L190 300 Z" fill="url(#dh-cl)"/>
    <path d="M266 162 C270 280 276 360 290 470 L254 452 L246 430 L240 300 Z" fill="url(#dh-cl)"/>
    <path d="M140 470 L150 486 L160 470 L176 452" fill="none" stroke="#3a2840" strokeWidth="1.5"/>
    {/* torso and belt */}
    <path d="M168 160 L258 160 L246 310 L184 310 Z" fill="#120d16"/>
    <path d="M182 296 L248 296 L247 312 L183 312 Z" fill="#050307"/>
    <rect x="208" y="296" width="14" height="16" fill="none" stroke="#7a6a80" strokeWidth="2"/>
    <path d="M215 182 L215 296" stroke="#2c1e33" strokeWidth="2"/>

    {/* hanging right arm under the cloak */}
    <path d="M262 166 Q280 260 270 360 L256 366 Q258 270 244 190 Z" fill="#0d0910"/>
    <path d="M258 364 q6 10 -2 18 q-8 -6 -6 -16 z" fill="url(#dh-sk)" opacity="0.85"/>

    {/* outstretched left arm, reaching toward the viewer */}
    <g className="hero-arm">
      {/* tattered sleeve hanging under the arm */}
      <path d="M152 164 L96 196 L58 214 L66 238 L60 262 L80 252 L84 286 L102 262 L112 296 L124 258 L140 280 L148 240 L170 220 Z" fill="url(#dh-cl)"/>
      <path d="M58 214 L66 238 L60 262 L80 252 L84 286 L102 262 L112 296 L124 258 L140 280" fill="none" stroke="#ff2b3f" strokeWidth="1.5" opacity="0.7"/>
      <path d="M152 164 L96 196 L58 214" fill="none" stroke="#ff2b3f" strokeWidth="2" opacity="0.9"/>
      {/* open hand */}
      <g className="hero-hand" transform="translate(46 214) scale(1.45) translate(-46 -214)">
        <path d="M58 206 Q40 200 32 214 Q30 230 46 236 Q58 236 64 226 Z" fill="url(#dh-sk)"/>
        <path d="M36 210 L14 186" stroke="#e6cbc3" strokeWidth="8.5" strokeLinecap="round"/>
        <path d="M42 206 L28 174" stroke="#e6cbc3" strokeWidth="8.5" strokeLinecap="round"/>
        <path d="M50 204 L44 172" stroke="#e6cbc3" strokeWidth="8.5" strokeLinecap="round"/>
        <path d="M56 206 L58 178" stroke="#e6cbc3" strokeWidth="8.5" strokeLinecap="round"/>
        <path d="M44 234 L32 242" stroke="#e6cbc3" strokeWidth="8.5" strokeLinecap="round"/>
      </g>
    </g>

    {/* high collar */}
    <path d="M156 170 L166 112 Q206 100 246 110 L262 170 Q208 156 156 170 Z" fill="url(#dh-cl)"/>
    <path d="M166 112 Q206 100 246 110" fill="none" stroke="#ff2b3f" strokeWidth="2.2"/>
    <path d="M156 170 L166 112" fill="none" stroke="#ff2b3f" strokeWidth="2" opacity="0.8"/>
    <path d="M206 106 L208 180" stroke="#2c1e33" strokeWidth="2"/>

    {/* head */}
    <g className="hero-head">
      <path d="M178 112 Q174 68 206 58 Q236 60 238 100 L234 114 Z" fill="#d9bcb3"/>
      <path d="M178 112 Q178 84 192 70 L198 112 Z" fill="#a8857c"/>
      <ellipse className="hero-glow" cx="222" cy="96" rx="20" ry="12" fill="url(#dh-eg)"/>
      <path d="M212 96 Q222 89 232 94 Q222 100 212 96 Z" fill="#fff"/>
      <circle cx="222.5" cy="95.2" r="3" fill="#ff1f35"/>
      <path d="M210 93 Q222 85 234 91" fill="none" stroke="#08060b" strokeWidth="2.6" strokeLinecap="round"/>
      <path d="M212 84 L234 80" stroke="#08060b" strokeWidth="3" strokeLinecap="round"/>
      <path className="hero-hair" d="M174 112 L162 98 L170 92 L150 84 L168 74 L150 58 L174 58 L166 36 L190 50 L194 26 L210 46 L226 26 L228 50 L250 40 L242 60 L260 64 L244 74 L252 92 L240 86 L236 100 L232 80 L226 84 L218 74 L210 86 L206 108 L200 84 L194 110 L188 90 Z" fill="#08060b"/>
      <path d="M150 58 L174 58 M194 26 L210 46 M228 50 L250 40 M244 74 L252 92" stroke="#ff2b3f" strokeWidth="1.3" opacity="0.75"/>
    </g>
  </g>
    </svg>
  );
}
