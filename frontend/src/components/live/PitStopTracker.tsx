import { useState } from "react";
import type { PitStop } from "../../types/api";
import TyreBadge from "./TyreBadge";

interface Props {
  stops: PitStop[];
}

export default function PitStopTracker({ stops }: Props) {
  const [expanded, setExpanded] = useState(true);

  if (stops.length === 0) return null;

  return (
    <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold hover:bg-bg-tertiary transition-colors"
      >
        <span>Pit Stops ({stops.length})</span>
        <span className="text-text-muted">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-3 flex flex-col gap-2">
          {stops.map((stop, i) => (
            <div
              key={`${stop.driver_number}-${stop.lap_number}-${i}`}
              className="flex items-center gap-3 text-sm py-1.5 border-t border-border/50"
            >
              <span
                className="w-1 h-6 rounded-full"
                style={{ backgroundColor: stop.team_colour }}
              />
              <span className="font-semibold w-10">{stop.driver_name}</span>
              <span className="text-text-muted text-xs">Lap {stop.lap_number}</span>
              <div className="flex items-center gap-1.5 ml-auto">
                <TyreBadge compound={stop.compound_in} />
                <span className="text-text-muted text-xs">→</span>
                <TyreBadge compound={stop.compound_out} />
              </div>
              {stop.stop_duration != null && (
                <span className="font-mono text-xs text-text-secondary w-12 text-right tabular-nums">
                  {stop.stop_duration.toFixed(1)}s
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
