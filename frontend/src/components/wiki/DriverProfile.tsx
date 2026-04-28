import type { WikiDriver } from "../../types/api";
import { useDriverCareerStats } from "../../api/hooks";

interface Props {
  driver: WikiDriver;
  teamColor: string;
  isSelected?: boolean;
}

export default function DriverProfile({ driver, teamColor, isSelected }: Props) {
  const { data: stats } = useDriverCareerStats(isSelected ? driver.driver_id : null);

  const dob = driver.date_of_birth
    ? new Date(driver.date_of_birth).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;

  return (
    <div
      className="rounded-lg border border-border overflow-hidden"
      style={{ borderLeftColor: teamColor, borderLeftWidth: 3 }}
    >
      <div className="bg-bg-tertiary/40 px-3 py-2.5 flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-black flex-shrink-0"
          style={{ backgroundColor: teamColor + "33", color: teamColor }}
        >
          {driver.permanent_number ?? driver.code[0]}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm">
            {driver.given_name} <span className="uppercase">{driver.family_name}</span>
          </p>
          <p className="text-text-muted text-xs">{driver.nationality}</p>
        </div>
        {dob && <p className="text-text-muted text-xs hidden sm:block">{dob}</p>}
      </div>

      {isSelected && stats && (
        <div className="px-3 py-2.5 grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[
            { label: "Races", value: stats.races },
            { label: "Wins", value: stats.wins },
            { label: "Podiums", value: stats.podiums },
            { label: "Poles", value: stats.poles },
            { label: "Fastest Laps", value: stats.fastest_laps },
            { label: "DNFs", value: stats.dnfs },
          ].map(({ label, value }) => (
            <div key={label} className="text-center py-1">
              <p className="text-base font-bold tabular-nums" style={{ color: teamColor }}>
                {value}
              </p>
              <p className="text-xs text-text-muted leading-tight">{label}</p>
            </div>
          ))}
          <div className="col-span-3 sm:col-span-6 text-xs text-text-muted mt-1">
            Career span: <span className="text-white font-medium">{stats.career_span}</span>
            {stats.teams.length > 0 && (
              <> · Teams: <span className="text-white">{stats.teams.join(", ")}</span></>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
