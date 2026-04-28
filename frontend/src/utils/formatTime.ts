/**
 * Format lap duration (in seconds) to M:SS.mmm
 * e.g., 78.123 -> "1:18.123"
 */
export function formatLapTime(seconds: number | null | undefined): string {
  if (seconds == null || seconds <= 0) return "---";
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const secsStr = secs.toFixed(3).padStart(6, "0");
  return mins > 0 ? `${mins}:${secsStr}` : secsStr;
}

/**
 * Format gap to leader, e.g., "+1.234" or "+1 LAP"
 */
export function formatGap(gap: number | string | null | undefined): string {
  if (gap == null) return "";
  if (typeof gap === "string") return gap;
  if (gap === 0) return "";
  return `+${gap.toFixed(3)}`;
}

/**
 * Format interval to car ahead
 */
export function formatInterval(interval: number | string | null | undefined): string {
  if (interval == null) return "";
  if (typeof interval === "string") return interval;
  if (interval === 0) return "";
  return `+${interval.toFixed(3)}`;
}
