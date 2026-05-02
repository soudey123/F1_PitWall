import { useState, useEffect, useRef, useMemo, useCallback } from "react";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Position { x: number; y: number }
interface Frame    { t: number; positions: Record<string, Position> }

interface SessionMeta {
  session_key: number;
  name: string;
  circuit: string;
  country: string;
  date: string;
  winner: string;
  laps: number;
  description: string;
}

interface DriverInfo {
  number: number;
  code: string;
  team: string;
  color: string;
}

interface PositionEvent {
  t: number;
  driver: string;
  pos: number;
}

interface PitStop {
  driver: string;
  lap: number;
  t_in: number;
  t_out: number;
  duration_s: number;
}

interface SimulationData {
  status?: string;
  detail?: string;
  session_key: number;
  name: string;
  t0_iso: string;
  total_laps: number;
  duration_s: number;
  track_outline: Position[];
  drivers: DriverInfo[];
  frames: Frame[];
  position_events: PositionEvent[];
  pit_stops: PitStop[];
  lap_timestamps: number[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

type Speed = 0.5 | 1 | 5 | 10 | 30 | 60;
const SPEEDS: Speed[] = [0.5, 1, 5, 10, 30, 60];
const TICK_MS = 100;
const SVG_W = 700;
const SVG_H = 500;
const PAD = 36;

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildBounds(outline: Position[]) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const p of outline) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  }
  const px = (maxX - minX) * 0.08, py = (maxY - minY) * 0.08;
  return { minX: minX - px, maxX: maxX + px, minY: minY - py, maxY: maxY + py };
}

function norm(v: number, min: number, max: number, a: number, b: number) {
  return max === min ? (a + b) / 2 : a + ((v - min) / (max - min)) * (b - a);
}

function toSvg(p: Position, b: ReturnType<typeof buildBounds>) {
  return {
    sx: norm(p.x, b.minX, b.maxX, PAD, SVG_W - PAD),
    sy: norm(p.y, b.minY, b.maxY, SVG_H - PAD, PAD),
  };
}

function fmtTime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
    : `${m}:${String(sec).padStart(2, "0")}`;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function findFrame(frames: Frame[], t: number): Frame | null {
  if (!frames.length) return null;
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    if (frames[mid].t <= t) lo = mid; else hi = mid - 1;
  }
  return frames[lo].t <= t ? frames[lo] : null;
}

// ── RacePicker ────────────────────────────────────────────────────────────────

function RacePicker({
  sessions,
  selectedKey,
  onSelect,
  loadedKeys,
}: {
  sessions: SessionMeta[];
  selectedKey: number;
  onSelect: (key: number) => void;
  loadedKeys: Set<number>;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="mx-4 md:mx-8 mb-3">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Select Race
        </span>
        <span className="text-xs text-text-muted/60">— {sessions.length} races available</span>
      </div>
      <div ref={scrollRef} className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {sessions.map(s => {
          const isSelected = s.session_key === selectedKey;
          const isLoaded = loadedKeys.has(s.session_key);
          return (
            <button
              key={s.session_key}
              onClick={() => onSelect(s.session_key)}
              className={`flex-shrink-0 rounded-xl border px-3 py-2 text-left transition-all ${
                isSelected
                  ? "border-f1-red bg-f1-red/10 shadow-[0_0_12px_rgba(229,0,45,0.2)]"
                  : "border-border bg-bg-secondary hover:border-border/80 hover:bg-bg-tertiary"
              }`}
              style={{ minWidth: 140, maxWidth: 160 }}
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? "text-f1-red" : "text-text-muted"}`}>
                  {s.country}
                </span>
                {isLoaded && (
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" title="Cached" />
                )}
              </div>
              <p className={`text-xs font-bold leading-tight truncate ${isSelected ? "text-white" : "text-text-secondary"}`}>
                {s.name.replace("2024 ", "").replace(" Grand Prix", " GP")}
              </p>
              <p className="text-[10px] text-text-muted mt-0.5 truncate">{s.winner}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── TrackMap ──────────────────────────────────────────────────────────────────

function TrackMap({
  outline, drivers, frame, bounds, pitDrivers,
}: {
  outline: Position[];
  drivers: DriverInfo[];
  frame: Frame | null;
  bounds: ReturnType<typeof buildBounds>;
  pitDrivers: Set<string>;
}) {
  const outlinePts = outline
    .map(p => { const { sx, sy } = toSvg(p, bounds); return `${sx.toFixed(1)},${sy.toFixed(1)}`; })
    .join(" ");

  const driverMap = useMemo(
    () => Object.fromEntries(drivers.map(d => [String(d.number), d])),
    [drivers],
  );

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full"
      style={{ background: "#0D0D0D", borderRadius: "0.75rem" }}
    >
      <polyline points={outlinePts} stroke="#333" strokeWidth="18"
        fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={outlinePts} stroke="#222" strokeWidth="9"
        fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <polyline points={outlinePts} stroke="#444" strokeWidth="1"
        fill="none" strokeLinejoin="round" strokeLinecap="round" strokeDasharray="6 8" />
      {frame && Object.entries(frame.positions).map(([numStr, pos]) => {
        const { sx, sy } = toSvg(pos, bounds);
        const d = driverMap[numStr];
        if (!d) return null;
        const fill = `#${d.color}`;
        const inPit = pitDrivers.has(numStr);
        return (
          <g key={numStr}>
            <circle cx={sx} cy={sy} r={11} fill={fill} opacity={0.18} />
            <circle cx={sx} cy={sy} r={6} fill={inPit ? "#666" : fill}
              stroke={inPit ? "#aaa" : "#000"} strokeWidth={1.5} />
            {inPit && <circle cx={sx} cy={sy} r={9} fill="none" stroke="#FFD700" strokeWidth={1.5} opacity={0.8} />}
            <text x={sx + 9} y={sy - 7} fontSize="9" fontFamily="monospace"
              fontWeight="bold" fill={fill} style={{ textShadow: "0 0 5px #000" }}>
              {d.code}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ── RaceOrderPanel ────────────────────────────────────────────────────────────

function RaceOrderPanel({
  drivers, racePositions, pitDrivers, startPositions,
}: {
  drivers: DriverInfo[];
  racePositions: Record<string, number>;
  pitDrivers: Set<string>;
  startPositions: Record<string, number>;
}) {
  const driverMap = useMemo(
    () => Object.fromEntries(drivers.map(d => [String(d.number), d])),
    [drivers],
  );
  const ordered = useMemo(() => {
    return drivers
      .map(d => {
        const key = String(d.number);
        const pos = racePositions[key] ?? startPositions[key] ?? 99;
        return { key, pos };
      })
      .sort((a, b) => a.pos - b.pos);
  }, [racePositions, startPositions, drivers]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 border-b border-border">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
          Race Order
        </h2>
      </div>
      <ul className="flex-1 overflow-y-auto divide-y divide-border/50">
        {ordered.map(({ key, pos }) => {
          const d = driverMap[key];
          if (!d) return null;
          const inPit = pitDrivers.has(key);
          const startPos = startPositions[key] ?? pos;
          const delta = pos > 0 && startPos > 0 ? startPos - pos : 0;
          return (
            <li key={key}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs transition-colors ${inPit ? "bg-yellow-500/5" : ""}`}
            >
              <span className={`w-5 text-center font-bold tabular-nums text-xs shrink-0 ${pos === 1 ? "text-yellow-400" : pos === 2 ? "text-slate-300" : pos === 3 ? "text-orange-400" : "text-text-muted"}`}>
                {pos > 0 ? pos : "—"}
              </span>
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: `#${d.color}` }} />
              <span className="font-mono font-bold w-8 shrink-0" style={{ color: `#${d.color}` }}>
                {d.code}
              </span>
              <span className="text-text-muted truncate flex-1 text-xs">{d.team}</span>
              {inPit && (
                <span className="text-yellow-400 text-xs font-bold shrink-0 bg-yellow-400/10 px-1 rounded">PIT</span>
              )}
              {pos > 0 && delta !== 0 && (
                <span className={`text-xs font-bold shrink-0 ${delta > 0 ? "text-green-400" : "text-red-400"}`}>
                  {delta > 0 ? `▲${delta}` : `▼${Math.abs(delta)}`}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SimulationPage() {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [selectedKey, setSelectedKey] = useState<number>(9523);
  const [loadedKeys, setLoadedKeys] = useState<Set<number>>(new Set());

  const [data, setData] = useState<SimulationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentT, setCurrentT] = useState(0);
  const [speed, setSpeed] = useState<Speed>(10);
  const [activeTab, setActiveTab] = useState<"map" | "order">("map");

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Fetch sessions list ────────────────────────────────────────────────────
  useEffect(() => {
    fetch("/api/simulation/sessions")
      .then(r => r.json())
      .then(setSessions)
      .catch(() => {});
  }, []);

  // ── Fetch selected race (with polling) ────────────────────────────────────
  useEffect(() => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    setData(null);
    setLoading(true);
    setError(null);
    setIsPlaying(false);
    setCurrentT(0);

    let cancelled = false;

    const attempt = () => {
      fetch(`/api/simulation/race/${selectedKey}`)
        .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json() as Promise<SimulationData>; })
        .then(d => {
          if (cancelled) return;
          if (d.status === "loading") return;
          if (d.status === "error") {
            setError(d.detail ?? "Failed to load simulation data");
            setLoading(false);
            if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
            return;
          }
          setData(d);
          setCurrentT(0);
          setLoading(false);
          setLoadedKeys(prev => new Set([...prev, selectedKey]));
          if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
        })
        .catch((e: Error) => {
          if (cancelled) return;
          setError(e.message);
          setLoading(false);
          if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
        });
    };

    attempt();
    pollRef.current = setInterval(attempt, 5000);

    return () => {
      cancelled = true;
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    };
  }, [selectedKey]);

  // ── Playback ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (tickRef.current) { clearInterval(tickRef.current); tickRef.current = null; }
    if (!isPlaying || !data) return;
    const advance = (speed * TICK_MS) / 1000;
    tickRef.current = setInterval(() => {
      setCurrentT(t => {
        if (t + advance >= data.duration_s) { setIsPlaying(false); return data.duration_s; }
        return t + advance;
      });
    }, TICK_MS);
    return () => { if (tickRef.current) clearInterval(tickRef.current); };
  }, [isPlaying, speed, data]);

  const handleReset = useCallback(() => { setIsPlaying(false); setCurrentT(0); }, []);
  const handleSeek  = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentT(Number(e.target.value));
  }, []);

  // ── Session change ─────────────────────────────────────────────────────────
  const handleSelectSession = useCallback((key: number) => {
    if (key === selectedKey) return;
    setSelectedKey(key);
  }, [selectedKey]);

  // ── Derived values ─────────────────────────────────────────────────────────
  const bounds = useMemo(() => data ? buildBounds(data.track_outline) : null, [data]);
  const currentFrame = useMemo(() => data ? findFrame(data.frames, currentT) : null, [data, currentT]);

  const currentLap = useMemo(() => {
    if (!data?.lap_timestamps.length) return 1;
    const done = data.lap_timestamps.filter(ts => ts <= currentT).length;
    return Math.min(Math.max(done, 1), data.total_laps);
  }, [data, currentT]);

  const racePositions = useMemo<Record<string, number>>(() => {
    if (!data) return {};
    const pos: Record<string, number> = {};
    for (const ev of data.position_events) {
      if (ev.t > currentT) break;
      pos[ev.driver] = ev.pos;
    }
    return pos;
  }, [data, currentT]);

  const startPositions = useMemo<Record<string, number>>(() => {
    if (!data) return {};
    const pos: Record<string, number> = {};
    for (const ev of data.position_events) {
      if (!(ev.driver in pos)) pos[ev.driver] = ev.pos;
    }
    return pos;
  }, [data]);

  const pitDrivers = useMemo<Set<string>>(() => {
    if (!data) return new Set();
    return new Set(
      data.pit_stops
        .filter(p => p.t_in <= currentT && currentT <= p.t_out)
        .map(p => p.driver),
    );
  }, [data, currentT]);

  const isFinished = data ? (currentLap >= data.total_laps || currentT >= data.duration_s) : false;

  const sessionMeta = sessions.find(s => s.session_key === selectedKey);

  return (
    <div className="flex flex-col min-h-full text-text-primary select-none">

      {/* Header */}
      <div className="px-4 pt-5 pb-3 md:px-8 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            <span className="text-f1-red">Race</span> Simulation
          </h1>
          <p className="text-text-secondary text-xs mt-0.5">
            Real OpenF1 GPS telemetry replay — 2024 Season
          </p>
        </div>
        {data && (
          <div className="text-right">
            <div className="text-3xl font-black tabular-nums text-white leading-none">
              {String(currentLap).padStart(2, "0")}
              <span className="text-text-muted text-base font-normal">/{data.total_laps}</span>
            </div>
            <div className="text-xs text-text-muted uppercase tracking-wider">Lap</div>
          </div>
        )}
      </div>

      {/* Race Picker */}
      {sessions.length > 0 && (
        <RacePicker
          sessions={sessions}
          selectedKey={selectedKey}
          onSelect={handleSelectSession}
          loadedKeys={loadedKeys}
        />
      )}

      {/* Session info strip */}
      <div className="mx-4 md:mx-8 mb-3 bg-bg-secondary border border-border rounded-xl px-4 py-2.5 flex flex-wrap gap-5 text-xs">
        {[
          ["Circuit",   sessionMeta?.circuit ?? data?.name ?? "—"],
          ["Date",      sessionMeta ? fmtDate(sessionMeta.date) : "—"],
          ["Winner",    sessionMeta?.winner ?? "—"],
          ["Race time", data ? fmtTime(data.duration_s) : "—"],
        ].map(([label, val]) => (
          <div key={label}>
            <p className="text-text-muted uppercase tracking-wider mb-0.5">{label}</p>
            <p className={`font-semibold ${label === "Winner" ? "text-yellow-400" : ""}`}>{val}</p>
          </div>
        ))}
        {data && (
          <div>
            <p className="text-text-muted uppercase tracking-wider mb-0.5">GPS Drivers</p>
            <p className="font-semibold">{Object.keys(data.frames[0]?.positions ?? {}).length || "—"} tracked</p>
          </div>
        )}
        {sessionMeta && (
          <div className="flex-1 min-w-[200px]">
            <p className="text-text-muted uppercase tracking-wider mb-0.5">Race Story</p>
            <p className="text-text-secondary italic">{sessionMeta.description}</p>
          </div>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center flex-1 gap-4 py-16">
          <div className="w-12 h-12 rounded-full border-4 border-f1-red border-t-transparent animate-spin" />
          <div className="text-center max-w-sm">
            <p className="text-text-secondary text-sm font-semibold">
              {sessionMeta ? `Loading ${sessionMeta.name.replace("2024 ", "")}…` : "Fetching race data…"}
            </p>
            <p className="text-text-muted text-xs mt-1">
              Fetching GPS telemetry from OpenF1 — first load takes ~60–90 s, then cached for 24 h.
            </p>
            <p className="text-text-muted text-xs mt-1">
              If a live F1 session is in progress, OpenF1 may restrict historical data access.
            </p>
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="mx-4 md:mx-8 my-3 bg-red-900/30 border border-red-700 rounded-xl px-4 py-4 text-sm">
          <p className="text-red-300 font-semibold mb-1">Could not load simulation data</p>
          <p className="text-red-400/80 text-xs mb-3">{error}</p>
          {error.toLowerCase().includes("401") || error.toLowerCase().includes("restricted") || error.toLowerCase().includes("live") ? (
            <p className="text-yellow-300/80 text-xs">
              OpenF1 restricts historical data during a live session. Retry in 5 minutes or after the session ends.
            </p>
          ) : (
            <p className="text-red-400/60 text-xs">OpenF1 may be temporarily unavailable. Refresh to try again.</p>
          )}
        </div>
      )}

      {/* Race finished banner */}
      {isFinished && data && (
        <div className="mx-4 md:mx-8 mb-2 bg-yellow-500/10 border border-yellow-500/40 rounded-xl px-4 py-2 text-center">
          <span className="text-yellow-400 font-bold text-sm">🏁 CHEQUERED FLAG — Race complete</span>
          {sessionMeta && <span className="text-text-muted text-xs ml-2">P1 {sessionMeta.winner}</span>}
        </div>
      )}

      {/* Main content */}
      {data && bounds && !loading && (
        <div className="flex flex-col lg:flex-row gap-3 px-4 md:px-8 flex-1 min-h-0">

          {/* Mobile tab bar */}
          <div className="lg:hidden flex border-b border-border mb-1">
            {(["map", "order"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-semibold uppercase tracking-wider transition-colors ${activeTab === tab ? "text-f1-red border-b-2 border-f1-red" : "text-text-muted"}`}>
                {tab === "map" ? "Track Map" : "Race Order"}
              </button>
            ))}
          </div>

          {/* Track map */}
          <div
            className={`lg:flex-1 bg-bg-secondary border border-border rounded-xl overflow-hidden ${activeTab !== "map" ? "hidden lg:block" : ""}`}
            style={{ minHeight: 300 }}
          >
            <TrackMap
              outline={data.track_outline}
              drivers={data.drivers}
              frame={currentFrame}
              bounds={bounds}
              pitDrivers={pitDrivers}
            />
          </div>

          {/* Race order */}
          <div
            className={`lg:w-56 bg-bg-secondary border border-border rounded-xl overflow-hidden ${activeTab !== "order" ? "hidden lg:flex lg:flex-col" : "flex flex-col"}`}
            style={{ minHeight: 200 }}
          >
            <RaceOrderPanel
              drivers={data.drivers}
              racePositions={racePositions}
              pitDrivers={pitDrivers}
              startPositions={startPositions}
            />
          </div>
        </div>
      )}

      {/* Controls */}
      {data && !loading && (
        <div className="mx-4 md:mx-8 my-3 bg-bg-secondary border border-border rounded-xl px-4 py-3 flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsPlaying(p => !p)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition-colors ${isPlaying ? "bg-yellow-500/20 text-yellow-400" : "bg-green-500/20 text-green-400"}`}
          >
            {isPlaying ? "⏸ Pause" : "▶ Play"}
          </button>

          <button onClick={handleReset}
            className="px-3 py-2 rounded-lg text-sm font-semibold bg-bg-tertiary text-text-secondary hover:text-white transition-colors">
            ⏮ Reset
          </button>

          <div className="flex items-center gap-1">
            <span className="text-text-muted text-xs mr-0.5">Speed:</span>
            {SPEEDS.map(s => (
              <button key={s} onClick={() => setSpeed(s)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-colors ${speed === s ? "bg-f1-red text-white" : "bg-bg-tertiary text-text-secondary hover:text-white"}`}>
                {s}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[140px]">
            <input type="range" min={0} max={data.duration_s} step={5}
              value={Math.round(currentT)} onChange={handleSeek}
              className="flex-1 accent-f1-red cursor-pointer" />
            <span className="text-text-muted text-xs whitespace-nowrap font-mono tabular-nums w-14 text-right">
              {fmtTime(currentT)}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs text-text-muted border-l border-border pl-3">
            <span>Lap <span className="text-white font-bold">{currentLap}</span>/{data.total_laps}</span>
            {pitDrivers.size > 0 && (
              <span className="text-yellow-400">🔧 {pitDrivers.size} in pits</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
