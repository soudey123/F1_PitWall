import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { useChampions } from "../../api/hooks";
import LoadingSpinner from "../shared/LoadingSpinner";

const NATIONALITY_COLORS: Record<string, string> = {
  British: "#00247D", German: "#000000", Brazilian: "#009C3B", Finnish: "#003580",
  French: "#002395", Austrian: "#ED2939", Australian: "#00008B", Italian: "#009246",
  Canadian: "#FF0000", Dutch: "#FF4F00", Spanish: "#AA151B", Argentinian: "#74ACDF",
  South_African: "#007A4D", American: "#B22234", Swiss: "#FF0000",
};

function getColor(nationality: string): string {
  const key = nationality.replace(" ", "_");
  return NATIONALITY_COLORS[key] ?? "#E10600";
}

export default function ChampionshipHistory() {
  const { data, isLoading } = useChampions();
  const [view, setView] = useState<"table" | "chart">("table");
  const [search, setSearch] = useState("");

  const champions = data?.champions ?? [];

  // Aggregate wins per driver for chart
  const driverWins = useMemo(() => {
    const map: Record<string, { name: string; titles: number; nationality: string }> = {};
    for (const c of champions) {
      const key = c.driver_id;
      if (!map[key]) map[key] = { name: `${c.given_name} ${c.family_name}`, titles: 0, nationality: c.nationality };
      map[key].titles++;
    }
    return Object.values(map).sort((a, b) => b.titles - a.titles).slice(0, 20);
  }, [champions]);

  const filtered = champions.filter((c) => {
    const q = search.toLowerCase();
    return !q || c.given_name.toLowerCase().includes(q) || c.family_name.toLowerCase().includes(q)
      || c.team.toLowerCase().includes(q) || c.season.includes(q);
  }).reverse(); // most recent first

  if (isLoading) return <LoadingSpinner message="Loading 75 years of champions…" />;

  return (
    <div className="flex flex-col gap-5">
      {/* Multi-title chart */}
      <div className="bg-bg-secondary rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">
          Most World Championship Titles
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={driverWins} margin={{ top: 0, right: 10, left: -20, bottom: 40 }}>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 10, fill: "#666" }}
              angle={-45}
              textAnchor="end"
              interval={0}
            />
            <YAxis tick={{ fontSize: 11, fill: "#666" }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "#1A1A1A", border: "1px solid #333", borderRadius: 8 }}
              labelStyle={{ color: "#fff", fontWeight: 600 }}
              itemStyle={{ color: "#A0A0A0" }}
              formatter={(v) => { const n = Number(v); return [`${n} title${n !== 1 ? "s" : ""}`, "Championships"]; }}
            />
            <Bar dataKey="titles" radius={[3, 3, 0, 0]}>
              {driverWins.map((entry, i) => (
                <Cell key={i} fill={getColor(entry.nationality)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table / list toggle */}
      <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">
            All Champions ({champions.length} seasons)
          </h3>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Filter…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-bg-tertiary text-white text-xs border border-border rounded px-2 py-1 w-28 focus:outline-none focus:border-f1-red"
            />
            <div className="flex gap-1">
              {(["table", "chart"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-2.5 py-1 text-xs rounded transition-colors ${view === v ? "bg-f1-red text-white" : "bg-bg-tertiary text-text-secondary"}`}
                >
                  {v === "table" ? "📋" : "📊"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-bg-secondary">
              <tr className="text-text-muted text-xs uppercase tracking-wider border-b border-border">
                <th className="py-2 px-3 text-left">Year</th>
                <th className="py-2 px-3 text-left">Champion</th>
                <th className="py-2 px-3 text-left hidden sm:table-cell">Team</th>
                <th className="py-2 px-3 text-right hidden md:table-cell">Points</th>
                <th className="py-2 px-3 text-right">Wins</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.season} className="border-b border-border/30 hover:bg-bg-tertiary/50 transition-colors">
                  <td className="py-2 px-3 font-mono font-bold text-f1-red">{c.season}</td>
                  <td className="py-2 px-3 font-semibold">
                    {c.given_name} {c.family_name}
                    <span className="text-text-muted text-xs ml-1">({c.nationality})</span>
                  </td>
                  <td className="py-2 px-3 text-text-secondary hidden sm:table-cell">{c.team}</td>
                  <td className="py-2 px-3 text-right font-mono hidden md:table-cell">{c.points}</td>
                  <td className="py-2 px-3 text-right font-mono">{c.wins}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
