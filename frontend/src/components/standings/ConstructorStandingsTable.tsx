import { useState } from "react";
import type { ConstructorStanding } from "../../types/api";
import { getTeamColor } from "../../utils/teamColors";
import Sparkline from "./Sparkline";

type SortKey = "position" | "points" | "wins";

interface Props {
  standings: ConstructorStanding[];
}

export default function ConstructorStandingsTable({ standings }: Props) {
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

  const maxPoints = Math.max(...standings.map((c) => c.points), 1);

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
            <th className="py-3 px-3 text-left">Constructor</th>
            <th className="py-3 px-3 text-left hidden md:table-cell">Nationality</th>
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
          {sorted.map((constructor) => {
            const teamColor = getTeamColor(constructor.name);
            const barWidth = (constructor.points / maxPoints) * 100;

            return (
              <tr
                key={constructor.constructor_id}
                className="border-b border-border/40 hover:bg-bg-tertiary/50 transition-colors"
              >
                <td className="py-3 px-3 font-bold tabular-nums">{constructor.position}</td>
                <td className="py-3 px-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-1.5 h-8 rounded-full flex-shrink-0"
                      style={{ backgroundColor: teamColor }}
                    />
                    <span className="font-semibold">{constructor.name}</span>
                  </div>
                </td>
                <td className="py-3 px-3 text-text-secondary hidden md:table-cell">
                  {constructor.nationality}
                </td>
                <td className="py-3 px-3 text-right font-mono font-bold tabular-nums">
                  {constructor.points}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-text-secondary hidden sm:table-cell">
                  {constructor.wins}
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
                  <Sparkline data={constructor.progression} color={teamColor} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
