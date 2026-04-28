import { useState } from "react";
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { useDriverSearch, useHeadToHead } from "../../api/hooks";
import LoadingSpinner from "../shared/LoadingSpinner";

interface DriverPicker {
  label: string;
  query: string;
  setQuery: (q: string) => void;
  selected: { id: string; name: string } | null;
  setSelected: (s: { id: string; name: string } | null) => void;
  color: string;
}

function DriverPicker({ label, query, setQuery, selected, setSelected, color }: DriverPicker) {
  const { data: searchData } = useDriverSearch(query);
  return (
    <div className="relative flex-1">
      <label className="text-xs font-semibold uppercase tracking-wider text-text-muted block mb-1.5">
        <span className="inline-block w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: color }} />
        {label}
      </label>
      <input
        type="text"
        placeholder="Search driver…"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setSelected(null); }}
        className="w-full bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2 focus:outline-none placeholder:text-text-muted"
        style={{ borderColor: selected ? color : undefined }}
      />
      {!selected && searchData?.drivers && searchData.drivers.length > 0 && query.length >= 2 && (
        <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-bg-secondary border border-border rounded-lg overflow-hidden shadow-xl">
          {searchData.drivers.slice(0, 6).map((d) => (
            <button
              key={d.driverId}
              onClick={() => { setSelected({ id: d.driverId, name: `${d.givenName} ${d.familyName}` }); setQuery(`${d.givenName} ${d.familyName}`); }}
              className="w-full flex items-center justify-between px-3 py-2 hover:bg-bg-tertiary text-left text-sm transition-colors"
            >
              <span className="font-medium">{d.givenName} {d.familyName}</span>
              <span className="text-text-muted text-xs">{d.nationality}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const COLORS = ["#E10600", "#27F4D2"];

export default function HeadToHead() {
  const [q1, setQ1] = useState(""); const [sel1, setSel1] = useState<{ id: string; name: string } | null>(null);
  const [q2, setQ2] = useState(""); const [sel2, setSel2] = useState<{ id: string; name: string } | null>(null);

  const { data, isLoading } = useHeadToHead(sel1?.id ?? null, sel2?.id ?? null);

  // Normalise stats to 0-100 for radar
  const radarData = data
    ? (() => {
        const d1 = data.driver1;
        const d2 = data.driver2;
        const maxes = {
          wins: Math.max(d1.wins, d2.wins, 1),
          podiums: Math.max(d1.podiums, d2.podiums, 1),
          poles: Math.max(d1.poles, d2.poles, 1),
          races: Math.max(d1.races, d2.races, 1),
          points: Math.max(d1.points, d2.points, 1),
          fl: Math.max(d1.fastest_laps, d2.fastest_laps, 1),
        };
        return [
          { stat: "Wins",    [sel1?.name ?? "D1"]: Math.round(d1.wins / maxes.wins * 100),    [sel2?.name ?? "D2"]: Math.round(d2.wins / maxes.wins * 100) },
          { stat: "Podiums", [sel1?.name ?? "D1"]: Math.round(d1.podiums / maxes.podiums * 100), [sel2?.name ?? "D2"]: Math.round(d2.podiums / maxes.podiums * 100) },
          { stat: "Poles",   [sel1?.name ?? "D1"]: Math.round(d1.poles / maxes.poles * 100),   [sel2?.name ?? "D2"]: Math.round(d2.poles / maxes.poles * 100) },
          { stat: "Races",   [sel1?.name ?? "D1"]: Math.round(d1.races / maxes.races * 100),   [sel2?.name ?? "D2"]: Math.round(d2.races / maxes.races * 100) },
          { stat: "Points",  [sel1?.name ?? "D1"]: Math.round(d1.points / maxes.points * 100), [sel2?.name ?? "D2"]: Math.round(d2.points / maxes.points * 100) },
          { stat: "Fast Laps",[sel1?.name ?? "D1"]: Math.round(d1.fastest_laps / maxes.fl * 100),[sel2?.name ?? "D2"]: Math.round(d2.fastest_laps / maxes.fl * 100) },
        ];
      })()
    : [];

  type DriverStat = { key: "races" | "wins" | "podiums" | "poles" | "fastest_laps" | "points" | "dnfs"; label: string };
  const STATS: DriverStat[] = data ? [
    { key: "races", label: "Races" },
    { key: "wins", label: "Wins" },
    { key: "podiums", label: "Podiums" },
    { key: "poles", label: "Poles" },
    { key: "fastest_laps", label: "Fastest Laps" },
    { key: "points", label: "Points" },
    { key: "dnfs", label: "DNFs" },
  ] : [];

  return (
    <div className="flex flex-col gap-4">
      {/* Driver pickers */}
      <div className="flex flex-col sm:flex-row gap-3">
        <DriverPicker label="Driver 1" query={q1} setQuery={setQ1} selected={sel1} setSelected={setSel1} color={COLORS[0]} />
        <div className="flex items-end justify-center pb-1 text-text-muted font-bold">vs</div>
        <DriverPicker label="Driver 2" query={q2} setQuery={setQ2} selected={sel2} setSelected={setSel2} color={COLORS[1]} />
      </div>

      {isLoading && <LoadingSpinner message="Loading career data for both drivers…" />}

      {data && !isLoading && (
        <>
          {/* Radar chart */}
          <div className="bg-bg-secondary rounded-lg border border-border p-4">
            <ResponsiveContainer width="100%" height={280}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#333" />
                <PolarAngleAxis dataKey="stat" tick={{ fontSize: 12, fill: "#888" }} />
                <Radar name={sel1?.name ?? "D1"} dataKey={sel1?.name ?? "D1"} stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.2} />
                <Radar name={sel2?.name ?? "D2"} dataKey={sel2?.name ?? "D2"} stroke={COLORS[1]} fill={COLORS[1]} fillOpacity={0.2} />
                <Legend wrapperStyle={{ fontSize: 12, color: "#A0A0A0" }} />
                <Tooltip
                  contentStyle={{ background: "#1A1A1A", border: "1px solid #333", borderRadius: 8 }}
                  formatter={(v) => [`${Number(v)}% (relative)`, ""]}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Stat comparison table */}
          <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-3 px-4 text-center font-bold" style={{ color: COLORS[0] }}>
                      {sel1?.name}
                    </th>
                    <th className="py-3 px-4 text-center text-text-muted uppercase text-xs tracking-wider">Stat</th>
                    <th className="py-3 px-4 text-center font-bold" style={{ color: COLORS[1] }}>
                      {sel2?.name}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {STATS.map(({ key, label }) => {
                    const v1 = data.driver1[key] as number;
                    const v2 = data.driver2[key] as number;
                    const winner1 = key === "dnfs" ? v1 < v2 : v1 > v2;
                    const winner2 = key === "dnfs" ? v2 < v1 : v2 > v1;
                    return (
                      <tr key={key} className="border-b border-border/30">
                        <td className={`py-3 px-4 text-center font-mono font-bold tabular-nums ${winner1 ? "text-white" : "text-text-muted"}`}>
                          {typeof v1 === "number" && !Number.isInteger(v1) ? v1.toFixed(0) : v1}
                          {winner1 && <span className="ml-1 text-xs text-green">▲</span>}
                        </td>
                        <td className="py-3 px-4 text-center text-text-secondary text-xs font-semibold uppercase tracking-wider">
                          {label}
                        </td>
                        <td className={`py-3 px-4 text-center font-mono font-bold tabular-nums ${winner2 ? "text-white" : "text-text-muted"}`}>
                          {typeof v2 === "number" && !Number.isInteger(v2) ? v2.toFixed(0) : v2}
                          {winner2 && <span className="ml-1 text-xs text-green">▲</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {(!sel1 || !sel2) && !isLoading && (
        <div className="text-center py-12 text-text-muted">
          Select two drivers above to compare their career statistics
        </div>
      )}
    </div>
  );
}
