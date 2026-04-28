import { useRef, useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { LeaderboardEntry } from "../../types/api";
import { formatLapTime, formatGap, formatInterval } from "../../utils/formatTime";
import TyreBadge from "./TyreBadge";

export default function DriverCard({ entry }: { entry: LeaderboardEntry }) {
  const prevPosition = useRef(entry.position);
  const [flash, setFlash] = useState<"green" | "red" | null>(null);

  useEffect(() => {
    if (entry.position < prevPosition.current) {
      setFlash("green");
    } else if (entry.position > prevPosition.current) {
      setFlash("red");
    }
    prevPosition.current = entry.position;

    if (flash) {
      const timer = setTimeout(() => setFlash(null), 1000);
      return () => clearTimeout(timer);
    }
  }, [entry.position, flash]);

  const flashBg =
    flash === "green"
      ? "bg-green/10"
      : flash === "red"
        ? "bg-red-flag/10"
        : "";

  return (
    <motion.div
      layout
      layoutId={`driver-${entry.driver_number}`}
      initial={false}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      className={`flex items-center gap-3 px-3 py-2.5 bg-bg-card rounded-lg border border-border transition-colors ${flashBg}`}
      style={{ borderLeftColor: entry.team_colour, borderLeftWidth: 4 }}
    >
      {/* Position */}
      <span className="w-8 text-center font-bold text-lg tabular-nums">
        {entry.position}
      </span>

      {/* Driver info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm truncate">{entry.driver_name}</span>
          <span className="text-text-muted text-xs truncate hidden sm:inline">
            {entry.team_name}
          </span>
        </div>
      </div>

      {/* Gap */}
      <span className="font-mono text-xs text-text-secondary w-20 text-right tabular-nums hidden sm:block">
        {entry.position === 1 ? "LEADER" : formatInterval(entry.interval)}
      </span>

      {/* Gap to leader */}
      <span className="font-mono text-xs text-text-muted w-20 text-right tabular-nums hidden md:block">
        {formatGap(entry.gap_to_leader)}
      </span>

      {/* Last lap */}
      <span className="font-mono text-xs text-text-secondary w-20 text-right tabular-nums">
        {formatLapTime(entry.last_lap_time)}
      </span>

      {/* Tyre */}
      <TyreBadge compound={entry.tyre_compound} />
    </motion.div>
  );
}
