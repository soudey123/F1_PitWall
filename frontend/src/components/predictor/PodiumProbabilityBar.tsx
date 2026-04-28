import type { PredictedDriver } from "../../types/api";
import { getTeamColor } from "../../utils/teamColors";

interface Props {
  drivers: PredictedDriver[];
}

export default function PodiumProbabilityBar({ drivers }: Props) {
  // Show top 10 by podium probability, sorted desc
  const sorted = [...drivers]
    .sort((a, b) => b.podium_probability - a.podium_probability)
    .slice(0, 10);

  const maxProb = sorted[0]?.podium_probability || 1;

  return (
    <div className="flex flex-col gap-2">
      {sorted.map((driver) => {
        const color = getTeamColor(driver.team_name);
        const barW = (driver.podium_probability / maxProb) * 100;
        return (
          <div key={driver.driver_id} className="flex items-center gap-3">
            <span className="font-mono text-xs text-text-muted w-6 text-right">
              {driver.code}
            </span>
            <div className="flex-1 h-5 bg-bg-tertiary rounded overflow-hidden relative">
              <div
                className="h-full rounded transition-all duration-700"
                style={{ width: `${barW}%`, backgroundColor: color, opacity: 0.85 }}
              />
              <span className="absolute right-2 top-0 h-full flex items-center text-xs font-mono text-white">
                {driver.podium_probability}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
