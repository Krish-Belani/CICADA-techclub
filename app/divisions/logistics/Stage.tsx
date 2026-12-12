// Isometric venue illustration. Distances are drawing units in the stage plan.
const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const point = (x: number, y: number, z: number) => [
  340 + 0.91 * (x - y),
  161 + 0.45 * (x + y) - z,
];
const at = (x: number, y: number, z = 0) =>
  "translate(" + point(x, y, z).join(" ") + ")";
const shift = (x: number, y: number, z = 0) =>
  "translate(" + [0.91 * (x - y), 0.45 * (x + y) - z].join(" ") + ")";
const floor = "matrix(.91 .45 -.91 .45 0 0)";
const front = "matrix(.91 .45 0 1 0 0)";
const side = "matrix(.91 -.45 0 1 0 0)";
function Block({
  x = 0,
  y = 0,
  z = 0,
  w,
  d,
  h,
  top = "#245576",
  edge = "#123b57",
  wall = "#082339",
}: {
  x?: number;
  y?: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  top?: string;
  edge?: string;
  wall?: string;
}) {
  return (
    <g transform={at(x, y, z + h)}>
      <rect width={w} height={d} transform={floor} fill={top} />
      <g transform={shift(0, d)}>
        <rect width={w} height={h} transform={front} fill={edge} />
      </g>
      <g transform={shift(w, d)}>
        <rect width={d} height={h} transform={side} fill={wall} />
      </g>
    </g>
  );
}
export function Stage() {
  return (
    <svg
      className="venueArt"
      viewBox="0 -64 730 592"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="deck" x2="1" y2="1">
          <stop stopColor="#326788" />
          <stop offset="1" stopColor="#092843" />
        </linearGradient>
        <linearGradient id="led" x2="0" y2="1">
          <stop stopColor="#ef4918" />
          <stop offset="1" stopColor="#ff9964" />
        </linearGradient>
        <linearGradient id="beam" x2="0" y2="1">
          <stop stopColor="#bbf5ff" stopOpacity=".52" />
          <stop offset="1" stopColor="#46bfff" stopOpacity="0" />
        </linearGradient>
        <pattern
          id="floorGrid"
          width="25"
          height="25"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M25 0H0V25"
            stroke="#7bb7de"
            opacity=".26"
            strokeWidth=".8"
          />
        </pattern>
        <pattern id="rig" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="m0 0 18 18M18 0 0 18" stroke="#639bc1" strokeWidth="1.5" />
        </pattern>
        <filter id="glint" x="-3" y="-3" width="7" height="7">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <g id="seat">
          <path
            d="M-10 0 0 5 10 0 0-6z"
            fill="#02121e"
            opacity=".75"
            transform="translate(0 3)"
          />
          <path
            d="M-8-8V0M0-5V4M8-8V0M0-11V-4"
            stroke="#6594af"
            strokeWidth="2"
          />
          <path d="M-10-10 0-15 10-10V-7L0-2-10-7Z" fill="#5983a3" />
          <path d="M-10-10 0-15 10-10 0-5Z" fill="#cef3ff" />
          <path
            d="M-8-8V-17Q-8-20-5-19L6-13Q9-12 9-9V-2L7 0-8-7Z"
            fill="#effbff"
            transform="translate(-1 2)"
          />
          <path d="M-9-5V-14Q-9-16-6-15L5-9Q7-8 7-6V1Z" fill="#8bb8d1" />
        </g>
        <g id="speaker">
          <Block
            w={26}
            d={22}
            h={53}
            top="#44718c"
            edge="#040f1e"
            wall="#102f49"
          />
          <g transform={at(0, 22, 53)}>
            <g transform={front}>
              <rect x="2" y="3" width="22" height="47" stroke="#386280" />
              {[13, 36].map((y) => (
                <g key={y}>
                  <circle
                    cx={13}
                    cy={y}
                    r="8"
                    fill="#0b2943"
                    stroke="#45799a"
                  />
                  <circle cx={13} cy={y} r="3.5" fill="#021322" />
                </g>
              ))}
            </g>
          </g>
        </g>
        <g id="tower">
          <Block w={22} d={22} h={5} />
          <g transform={at(2, 20, 184)}>
            <rect
              width={18}
              height={180}
              transform={front}
              fill="url(#rig)"
              stroke="#77abd0"
              strokeWidth="2"
            />
          </g>
          <g transform={at(20, 20, 184)}>
            <rect
              width={18}
              height={180}
              transform={side}
              fill="url(#rig)"
              stroke="#5890b2"
              strokeWidth="2"
            />
          </g>
        </g>
      </defs>
      <g transform={at(0, 0)}>
        <g transform={floor}>
          <rect
            x="-100"
            y="-103"
            width="595"
            height="530"
            fill="url(#floorGrid)"
            opacity=".6"
          />
          <rect
            x="-24"
            y="-24"
            width="439"
            height="352"
            stroke="#71b5d6"
            strokeDasharray="5 6"
          />
          <path
            d="M-50 0V302m-8-302h16m-16 302h16M0 354H390m-390-8v16m390-16v16"
            stroke="#6089a1"
          />
        </g>
      </g>
      <Block
        w={390}
        d={303}
        h={24}
        z={-24}
        top="url(#deck)"
        edge="#163e59"
        wall="#0a2b47"
      />
      <Block
        w={390}
        d={303}
        z={-10}
        h={3}
        top="transparent"
        edge="#ff7945"
        wall="#e64c22"
      />
      <g transform={at(0, 0)}>
        <rect
          width="390"
          height="303"
          transform={floor}
          fill="url(#floorGrid)"
        />
      </g>
      <Block x={19} y={13} w={352} d={92} h={26} top="#417498" edge="#0b2946" />
      <Block
        x={19}
        y={13}
        z={24}
        w={352}
        d={92}
        h={2}
        top="url(#deck)"
        edge="#a4dcff"
      />
      <Block
        x={66}
        y={31}
        z={26}
        w={258}
        d={7}
        h={136}
        top="#90c1d5"
        edge="#051928"
      />
      <g transform={at(66, 38, 162)}>
        <g transform={front}>
          <rect x="5" y="5" width="248" height="126" fill="url(#led)" />
          {seq(12).map((i) => (
            <path
              key={i}
              d={`M5 ${32 + i * 8} Q55 ${100 + i * 4} 129 ${48 + i * 6} T253 ${76 + i * 4}`}
              stroke="#ffd39b"
              opacity=".58"
            />
          ))}
          <circle cx="129" cy="67" r="51" fill="#ff8047" stroke="#ffd4a4" />
          <g transform="translate(90 35) scale(1.22)" fill="#091f34">
            <path d="M32 5l5 4-1 10-4 6-4-6-1-10zM23 5l-1-4 7 4-3 3zm18 0 1-4-7 4 3 3zM32 29l5-7-1 16-4 11-4-11-1-16z" />
            {[1, -1].map((i) => (
              <path
                key={i}
                transform={i === 1 ? "" : "translate(64 0) scale(-1 1)"}
                d="M25 15L1 5l6 11 18 6zM24 25 4 18l10 10 9 2zM24 32l-8-1 10 11z"
              />
            ))}
          </g>
        </g>
      </g>
      {[30, 338].map((x) => (
        <use key={x} href="#tower" transform={shift(x, 48, 26)} />
      ))}
      <g transform={at(30, 68, 220)}>
        <rect
          width="330"
          height="18"
          transform={front}
          fill="url(#rig)"
          stroke="#9bc3db"
          strokeWidth="2"
        />
        <rect
          width="330"
          height="18"
          transform={floor}
          y={-18}
          fill="url(#rig)"
          stroke="#6ba0c3"
        />
      </g>
      {[51, 95, 137, 251, 295, 339].map((x, i) => (
        <g key={x} transform={at(x, 68, 198)}>
          <path
            d="M-4 5 4 7 21 175-114 175Z"
            fill="url(#beam)"
            opacity=".72"
            transform={i < 3 ? "" : "scale(-1 1)"}
          />
          <rect
            x="-9"
            y="-3"
            width="18"
            height="13"
            rx="4"
            fill="#102940"
            stroke="#5798bf"
          />
          <circle r="11" cy="9" fill="#c3f8ff" filter="url(#glint)" />
          <ellipse rx="7" ry="3.6" cy="10" fill="white" />
        </g>
      ))}
      {[34, 330].map((x) => (
        <use key={x} href="#speaker" transform={shift(x, 80, 26)} />
      ))}
      <Block
        x={105}
        y={70}
        z={26}
        w={23}
        d={16}
        h={34}
        top="#ffad79"
        edge="#ff743e"
        wall="#b74524"
      />
      <path d="m375 184v-11l6-3" stroke="white" strokeWidth="2" />
      {seq(4).map((i) => (
        <Block
          key={i}
          x={158}
          y={105 + i * 7}
          w={74}
          d={7}
          h={21 - i * 5}
          top="#79a9c5"
        />
      ))}
      <g transform={at(180, 143)}>
        <rect width="30" height="160" transform={floor} fill="#e85e31" />
        <path transform={floor} d="M3 0V160 M27 0V160" stroke="#ffb577" />
      </g>
      {seq(5).map((y) =>
        seq(10).map((x) => (
          <use
            key={x}
            href="#seat"
            transform={at(60 + x * 23 + (x >= 5 ? 63 : 0), 157 + y * 26, 0)}
          />
        )),
      )}
      {[207, 250].map((y) => (
        <g key={y} transform={shift(350, y)}>
          <Block w={18} d={20} h={38} edge="#ff733e" top="#ffb579" />
          <Block z={38} x={1} y={4} w={16} d={12} h={3} top="#c3deeb" />
        </g>
      ))}
      <g stroke="#79b7d6" opacity=".8">
        <path d="M222 183H143l-31-31H60M592 289l55-55h60M205 385H90l-32 32" />
      </g>
      {[
        [222, 183],
        [592, 289],
        [205, 385],
      ].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="9" stroke="#ff9263" />
          <circle cx={cx} cy={cy} r="4" fill="#ff733e" />
        </g>
      ))}
      <g
        fontFamily="var(--mono)"
        fill="#accfe3"
        fontSize="12"
        letterSpacing="2"
      >
        <text x="58" y="142">
          STAGE
        </text>
        <text x="646" y="224">
          AUDIO
        </text>
        <text x="22" y="436">
          SEATING
        </text>
      </g>
    </svg>
  );
}
