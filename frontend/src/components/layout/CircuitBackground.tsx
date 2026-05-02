/**
 * Dynamic F1 live-wallpaper background.
 *
 * Canvas-based particle system (sparks, speed lines, pulsing red glow)
 * layered behind an F1 car silhouette SVG — matches the style of Ferrari
 * F1 live wallpapers with dramatic floor-spark and motion effects.
 */
import { useEffect, useRef } from "react";

// ── Types ──────────────────────────────────────────────────────────────────────
interface Spark { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; }
interface Line  { x: number; y: number; len: number; spd: number; op: number; w: number; }

// ── F1 Car SVG ─────────────────────────────────────────────────────────────────
function F1CarSVG() {
  /** Five-spoke wheel helper */
  function spokes(cx: number, cy: number, r: number, stroke: string, w: number) {
    return [0, 72, 144, 216, 288].map(deg => {
      const a = (deg * Math.PI) / 180;
      return (
        <line
          key={deg}
          x1={cx} y1={cy}
          x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)}
          stroke={stroke} strokeWidth={w} strokeLinecap="round"
        />
      );
    });
  }

  return (
    /* viewBox: 920 × 270. Car faces right. Ground ≈ y 250.
       Rear tyre cx=205,cy=232  |  Front tyre cx=700,cy=232          */
    <svg viewBox="0 0 920 270" fill="none" xmlns="http://www.w3.org/2000/svg">

      {/* ══ REAR WING ══════════════════════════════════════════════ */}
      <rect x="76"  y="96"  width="12" height="46" rx="2" fill="#E10600"/>
      <rect x="163" y="96"  width="12" height="46" rx="2" fill="#E10600"/>
      <rect x="78"  y="96"  width="97" height="10" rx="1" fill="#CC0000"/>
      <rect x="78"  y="108" width="97" height="12" rx="1" fill="#E10600"/>
      <rect x="100" y="123" width="51" height="8"  rx="1" fill="#CC0000"/>
      <rect x="108" y="131" width="10" height="44" fill="#B30000"/>
      <rect x="135" y="131" width="10" height="44" fill="#B30000"/>

      {/* ══ MAIN BODY ═══════════════════════════════════════════════ */}
      <path
        fill="#E10600"
        d="
          M 148 228
          C 158 208 170 191 200 182
          C 225 175 255 170 285 165
          C 322 158 362 148 405 138
          C 436 130 460 124 482 122
          C 502 121 524 125 550 133
          C 580 142 614 157 646 170
          C 672 181 696 192 718 202
          C 738 210 760 215 778 216
          C 810 214 840 202 858 183
          C 867 172 864 157 852 148
          C 841 141 825 140 806 145
          C 786 151 762 161 734 172
          C 706 182 674 194 645 206
          C 618 216 584 222 552 226
          L 148 226 Z
        "
      />

      {/* Engine cover ridge */}
      <path
        fill="#B30000"
        d="
          M 345 148 C 388 139 428 131 462 128
          C 480 126 498 126 516 130
          C 540 135 568 145 595 156
          L 595 154 C 568 143 540 133 516 129
          C 498 125 480 125 462 127
          C 428 130 388 138 345 147 Z
        "
      />

      {/* ══ SIDEPOD ═════════════════════════════════════════════════ */}
      <path fill="#CC0000" opacity="0.8"
        d="M 238 172 C 265 160 306 152 355 146 L 355 228 L 238 228 Z"/>
      <path fill="#0a0a0a"
        d="M 234 174 C 226 174 220 181 220 190 C 220 200 226 208 234 211 L 242 211 L 242 174 Z"/>

      {/* ══ COCKPIT ══════════════════════════════════════════════════ */}
      <path fill="#0a0a0a"
        d="M 420 128 C 429 114 446 107 468 107 C 490 107 506 114 514 128 L 514 228 L 420 228 Z"/>

      {/* ══ HALO ════════════════════════════════════════════════════ */}
      <path
        fill="#888"
        d="
          M 424 130
          C 426 104 441 90 468 89
          C 495 89 510 103 512 128
          L 505 128
          C 503 106 490 95 468 95
          C 446 95 433 106 431 128 Z
        "
      />
      <rect x="464" y="89" width="8" height="41" rx="2" fill="#666"/>

      {/* ══ NOSE CONE ══════════════════════════════════════════════ */}
      <path
        fill="#CC0000"
        d="
          M 780 216
          C 804 212 836 200 856 182
          C 866 170 864 154 852 146
          C 842 139 824 138 806 143
          C 786 149 762 159 736 170
          C 716 178 700 186 690 194
          L 782 215 Z
        "
      />

      {/* ══ FRONT WING ════════════════════════════════════════════ */}
      <rect x="838" y="178" width="8"  height="40" rx="1" fill="#B30000"/>
      <rect x="886" y="180" width="8"  height="28" rx="1" fill="#B30000"/>
      <path fill="#E10600" d="M 838 208 L 892 196 L 894 207 L 838 220 Z"/>
      <path fill="#CC0000" d="M 840 198 L 888 186 L 890 196 L 840 207 Z"/>
      <path fill="#B30000" d="M 844 188 L 884 178 L 886 187 L 844 197 Z"/>

      {/* ══ REAR TYRE ════════════════════════════════════════════ */}
      <circle cx="205" cy="232" r="52" fill="#111"/>
      <circle cx="205" cy="232" r="47" fill="none" stroke="#1e1e1e" strokeWidth="3"/>
      <circle cx="205" cy="232" r="33" fill="#1a1a1a"/>
      {spokes(205, 232, 33, "#2e2e2e", 4.5)}
      <circle cx="205" cy="232" r="11" fill="#444"/>

      {/* ══ FRONT TYRE ═══════════════════════════════════════════ */}
      <circle cx="700" cy="232" r="44" fill="#111"/>
      <circle cx="700" cy="232" r="40" fill="none" stroke="#1e1e1e" strokeWidth="2.5"/>
      <circle cx="700" cy="232" r="27" fill="#1a1a1a"/>
      {spokes(700, 232, 27, "#2e2e2e", 3.5)}
      <circle cx="700" cy="232" r="9"  fill="#444"/>

      {/* ══ WHEEL ARCHES ════════════════════════════════════════ */}
      <path d="M 148 236 C 153 210 168 194 205 194 C 242 194 258 210 262 236"
        fill="none" stroke="#E10600" strokeWidth="6" strokeLinecap="round"/>
      <path d="M 654 238 C 659 216 674 204 700 204 C 726 204 742 216 746 238"
        fill="none" stroke="#E10600" strokeWidth="6" strokeLinecap="round"/>

      {/* ══ DIFFUSER ════════════════════════════════════════════ */}
      <path fill="#CC0000" opacity="0.6"
        d="M 148 228 C 148 238 151 246 158 252 L 180 252 C 172 246 170 238 170 230 Z"/>

      {/* ══ GROUND SHADOW ════════════════════════════════════════ */}
      <ellipse cx="468" cy="263" rx="400" ry="7" fill="#E10600" opacity="0.3"/>
    </svg>
  );
}

// ── Canvas particle system ─────────────────────────────────────────────────────
function useParticleCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    let raf: number;
    let frame = 0;

    // Resize canvas to viewport
    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Speed-line pool ────────────────────────────────────────────────────────
    const lines: Line[] = Array.from({ length: 32 }, () => ({
      x:   Math.random() * window.innerWidth,
      y:   Math.random() * window.innerHeight,
      len: 60  + Math.random() * 160,
      spd: 5   + Math.random() * 18,
      op:  0.02 + Math.random() * 0.065,
      w:   0.4 + Math.random() * 1.5,
    }));

    // ── Spark pool ─────────────────────────────────────────────────────────────
    const sparks: Spark[] = [];

    /**
     * Car floor y in viewport pixels.
     * viewBox y=232 / 270 of car height, car vertically centred.
     */
    function floorY() {
      const carH = canvas.width * (270 / 920);
      return (canvas.height - carH) / 2 + carH * (232 / 270);
    }

    function spawnSpark() {
      const fy  = floorY();
      // Sparks scatter between the two tyres (x 205-700 in viewBox)
      const xMin = canvas.width * (205 / 920);
      const xMax = canvas.width * (700 / 920);
      sparks.push({
        x:       xMin + Math.random() * (xMax - xMin),
        y:       fy,
        // Bias leftward (backward) — sparks trail behind a rightward-moving car
        vx:      (Math.random() - 0.65) * 6,
        vy:      -(0.8 + Math.random() * 6),
        life:    0,
        maxLife: 18 + Math.random() * 30,
        size:    1.5 + Math.random() * 2.8,
      });
    }

    // ── Animation loop ─────────────────────────────────────────────────────────
    function tick() {
      raf = requestAnimationFrame(tick);
      frame++;
      const W = canvas.width;
      const H = canvas.height;

      // Fade previous frame → accumulates to a deep red-black background
      ctx.fillStyle = "rgba(6,1,1,0.85)";
      ctx.fillRect(0, 0, W, H);

      // ── Pulsing red under-car glow ───────────────────────────────────────────
      const pulse = (Math.sin(frame * 0.025) + 1) / 2;   // 0 → 1 slow oscillation
      const gy = floorY();
      const gx = W * 0.38;                                // centred near mid-car
      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.45);
      gr.addColorStop(0,   `rgba(225,6,0,${0.12 + pulse * 0.08})`);
      gr.addColorStop(0.4, `rgba(140,0,0,${0.06 + pulse * 0.04})`);
      gr.addColorStop(1,   "rgba(0,0,0,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);

      // Secondary narrower glow for more intensity
      const gr2 = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.18);
      gr2.addColorStop(0,   `rgba(255,60,0,${0.08 + pulse * 0.06})`);
      gr2.addColorStop(1,   "rgba(0,0,0,0)");
      ctx.fillStyle = gr2;
      ctx.fillRect(0, 0, W, H);

      // ── Speed lines (streak left — car moving right) ──────────────────────
      lines.forEach(l => {
        l.x -= l.spd;
        if (l.x + l.len < 0) {
          l.x   = W + l.len;
          l.y   = Math.random() * H * 0.92;
          l.op  = 0.02 + Math.random() * 0.065;
          l.len = 60 + Math.random() * 160;
        }
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x + l.len, l.y);
        ctx.strokeStyle = `rgba(255,255,255,${l.op})`;
        ctx.lineWidth   = l.w;
        ctx.stroke();
      });

      // ── Sparks ───────────────────────────────────────────────────────────────
      if (frame % 2 === 0 && sparks.length < 80) spawnSpark();

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x  += s.vx;
        s.y  += s.vy;
        s.vy += 0.24;   // gravity
        s.vx *= 0.97;   // air drag
        s.life++;
        if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }

        const t     = s.life / s.maxLife;          // 0 → 1
        const alpha = Math.pow(1 - t, 0.8);        // gentle fade
        const r     = Math.max(0.3, s.size * (1 - t * 0.55));

        // Colour transition: white-yellow → orange → dark orange
        const g = Math.round(220 - 150 * t);
        const b = Math.round(80  -  80 * t);

        // Trailing streak
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 5, s.y - s.vy * 5);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = `rgba(255,${Math.max(0, g - 40)},0,${alpha * 0.55})`;
        ctx.lineWidth   = r * 0.7;
        ctx.lineCap     = "round";
        ctx.stroke();

        // Bright core dot
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,${Math.max(0, g)},${Math.max(0, b)},${alpha})`;
        ctx.fill();

        // Small halo
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,100,0,${alpha * 0.12})`;
        ctx.fill();
      }
    }

    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return ref;
}

// ── Main export ────────────────────────────────────────────────────────────────
export default function CircuitBackground() {
  const canvasRef = useParticleCanvas();

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0" aria-hidden>

      {/* Animated particle canvas — fills viewport, renders sparks/lines/glow */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* F1 car silhouette — vertically centred so wing/cockpit peek above cards */}
      <div
        className="absolute top-1/2 left-0 right-0 -translate-y-1/2"
        style={{
          opacity: 0.60,
          filter:
            "drop-shadow(0 0 24px rgba(225,6,0,1))" +
            " drop-shadow(0 0 60px rgba(225,6,0,0.5))",
        }}
      >
        <F1CarSVG />
      </div>
    </div>
  );
}
