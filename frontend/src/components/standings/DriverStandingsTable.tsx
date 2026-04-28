import { useState } from "react";
import type { DriverStanding } from "../../types/api";
import { getTeamColor } from "../../utils/teamColors";
import Sparkline from "./Sparkline";

type SortKey = "position" | "points" | "wins";

interface Props {
  standings: DriverStanding[];
}

export default function DriverStandingsTable({ standings }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>("position");
  const [sortAsc, setSortAsc] = useState(true);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === "position");
    }
  };

  const sorted = [...standings].sort((a, b) => {
    const mul = sortAsc ? 1 : -1;
    return (a[sortKey] - b[sortKey]) * mul;
  });

  const maxPoints = Math.max(...standings.map((d) => d.points), 1);

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortAsc ? " ▲" : " ▼";
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-text-muted text-xs uppercase tracking-wider border-b border-border">
            <th
              className="py-3 px-3 text-left cursor-pointer hover:text-white transition-colors w-12"
              onClick={() => handleSort("position")}
            >
              Pos{sortIndicator("position")}
            </th>
            <th className="py-3 px-3 text-left">Driver</th>
            <th className="py-3 px-3 text-left hidden md:table-cell">Team</th>
            <th
              className="py-3 px-3 text-right cursor-pointer hover:text-white transition-colors"
              onClick={() => handleSort("points")}
            >
              Points{sortIndicator("points")}
            </th>
            <th
              className="py-3 px-3 text-right cursor-pointer hover:text-white transition-colors hidden sm:table-cell"
              onClick={() => handleSort("wins")}
            >
              Wins{sortIndicator("wins")}
            </th>
            <th className="py-3 px-3 text-right hidden sm:table-cell w-28">Points Bar</th>
            <th className="py-3 px-3 text-right hidden lg:table-cell w-28">Trend</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((driver) => {
            const teamColor = getTeamColor(driver.team_name);
            const barWidth = (driver.points / maxPoints) * 100;

            return (
              <tr
                key={driver.driver_id}
                className="border-b border-border/40 hover:bg-bg-tertiary/50 transition-colors"
              >
                <td className="py-3 px-3 font-bold tabular-nums">{driver.position}</td>
                <td className="py-3 px-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-1 h-8 rounded-full flex-shrink-0"
                      style={{ backgroundColor: teamColor }}
                    />
                    <div>
                      <span className="font-semibold">
                        {driver.given_name}{" "}
                        <span className="uppercase">{driver.family_name}</span>
                      </span>
                      <span className="text-text-muted text-xs ml-2 hidden sm:inline md:hidden">
                        {driver.team_name}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-text-secondary hidden md:table-cell">
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: teamColor }}
                    />
                    {driver.team_name}
                  </span>
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                  {driver.points}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-text-secondary hidden sm:table-cell">
                  {driver.wins}
                </td>
                <td className="py-3 px-3 hidden sm:table-cell">
                  <div className="flex items-center justify-end gap-2">
                    <div className="w-24 h-3 bg-bg-tertiary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%`, backgroundColor: teamColor }}
                      />
                    </div>
                  </div>
                </td>
                <td className="py-3 px-3 text-right hidden lg:table-cell">
                  <Sparkline data={driver.progression} color={teamColor} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
