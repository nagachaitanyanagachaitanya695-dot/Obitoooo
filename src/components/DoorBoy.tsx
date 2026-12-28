/**
 * An original anime-style boy for the "tap to enter" door: messy dark hair with one
 * crimson streak, red eyes like the KNC mark, a black hoodie and headphones around
 * his neck (the site is best with sound). He bobs, blinks and pokes his finger
 * toward the words. Pure SVG + CSS, so it costs a few kilobytes and no script.
 */
export default function DoorBoy({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 280" className={`door-boy ${className}`} aria-hidden>
      <defs>
        <linearGradient id="db-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde4d3" />
          <stop offset="100%" stopColor="#f3c9b1" />
        </linearGradient>
        <linearGradient id="db-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2b2838" />
          <stop offset="100%" stopColor="#0d0c12" />
        </linearGradient>
        <linearGradient id="db-hood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1b24" />
          <stop offset="100%" stopColor="#0b0a0f" />
        </linearGradient>
        <radialGradient id="db-iris" cx="50%" cy="38%" r="65%">
          <stop offset="0%" stopColor="#ff8a8f" />
          <stop offset="45%" stopColor="#ff2b3f" />
          <stop offset="100%" stopColor="#7a0a16" />
        </radialGradient>
      </defs>

      <g className="db-body">
        {/* shadow on the floor */}
        <ellipse cx="100" cy="274" rx="46" ry="5" fill="#ff2b3f" opacity="0.18" />

        {/* legs and shoes */}
        <path d="M80 226 L78 262 L96 262 L99 226 Z" fill="#17161d" />
        <path d="M103 226 L106 262 L124 262 L121 226 Z" fill="#17161d" />
        <path d="M70 262 q0 -7 10 -7 h17 q4 0 4 5 v6 h-31 z" fill="#f6f1ec" />
        <path d="M104 266 v-6 q0 -5 4 -5 h17 q10 0 10 7 v4 z" fill="#f6f1ec" />
        <path d="M70 266 h31 v3 h-31 z M104 266 h31 v3 h-31 z" fill="#e0152b" />

        {/* left arm, relaxed */}
        <path d="M76 160 C 62 176, 60 196, 64 214" fill="none" stroke="url(#db-hood)" strokeWidth="17" strokeLinecap="round" />
        <circle cx="65" cy="217" r="7.5" fill="url(#db-skin)" />

        {/* hoodie */}
        <path
          d="M74 150 Q100 142 126 150 L134 214 Q136 230 120 230 L80 230 Q64 230 66 214 Z"
          fill="url(#db-hood)"
          stroke="#2c2a36"
          strokeWidth="1.5"
        />
        <path d="M84 204 h32 v14 q0 4 -4 4 h-24 q-4 0 -4 -4 z" fill="#0a090d" stroke="#2c2a36" strokeWidth="1.2" />
        <path d="M100 152 v52" stroke="#2c2a36" strokeWidth="1.2" />
        <path d="M93 156 q-2 14 -1 22 M107 156 q2 14 1 22" fill="none" stroke="#e0152b" strokeWidth="2" strokeLinecap="round" />
        <circle cx="92" cy="179" r="2.2" fill="#e0152b" />
        <circle cx="108" cy="179" r="2.2" fill="#e0152b" />

        {/* neck and headphones */}
        <path d="M92 132 h16 v20 q-8 5 -16 0 z" fill="#efc3aa" />
        <path d="M78 150 Q100 170 122 150" fill="none" stroke="#0a090d" strokeWidth="6" strokeLinecap="round" />
        <rect x="70" y="140" width="14" height="19" rx="6" fill="#0a090d" stroke="#ff2b3f" strokeWidth="2" />
        <rect x="116" y="140" width="14" height="19" rx="6" fill="#0a090d" stroke="#ff2b3f" strokeWidth="2" />

        {/* head */}
        <g className="db-head">
          <ellipse cx="62" cy="100" rx="6" ry="9" fill="#f3c9b1" />
          <ellipse cx="138" cy="100" rx="6" ry="9" fill="#f3c9b1" />
          <path d="M62 88 C 62 52, 138 52, 138 88 C 138 112, 122 132, 100 140 C 78 132, 62 112, 62 88 Z" fill="url(#db-skin)" />

          {/* blush */}
          <ellipse cx="76" cy="116" rx="7" ry="3.5" fill="#ff6b7a" opacity="0.35" />
          <ellipse cx="124" cy="116" rx="7" ry="3.5" fill="#ff6b7a" opacity="0.35" />

          {/* brows, confident */}
          <path d="M72 84 q9 -5 18 -1" fill="none" stroke="#1a1822" strokeWidth="3" strokeLinecap="round" />
          <path d="M110 83 q9 -4 18 1" fill="none" stroke="#1a1822" strokeWidth="3" strokeLinecap="round" />

          {/* eyes */}
          <g className="db-eyes">
            <g>
              <ellipse cx="82" cy="101" rx="9" ry="11.5" fill="#fff" />
              <ellipse cx="84" cy="102" rx="7" ry="9.5" fill="url(#db-iris)" />
              <ellipse cx="84.5" cy="103" rx="3" ry="4.5" fill="#1a0306" />
              <circle cx="81" cy="98" r="2.6" fill="#fff" />
              <circle cx="87" cy="107" r="1.2" fill="#fff" opacity="0.8" />
              <path d="M71 94 q11 -9 22 -2" fill="none" stroke="#120f18" strokeWidth="3.4" strokeLinecap="round" />
            </g>
            <g>
              <ellipse cx="118" cy="101" rx="9" ry="11.5" fill="#fff" />
              <ellipse cx="120" cy="102" rx="7" ry="9.5" fill="url(#db-iris)" />
              <ellipse cx="120.5" cy="103" rx="3" ry="4.5" fill="#1a0306" />
              <circle cx="117" cy="98" r="2.6" fill="#fff" />
              <circle cx="123" cy="107" r="1.2" fill="#fff" opacity="0.8" />
              <path d="M107 92 q11 -7 22 2" fill="none" stroke="#120f18" strokeWidth="3.4" strokeLinecap="round" />
            </g>
          </g>

          {/* grin */}
          <path d="M92 121 q8 9 17 0 q-8 3 -17 0 z" fill="#5a0d16" />
          <path d="M95 122.5 q5.5 2 11 0" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M98 126 q3 1.5 5.5 0" fill="none" stroke="#ff6b7a" strokeWidth="1.6" strokeLinecap="round" />

          {/* hair */}
          <g className="db-hair">
            <path
              d="M56 96
                 C 48 76, 52 56, 66 44
                 L 60 30 L 78 38
                 L 82 18 L 96 32
                 L 108 14 L 114 32
                 L 132 22 L 130 40
                 L 150 40 L 140 54
                 C 152 66, 152 84, 144 98
                 L 138 84
                 L 132 92 L 128 74
                 L 118 86 L 114 70
                 L 104 84 L 98 68
                 L 88 84 L 84 70
                 L 74 88 L 72 74
                 L 64 92 Z"
              fill="url(#db-hair)"
            />
            {/* the crimson streak */}
            <path d="M98 68 L 104 84 L 112 60 L 116 36 L 106 50 Z" fill="#e0152b" />
            <path d="M76 46 q16 -10 34 -6" fill="none" stroke="#4a4560" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>

        {/* right arm, pointing at the words */}
        <g className="db-arm">
          <path d="M126 160 C 142 156, 156 146, 168 126" fill="none" stroke="url(#db-hood)" strokeWidth="17" strokeLinecap="round" />
          <path d="M162 134 L 172 120" stroke="#e0152b" strokeWidth="17" strokeLinecap="butt" opacity="0.9" />
          <circle cx="175" cy="116" r="8.5" fill="url(#db-skin)" />
          <path d="M178 111 L 192 94" stroke="url(#db-skin)" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M170 112 q2 -5 7 -6" fill="none" stroke="#e2ad93" strokeWidth="1.6" strokeLinecap="round" />
          {/* little burst at the fingertip */}
          <g className="db-spark" stroke="#ff4a5a" strokeWidth="3" strokeLinecap="round">
            <path d="M200 84 l7 -7" />
            <path d="M204 94 l9 0" />
            <path d="M192 79 l0 -9" />
          </g>
        </g>
      </g>
    </svg>
  );
}
