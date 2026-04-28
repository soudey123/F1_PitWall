import { useState, useMemo } from "react";
import { useWikiTeams } from "../api/hooks";
import TeamCard from "../components/wiki/TeamCard";
import LoadingSpinner from "../components/shared/LoadingSpinner";
import ErrorFallback from "../components/shared/ErrorFallback";

export default function WikiPage() {
  const { data, isLoading, error } = useWikiTeams();
  const [search, setSearch] = useState("");

  const teams = data?.teams ?? [];

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return teams;
    return teams.filter((t) =>
      t.name.toLowerCase().includes(q) ||
      t.short_name.toLowerCase().includes(q) ||
      t.drivers.some(
        (d) =>
          d.given_name.toLowerCase().includes(q) ||
          d.family_name.toLowerCase().includes(q) ||
          d.code.toLowerCase().includes(q)
      )
    );
  }, [teams, search]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold">Team & Driver Wiki</h1>
          <p className="text-text-secondary text-sm mt-1">
            2026 season — all 10 constructors &amp; current driver roster
          </p>
        </div>
        <input
          type="text"
          placeholder="Search team or driver…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2 w-full sm:w-60 focus:outline-none focus:border-f1-red placeholder:text-text-muted"
        />
      </div>

      {isLoading && <LoadingSpinner message="Loading team data…" />}
      {error && <ErrorFallback message="Failed to load wiki data" />}

      {!isLoading && !error && (
        <>
          {filtered.length === 0 && (
            <p className="text-center text-text-muted py-12">No teams or drivers match "{search}"</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
