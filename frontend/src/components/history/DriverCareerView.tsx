import { useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import { useDriverSearch, useDriverCareer } from "../../api/hooks";
import LoadingSpinner from "../shared/LoadingSpinner";

function StatBox({ label, value, color = "#E10600" }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="bg-bg-tertiary rounded-lg p-3 text-center">
      <p className="text-xl font-black tabular-nums" style={{ color }}>{value}</p>
      <p className="text-xs text-text-muted mt-0.5">{label}</p>
    </div>
  );
}

export default function DriverCareerView() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);

  const { data: searchData } = useDriverSearch(query);
  const { data: careerData, isLoading } = useDriverCareer(selected?.id ?? null);

  const chartData = careerData?.seasons.map((s) => ({
    season: s.season,
    wins: s.wins,
    podiums: s.podiums,
    points: s.points,
  })) ?? [];

  return (
    <div className="flex flex-col gap-4">
      {/* Search */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search a driver (e.g. Hamilton, Schumacher, Senna)…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSelected(null); }}
          className="w-full bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2.5 focus:outline-none focus:border-f1-red placeholder:text-text-muted"
        />
        {/* Dropdown */}
        {!selected && searchData?.drivers && searchData.drivers.length > 0 && query.length >= 2 && (
          <div className="absolute z-10 top-full mt-1 left-0 right-0 bg-bg-secondary border border-border rounded-lg overflow-hidden shadow-xl">
            {searchData.drivers.map((d) => (
              <button
                key={d.driverId}
                onClick={() => {
                  setSelected({ id: d.driverId, name: `${d.givenName} ${d.familyName}` });
                  setQuery(`${d.givenName} ${d.familyName}`);
                }}
                className="w-full flex items-center justify-between px-3 py-2 hover:bg-bg-tertiary transition-colors text-left"
              >
                <span className="font-medium text-sm">{d.givenName} {d.familyName}</span>
                <span className="text-text-muted text-xs">{d.nationality} {d.code ? `· #${d.permanentNumber}` : ""}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoading && <LoadingSpinner message="Loading career data…" />}

      {careerData && !isLoading && (
        <>
          {/* Career summary boxes */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            <StatBox label="Seasons" value={careerData.career.seasons} />
            <StatBox label="Races" value={careerData.career.races} />
            <StatBox label="Wins" value={careerData.career.wins} />
            <StatBox label="Podiums" value={careerData.career.podiums} />
            <StatBox label="Poles" value={careerData.career.poles} />
            <StatBox label="Points" value={careerData.career.points} color="#27F4D2" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <StatBox label="Fastest Laps" value={careerData.career.fastest_laps} color="#ECC94B" />
            <StatBox label="DNFs" value={careerData.career.dnfs} color="#E53E3E" />
            <div className="bg-bg-tertiary rounded-lg p-3 text-center col-span-1">
              <p className="text-xl font-black" style={{ color: "#A0A0A0" }}>{careerData.career.career_span}</p>
              <p className="text-xs text-text-muted mt-0.5">Career Span</p>
            </div>
          </div>

          {/* Season-by-season chart */}
          {chartData.length > 1 && (
            <div className="bg-bg-secondary rounded-lg border border-border p-4">
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">
                Season-by-Season Performance
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                  <XAxis dataKey="season" tick={{ fontSize: 11, fill: "#666" }} interval="preserveStartEnd" />
                  <YAxis tick={{ fontSize: 11, fill: "#666" }} />
                  <Tooltip
                    contentStyle={{ background: "#1A1A1A", border: "1px solid #333", borderRadius: 8 }}
                    labelStyle={{ color: "#fff", fontWeight: 600 }}
                    itemStyle={{ fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#A0A0A0" }} />
                  <Line type="monotone" dataKey="wins" stroke="#E10600" strokeWidth={2} dot={false} name="Wins" />
                  <Line type="monotone" dataKey="podiums" stroke="#ECC94B" strokeWidth={2} dot={false} name="Podiums" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Season table */}
          <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">Season Breakdown</h3>
            </div>
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-bg-secondary">
                  <tr className="text-text-muted text-xs uppercase tracking-wider border-b border-border">
                    <th className="py-2 px-3 text-left">Season</th>
                    <th className="py-2 px-3 text-right">Races</th>
                    <th className="py-2 px-3 text-right">Wins</th>
                    <th className="py-2 px-3 text-right">Podiums</th>
                    <th className="py-2 px-3 text-right">Poles</th>
                    <th className="py-2 px-3 text-right">Points</th>
                    <th className="py-2 px-3 text-right hidden md:table-cell">DNFs</th>
                  </tr>
                </thead>
                <tbody>
                  {[...careerData.seasons].reverse().map((s) => (
                    <tr key={s.season} className="border-b border-border/30 hover:bg-bg-tertiary/50">
                      <td className="py-2 px-3 font-mono font-bold text-f1-red">{s.season}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{s.races}</td>
                      <td className="py-2 px-3 text-right tabular-nums font-bold">{s.wins || "–"}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{s.podiums || "–"}</td>
                      <td className="py-2 px-3 text-right tabular-nums">{s.poles || "–"}</td>
                      <td className="py-2 px-3 text-right tabular-nums font-mono">{s.points}</td>
                      <td className="py-2 px-3 text-right tabular-nums text-text-muted hidden md:table-cell">{s.dnfs || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!selected && !isLoading && (
        <div className="text-center py-12 text-text-muted">
          Search for a driver above to view their full career statistics
        </div>
      )}
    </div>
  );
}
