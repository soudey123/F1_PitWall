import { useState } from "react";
import { useSeasonResults } from "../../api/hooks";
import LoadingSpinner from "../shared/LoadingSpinner";

export default function SeasonBrowser() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear - 1);

  const { data, isLoading } = useSeasonResults(year);
  const races = data?.races ?? [];

  const years = Array.from({ length: currentYear - 1949 }, (_, i) => currentYear - i);

  return (
    <div className="flex flex-col gap-4">
      {/* Year picker */}
      <div className="flex items-center gap-3">
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2 focus:outline-none focus:border-f1-red"
        >
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        {data?.driver_champion && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-text-muted">Driver WC:</span>
            <span className="font-bold text-f1-red">
              {(data.driver_champion as any)?.Driver?.givenName} {(data.driver_champion as any)?.Driver?.familyName}
            </span>
          </div>
        )}
        {data?.constructor_champion && (
          <div className="flex items-center gap-2 text-sm hidden md:flex">
            <span className="text-text-muted">Constructors WC:</span>
            <span className="font-bold text-f1-red">
              {(data.constructor_champion as any)?.Constructor?.name}
            </span>
          </div>
        )}
      </div>

      {isLoading && <LoadingSpinner message={`Loading ${year} season…`} />}

      {!isLoading && races.length > 0 && (
        <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider">
              {year} Season — {races.length} races
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-muted text-xs uppercase tracking-wider border-b border-border">
                  <th className="py-2 px-3 text-left w-10">Rnd</th>
                  <th className="py-2 px-3 text-left">Grand Prix</th>
                  <th className="py-2 px-3 text-left hidden sm:table-cell">Circuit</th>
                  <th className="py-2 px-3 text-left">Winner</th>
                  <th className="py-2 px-3 text-left hidden md:table-cell">Team</th>
                  <th className="py-2 px-3 text-right hidden lg:table-cell">Fastest Lap</th>
                </tr>
              </thead>
              <tbody>
                {races.map((race) => (
                  <tr key={race.round} className="border-b border-border/30 hover:bg-bg-tertiary/50">
                    <td className="py-2.5 px-3 font-mono text-text-muted">{race.round}</td>
                    <td className="py-2.5 px-3 font-semibold">{race.name?.replace(" Grand Prix", " GP")}</td>
                    <td className="py-2.5 px-3 text-text-secondary text-xs hidden sm:table-cell">
                      {race.country}
                    </td>
                    <td className="py-2.5 px-3">
                      {race.winner_name ? (
                        <span className="font-semibold">{race.winner_name}</span>
                      ) : (
                        <span className="text-text-muted">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-text-secondary text-xs hidden md:table-cell">
                      {race.winner_team}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-xs text-text-muted hidden lg:table-cell">
                      {race.fastest_lap ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
