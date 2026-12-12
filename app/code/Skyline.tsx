export function Skyline() {
  return (
    <svg
      className="cSky"
      viewBox="0 0 480 220"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sunC" x2="0" y2="1">
          <stop stopColor="#ffbb7b" />
          <stop offset="1" stopColor="#ff5d22" />
        </linearGradient>
        <radialGradient id="raysC">
          <stop stopColor="#ff733e" stopOpacity=".42" />
          <stop offset="1" stopColor="#ff733e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="334" cy="123" r="162" fill="url(#raysC)" />
      {[84, 104, 131, 161, 198].map((r) => (
        <circle
          key={r}
          cx="334"
          cy="123"
          r={r}
          stroke="#ffa976"
          opacity=".19"
          fill="none"
          strokeDasharray={r % 2 ? "2 4" : "none"}
        />
      ))}
      <circle cx="334" cy="123" r="68" fill="url(#sunC)" />
      {Array.from({ length: 29 }, (_, i) => (
        <path
          key={i}
          d={`M0 ${155 + i * 3} Q105 ${85 + i * 6} 193 ${139 + i * 3} T367 ${143 + i * 2.8} T510 ${109 + i * 4} V250 H0Z`}
          fill="#09233a"
          stroke={i % 4 ? "#4485a5" : "#7dcae9"}
          strokeWidth=".75"
        />
      ))}
      {Array.from({ length: 42 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 79) % 477}
          cy={(i * i * 31) % 134}
          r={i % 4 === 0 ? 1.4 : 0.65}
          fill="#e3f5ff"
          opacity=".65"
        />
      ))}
    </svg>
  );
}
