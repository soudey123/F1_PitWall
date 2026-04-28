import { useState, useEffect } from "react";
import type { NextSession } from "../../types/api";

function computeTimeLeft(target: Date): { days: number; hours: number; minutes: number; seconds: number } | null {
  const diff = target.getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export default function CountdownTimer({ nextSession }: { nextSession: NextSession }) {
  const target = new Date(nextSession.start_time);
  const [timeLeft, setTimeLeft] = useState(() => computeTimeLeft(target));

  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(computeTimeLeft(target));
    }, 1000);
    return () => clearInterval(interval);
  }, [target.getTime()]);

  if (!timeLeft) {
    return <span className="text-sm text-green font-medium">Session starting...</span>;
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <span className="text-xs text-text-muted uppercase tracking-wider">Next session</span>
      <div className="flex gap-2 font-mono text-lg font-bold tabular-nums">
        {timeLeft.days > 0 && (
          <span>{timeLeft.days}<span className="text-text-muted text-sm">d</span></span>
        )}
        <span>{String(timeLeft.hours).padStart(2, "0")}<span className="text-text-muted text-sm">h</span></span>
        <span>{String(timeLeft.minutes).padStart(2, "0")}<span className="text-text-muted text-sm">m</span></span>
        <span>{String(timeLeft.seconds).padStart(2, "0")}<span className="text-text-muted text-sm">s</span></span>
      </div>
      <span className="text-xs text-text-secondary">
        {nextSession.meeting_name} — {nextSession.name}
      </span>
    </div>
  );
}
