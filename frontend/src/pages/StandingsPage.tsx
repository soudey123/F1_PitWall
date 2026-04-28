import { useState } from "react";
import { useDriverStandings, useConstructorStandings } from "../api/hooks";
import DriverStandingsTable from "../components/standings/DriverStandingsTable";
import ConstructorStandingsTable from "../components/standings/ConstructorStandingsTable";
import LoadingSpinner from "../components/shared/LoadingSpinner";
import ErrorFallback from "../components/shared/ErrorFallback";

type Tab = "drivers" | "constructors";

export default function StandingsPage() {
  const [tab, setTab] = useState<Tab>("drivers");
  const [year, setYear] = useState("current");

  const { data: driverData, isLoading: driversLoading, error: driversError } = useDriverStandings(year);
  const { data: constructorData, isLoading: constructorsLoading, error: constructorsError } = useConstructorStandings(year);

  const isLoading = tab === "drivers" ? driversLoading : constructorsLoading;
  const error = tab === "drivers" ? driversError : constructorsError;
  const season = (tab === "drivers" ? driverData?.season : constructorData?.season) ?? "2025";
  const roundsCompleted = (tab === "drivers" ? driverData?.rounds_completed : constructorData?.rounds_completed) ?? [];

  // Generate year options from 2024 down to 1950
  const yearOptions = ["current", ...Array.from({ length: 75 }, (_, i) => String(2025 - i))];

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold">Championship Standings</h1>
          <p className="text-text-secondary text-sm mt-1">
            {year === "current" ? season : year} Season
            {roundsCompleted.length > 0 && (
              <span className="text-text-muted">
                {" "}
                — {roundsCompleted.length} race{roundsCompleted.length !== 1 ? "s" : ""} completed
              </span>
            )}
          </p>
        </div>

        {/* Year selector */}
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2 focus:outline-none focus:border-f1-red"
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y === "current" ? "Current Season" : y}
            </option>
          ))}
        </select>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-bg-secondary rounded-lg p-1 mb-5 w-fit">
        <button
          onClick={() => setTab("drivers")}
          className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors ${
            tab === "drivers"
              ? "bg-f1-red text-white"
              : "text-text-secondary hover:text-white hover:bg-bg-tertiary"
          }`}
        >
          Drivers
        </button>
        <button
          onClick={() => setTab("constructors")}
          className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors ${
            tab === "constructors"
              ? "bg-f1-red text-white"
              : "text-text-secondary hover:text-white hover:bg-bg-tertiary"
          }`}
        >
          Constructors
        </button>
      </div>

      {/* Content */}
      {isLoading && <LoadingSpinner message="Loading standings..." />}
      {error && <ErrorFallback message="Failed to load standings data" />}

      {!isLoading && !error && (
        <div className="bg-bg-secondary rounded-lg border border-border overflow-hidden">
          {tab === "drivers" && driverData?.standings && (
            <DriverStandingsTable standings={driverData.standings} />
          )}
          {tab === "constructors" && constructorData?.standings && (
            <ConstructorStandingsTable standings={constructorData.standings} />
          )}
        </div>
      )}
    </div>
  );
}
