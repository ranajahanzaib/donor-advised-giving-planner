export function Illustration() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 620 460"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Illustrated rolling green hills at sunrise"
    >
      <defs>
        <pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".65" fill="#254c38" opacity=".15" />
        </pattern>
      </defs>
      <rect width="620" height="460" fill="#e5e6ce" />
      <circle cx="402" cy="111" r="62" fill="#d9a35c" />
      <path
        d="M0 237 Q83 133 177 193 T338 193 Q438 119 620 182 V460 H0Z"
        fill="#b1c3a5"
      />
      <path
        d="M0 266 Q101 184 214 234 T425 209 Q518 162 620 218 V460 H0Z"
        fill="#809e7e"
      />
      <path
        d="M0 284 Q92 213 204 258 T408 264 Q503 208 620 239 V460 H0Z"
        fill="#527b5c"
      />
      <path
        d="M0 319 Q114 242 261 305 Q400 364 620 261 V460 H0Z"
        fill="#a5b799"
      />
      <path d="M0 343 Q130 271 271 337 T620 304 V460 H0Z" fill="#70946f" />
      <path d="M0 379 Q147 308 303 381 T620 342 V460 H0Z" fill="#416b50" />
      <path d="M0 411 Q157 339 320 410 T620 377 V460 H0Z" fill="#254e39" />
      <g fill="none" stroke="#d0d8b6" strokeWidth="1.2" opacity=".52">
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d={`M-30 ${324 + i * 6} Q105 ${244 + i * 6} 263 ${312 + i * 6} T650 ${261 + i * 6}`}
          />
        ))}
      </g>
      <g fill="#335c40" stroke="#335c40" strokeWidth="2">
        {[50, 68, 92, 119, 490, 507, 524].map((x, i) => {
          const y = i < 4 ? 250 - i * 3 : 221 - (i % 3) * 3;
          return (
            <g key={x}>
              <path d={`M${x} ${y + 12}v-35`} />
              <ellipse
                cx={x}
                cy={y - 14}
                rx={7 + (i % 3)}
                ry={17 + (i % 4) * 3}
              />
            </g>
          );
        })}
      </g>
      <g stroke="#c3d0a8" fill="none" strokeWidth="2">
        {[0, 1, 2].map((n) => (
          <g
            key={n}
            transform={`translate(${32 + n * 37} 460) rotate(${-18 + n * 13})`}
          >
            <path d="M0 0 Q16 -64 4 -120" />
            {Array.from({ length: 6 }, (_, i) => (
              <g
                key={i}
                transform={`translate(${9 + Math.sin(i) * 3} ${-i * 16 - 14})`}
              >
                <path
                  d="M0 0 Q-23 -2 -20 -17 Q-3 -15 0 0M0 0 Q20 -4 20 -20 Q4 -15 0 0"
                  fill="#9eb18a"
                />
              </g>
            ))}
          </g>
        ))}
      </g>
      <rect width="620" height="460" fill="url(#grain)" />
    </svg>
  );
}
