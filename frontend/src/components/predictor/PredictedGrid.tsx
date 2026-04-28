import type { PredictedDriver } from "../../types/api";
import { getTeamColor } from "../../utils/teamColors";
import TyreBadge from "../live/TyreBadge";

interface Props {
  drivers: PredictedDriver[];
  expectedCompounds: string[];
}

const POSITION_MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export default function PredictedGrid({ drivers, expectedCompounds }: Props) {
  const top10 = drivers.slice(0, 10);

  return (
    <div className="flex flex-col gap-1">
      {/* Header */}
      <div className="flex items-center gap-3 px-3 py-2 text-xs font-medium text-text-muted uppercase tracking-wider">
        <span className="w-8 text-center">Pos</span>
        <span className="flex-1">Driver</span>
        <span className="w-24 text-right hidden sm:block">Win %</span>
        <span className="w-16 text-right hidden md:block">Tyre</span>
        <span className="w-16 text-right">Conf.</span>
      </div>

      {top10.map((driver) => {
        const color = getTeamColor(driver.team_name);
        const medal = POSITION_MEDAL[driver.predicted_position];
        // Assign tyre compound based on position (leaders on medium, later starters on soft)
        const tyreGuess =
          driver.predicted_position <= 3
            ? expectedCompounds[1] ?? "MEDIUM"
            : expectedCompounds[0] ?? "SOFT";

        return (
          <div
            key={driver.driver_id}
            className="flex items-center gap-3 px-3 py-2.5 bg-bg-card rounded-lg border border-border"
            style={{ borderLeftColor: color, borderLeftWidth: 4 }}
          >
            {/* Position */}
            <span className="w-8 text-center font-bold text-lg tabular-nums">
              {medal ?? driver.predicted_position}
            </span>

            {/* Driver */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">
                  {driver.given_name}{" "}
                  <span className="uppercase">{driver.family_name}</span>
                </span>
                {driver.dnf_risk >= 0.4 && (
                  <span
                    title={`DNF risk: ${Math.round(driver.dnf_risk * 100)}%`}
                    className="text-xs text-red-400 font-mono bg-red-400/10 px-1.5 py-0.5 rounded"
                  >
                    ⚠ DNF
                  </span>
                )}
              </div>
              <span className="text-text-muted text-xs">{driver.team_name}</span>
            </div>

            {/* Win prob */}
            <div className="w-24 hidden sm:flex flex-col items-end gap-0.5">
              <span className="font-mono text-sm font-semibold tabular-nums">
                {driver.win_probability}%
              </span>
              <div className="w-full h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(100, driver.win_probability * 5)}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>

            {/* Tyre */}
            <div className="w-16 hidden md:flex justify-end">
              <TyreBadge compound={tyreGuess} />
            </div>

            {/* Confidence */}
            <span className="w-16 text-right font-mono text-xs text-text-secondary tabular-nums">
              {driver.confidence}%
            </span>
          </div>
        );
      })}
    </div>
  );
}
