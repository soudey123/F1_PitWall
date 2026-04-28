/**
 * Animated Monaco circuit outline background.
 * SVG path hand-traced from the Circuit de Monaco layout.
 * Renders at very low opacity as a decorative background layer.
 */

// Monaco-inspired circuit path
const CIRCUIT_D = `
  M 300 50
  C 360 50, 420 80, 450 130
  C 475 170, 480 210, 465 248
  C 450 285, 420 308, 385 315
  C 355 320, 330 312, 312 298
  C 295 285, 288 268, 290 250
  C 292 232, 302 218, 318 212
  C 334 206, 352 210, 362 224
  C 372 238, 370 256, 358 266
  C 346 276, 330 278, 318 270
  C 306 262, 300 248, 304 234
  C 308 222, 318 214, 330 212
  L 310 195
  C 280 185, 248 183, 220 192
  C 192 202, 170 222, 162 248
  C 155 270, 160 294, 175 312
  C 190 330, 212 340, 238 342
  C 262 344, 284 336, 300 320
  L 285 340
  C 265 360, 238 372, 208 372
  C 165 372, 128 348, 110 312
  C 92 276, 96 232, 118 200
  C 140 168, 174 150, 212 146
  C 245 143, 272 155, 290 175
  L 300 50
`;

export default function CircuitBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden>
      <svg
        viewBox="0 0 600 420"
        className="w-full h-full object-cover opacity-[0.045]"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Outer glow track */}
        <path
          d={CIRCUIT_D}
          fill="none"
          stroke="#ffffff"
          strokeWidth="18"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner track surface */}
        <path
          d={CIRCUIT_D}
          fill="none"
          stroke="#E10600"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1200"
          strokeDashoffset="1200"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="1200"
            to="0"
            dur="8s"
            repeatCount="indefinite"
            calcMode="linear"
          />
        </path>

        {/* Moving car dot */}
        <circle r="7" fill="#E10600" opacity="0.8">
          <animateMotion
            dur="8s"
            repeatCount="indefinite"
            calcMode="linear"
          >
            <mpath href="#circuit-path" />
          </animateMotion>
        </circle>

        {/* Named path for animateMotion */}
        <path id="circuit-path" d={CIRCUIT_D} fill="none" />

        {/* Corner markers */}
        {[
          { cx: 450, cy: 130, label: "Ste Devote" },
          { cx: 312, cy: 212, label: "Casino" },
          { cx: 330, cy: 212, label: "Hairpin" },
          { cx: 110, cy: 312, label: "Tabac" },
        ].map(({ cx, cy, label }) => (
          <g key={label}>
            <circle cx={cx} cy={cy} r="4" fill="#E10600" opacity="0.6" />
          </g>
        ))}

        {/* START/FINISH line */}
        <rect x="290" y="45" width="20" height="8" fill="#ffffff" opacity="0.5" rx="1" />

        {/* Circuit name */}
        <text
          x="300"
          y="400"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="13"
          fontFamily="monospace"
          letterSpacing="4"
          opacity="0.3"
        >
          CIRCUIT DE MONACO
        </text>
      </svg>
    </div>
  );
}
