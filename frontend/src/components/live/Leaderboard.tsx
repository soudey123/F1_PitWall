import { AnimatePresence } from "framer-motion";
import type { LeaderboardEntry } from "../../types/api";
import DriverCard from "./DriverCard";

interface Props {
  entries: LeaderboardEntry[];
  isStale: boolean;
}

export default function Leaderboard({ entries, isStale }: Props) {
  return (
    <div>
      {/* Column headers */}
      <div className="flex items-center gap-3 px-3 py-2 text-xs font-medium text-text-muted uppercase tracking-wider">
        <span className="w-8 text-center">Pos</span>
        <span className="flex-1">Driver</span>
        <span className="w-20 text-right hidden sm:block">Interval</span>
        <span className="w-20 text-right hidden md:block">Gap</span>
        <span className="w-20 text-right">Last Lap</span>
        <span className="w-6 text-center">Tyre</span>
      </div>

      {isStale && (
        <div className="text-center text-xs text-sc-yellow bg-sc-yellow/10 rounded py-1 mb-2">
          Data may be delayed
        </div>
      )}

      <div className="flex flex-col gap-1">
        <AnimatePresence mode="popLayout">
          {entries.map((entry) => (
            <DriverCard key={entry.driver_number} entry={entry} />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
