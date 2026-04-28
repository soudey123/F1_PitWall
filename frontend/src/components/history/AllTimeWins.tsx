import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, LabelList } from "recharts";
import { useWinLeaders } from "../../api/hooks";
import LoadingSpinner from "../shared/LoadingSpinner";

const NAT_COLORS: Record<string, string> = {
  British: "#3B82F6", German: "#6B7280", Brazilian: "#22C55E", Finnish: "#0EA5E9",
  French: "#8B5CF6", Austrian: "#EF4444", Australian: "#F59E0B", Italian: "#10B981",
  Dutch: "#FF4F00", Spanish: "#E11D48", Argentinian: "#38BDF8",
};

function col(nationality: string) {
  return NAT_COLORS[nationality] ?? "#E10600";
}

export default function AllTimeWins() {
  const { data, isLoading } = useWinLeaders(25);
  const leaders = data?.leaders ?? [];

  if (isLoading) return <LoadingSpinner message="Aggregating 75 years of race wins…" />;

  // Chart uses top 20, table uses all 25
  const chartData = leaders.slice(0, 20).map((l) => ({
    name: l.code || l.family_name,
    fullName: `${l.given_name} ${l.family_name}`,
    wins: l.wins,
    nationality: l.nationality,
  }));

  return (
    <div className="flex flex-col gap-5">
      {/* Bar chart */}
      <div className="bg-bg-secondary rounded-lg border border-border p-4">
        <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-4">
          All-Time Race Win Leaders (Top 20)
        </h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 20, right: 10, left: -20, bottom: 40 }}>
            <XAxis
              dataKey="name"
              tick={{ fontSize: 11, fill: "#888" }}
              angle={-45}
              textAnchor="end"
              interval={0}
            />
            <YAxis tick={{ fontSize: 11, fill: "#666" }} />
            <Tooltip
              contentStyle={{ background: "#1A1A1A", border: "1px solid #333", borderRadius: 8 }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ""}
              formatter={(v) => [`${Number(v)} wins`, ""]}
              itemStyle={{ color: "#fff" }}
            />
            <Bar dataKey="wins" radius={[4, 4, 0, 0]}>
              <LabelList dataKey="wins" position="top" style={{ fontSize: 10, fill: "#aaa" }} />
              {chartData.map((entry, i) => (
                <Cell key={i} fill={col(entry.nationality)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <p className="text-xs text-text-muted text-center mt-1">Colour = nationality</p>
      </div>

      {/* Table */}
      <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
        <div className="px-4 py-3 border-b border-border">
          <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">
            Top 25 All-Time Winners
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-muted text-xs uppercase tracking-wider border-b border-border">
                <th className="py-2 px-3 text-left w-10">Rank</th>
                <th className="py-2 px-3 text-left">Driver</th>
                <th className="py-2 px-3 text-left hidden sm:table-cell">Nationality</th>
                <th className="py-2 px-3 text-right">Wins</th>
                <th className="py-2 px-3 text-right hidden md:table-cell">Active</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map((l, i) => (
                <tr key={l.driver_id} className="border-b border-border/30 hover:bg-bg-tertiary/50">
                  <td className="py-2.5 px-3 font-bold tabular-nums text-text-muted">{i + 1}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-1 h-6 rounded-full flex-shrink-0"
                        style={{ backgroundColor: col(l.nationality) }}
                      />
                      <span className="font-semibold">
                        {l.given_name} {l.family_name}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-text-secondary hidden sm:table-cell">{l.nationality}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{l.wins}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-text-muted text-xs hidden md:table-cell">
                    {l.first_win_season}–{l.last_win_season}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
