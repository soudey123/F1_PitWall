/**
 * Dynamic checkered-flag live-wallpaper background.
 *
 * Renders on a canvas every frame:
 *  1. Solid dark background (clean clear — no fade fighting the checker)
 *  2. Waving checkered flag (fabric-ripple via per-column sine offset)
 *  3. Pulsing red radial glow
 *  4. Horizontal speed lines
 *  5. F1 sparks with explicit trail history
 */
import { useEffect, useRef } from "react";

// ── Types ──────────────────────────────────────────────────────────────────────
interface Spark {
  x: number; y: number; vx: number; vy: number;
  life: number; maxLife: number; size: number;
  trail: Array<{ x: number; y: number }>;
}
interface Line { x: number; y: number; len: number; spd: number; op: number; w: number; }

// ── Canvas hook ────────────────────────────────────────────────────────────────
function useParticleCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    let raf: number;
    let frame = 0;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Speed-line pool ────────────────────────────────────────────────────────
    const lines: Line[] = Array.from({ length: 28 }, () => ({
      x:   Math.random() * window.innerWidth,
      y:   Math.random() * window.innerHeight,
      len: 70  + Math.random() * 160,
      spd: 6   + Math.random() * 18,
      op:  0.03 + Math.random() * 0.08,
      w:   0.5 + Math.random() * 1.5,
    }));

    // ── Spark pool ─────────────────────────────────────────────────────────────
    const sparks: Spark[] = [];

    function spawnSpark() {
      const W = canvas!.width, H = canvas!.height;
      sparks.push({
        x:       W * (0.1 + Math.random() * 0.8),
        y:       H * (0.45 + Math.random() * 0.4),
        vx:      (Math.random() - 0.5) * 5,
        vy:      -(1 + Math.random() * 6),
        life:    0,
        maxLife: 20 + Math.random() * 30,
        size:    1.5 + Math.random() * 2.8,
        trail:   [],
      });
    }

    // ── Waving checkered flag ─────────────────────────────────────────────────
    function drawCheckerFlag(W: number, H: number) {
      const SQ   = 72;                              // square size (px)
      const COLS = Math.ceil(W / SQ) + 2;
      const ROWS = Math.ceil(H / SQ) + 2;
      const AMP  = 22;    // wave amplitude (px)
      const FREQ = 0.38;  // wave frequency (rad / col)
      const SPD  = 0.030; // wave speed   (rad / frame)

      ctx.save();
      for (let c = 0; c < COLS; c++) {
        const waveY = Math.sin(frame * SPD + c * FREQ) * AMP;
        for (let r = -1; r < ROWS; r++) {
          const isWhite = (r + c) % 2 === 0;
          const x = (c - 1) * SQ;
          const y = r * SQ + waveY;

          ctx.globalAlpha = isWhite ? 0.32 : 0.22;
          ctx.fillStyle   = isWhite ? "#ffffff" : "#000000";
          ctx.fillRect(x, y, SQ, SQ);
        }
      }
      ctx.restore();
    }

    // ── Main animation loop ────────────────────────────────────────────────────
    function tick() {
      raf = requestAnimationFrame(tick);
      frame++;
      const W = canvas!.width, H = canvas!.height;

      // 1. Solid background (cleared fresh — so checker opacity is accurate)
      ctx.fillStyle = "rgb(8,2,2)";
      ctx.fillRect(0, 0, W, H);

      // 2. Waving checkered flag pattern
      drawCheckerFlag(W, H);

      // 3. Pulsing red radial glow
      const pulse = (Math.sin(frame * 0.025) + 1) / 2;
      const gx = W * 0.5, gy = H * 0.62;

      const gr = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.55);
      gr.addColorStop(0,   `rgba(225,6,0,${0.20 + pulse * 0.12})`);
      gr.addColorStop(0.4, `rgba(140,0,0,${0.08 + pulse * 0.05})`);
      gr.addColorStop(1,   "rgba(0,0,0,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);

      // Tighter inner glow
      const ig = ctx.createRadialGradient(gx, gy, 0, gx, gy, W * 0.20);
      ig.addColorStop(0, `rgba(255,60,0,${0.14 + pulse * 0.10})`);
      ig.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ig;
      ctx.fillRect(0, 0, W, H);

      // 4. Speed lines
      lines.forEach(l => {
        l.x -= l.spd;
        if (l.x + l.len < 0) {
          l.x  = W + l.len;
          l.y  = Math.random() * H * 0.92;
          l.op = 0.03 + Math.random() * 0.08;
          l.len = 70 + Math.random() * 160;
        }
        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.lineTo(l.x + l.len, l.y);
        ctx.strokeStyle = `rgba(255,255,255,${l.op})`;
        ctx.lineWidth   = l.w;
        ctx.stroke();
      });

      // 5. Sparks (with explicit trail history)
      if (frame % 3 === 0 && sparks.length < 55) spawnSpark();

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];

        // Record current position before moving
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 8) s.trail.shift();

        // Physics
        s.x  += s.vx;
        s.y  += s.vy;
        s.vy += 0.22;
        s.vx *= 0.97;
        s.life++;
        if (s.life >= s.maxLife) { sparks.splice(i, 1); continue; }

        const t     = s.life / s.maxLife;
        const alpha = Math.pow(1 - t, 0.8);
        const r     = Math.max(0.3, s.size * (1 - t * 0.6));
        const g     = Math.round(220 - 150 * t);
        const b     = Math.round(80  -  80 * t);

        // Trail dots (oldest = faintest)
        s.trail.forEach((pt, idx) => {
          const ta = (idx / s.trail.length) * alpha * 0.5;
          if (ta < 0.01) return;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r * 0.55, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,${Math.max(0, g - 30)},0,${ta})`;
          ctx.fill();
        });

        // Core dot
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,${Math.max(0, g)},${Math.max(0, b)},${alpha})`;
        ctx.fill();

        // Soft halo
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,100,0,${alpha * 0.10})`;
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
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
