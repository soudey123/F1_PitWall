import { useState } from "react";
import type { WikiTeam, WikiDriver } from "../../types/api";
import CarLivery from "./CarLivery";
import DriverProfile from "./DriverProfile";
import { CAR_IMAGES, DRIVER_PHOTOS } from "../../data/images";

interface Props {
  team: WikiTeam;
}


function initials(driver: WikiDriver): string {
  return `${driver.given_name[0] ?? ""}${driver.family_name[0] ?? ""}`.toUpperCase();
}

function DriverButton({
  driver,
  teamColor,
  onClick,
}: {
  driver: WikiDriver;
  teamColor: string;
  onClick: () => void;
}) {
  const [photoError, setPhotoError] = useState(false);
  const photoUrl = DRIVER_PHOTOS[driver.driver_id] ?? "";
  const showPhoto = photoUrl && !photoError;

  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-1 bg-bg-tertiary hover:bg-border rounded-lg px-3 py-2 transition-colors"
    >
      {/* Avatar */}
      {showPhoto ? (
        <img
          src={photoUrl}
          alt={`${driver.given_name} ${driver.family_name}`}
          onError={() => setPhotoError(true)}
          className="w-12 h-12 rounded-full object-cover object-top border-2"
          style={{ borderColor: teamColor }}
        />
      ) : (
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-bold border-2"
          style={{ backgroundColor: teamColor, borderColor: teamColor }}
        >
          {initials(driver)}
        </div>
      )}
      {/* Code + number */}
      <div className="text-center">
        <p className="text-xs font-bold leading-none">{driver.code}</p>
        <p className="text-xs text-text-muted leading-none mt-0.5">#{driver.permanent_number}</p>
      </div>
    </button>
  );
}

export default function TeamCard({ team }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const carSrc = CAR_IMAGES[team.id] ?? "";
  const showCarImg = carSrc && !imgError;

  return (
    <>
      <div
        className="bg-bg-secondary rounded-xl border border-border overflow-hidden cursor-pointer hover:border-opacity-60 transition-all"
        style={{ borderTopColor: team.color_primary, borderTopWidth: 3 }}
        onClick={() => setExpanded(!expanded)}
      >
        {/* Car image with 360° rotate on hover */}
        <div className="bg-bg-tertiary/60 px-4 pt-4 pb-2" style={{ perspective: "1200px" }}>
          {showCarImg ? (
            <div className="group relative overflow-hidden">
              <img
                src={carSrc}
                alt={`${team.name} car`}
                onError={() => setImgError(true)}
                className="w-full h-32 object-contain transition-transform duration-[1800ms] ease-in-out group-hover:[transform:rotateY(360deg)]"
              />
            </div>
          ) : (
            <CarLivery teamId={team.id} primary={team.color_primary} secondary={team.color_secondary} />
          )}
        </div>

        {/* Team header */}
        <div className="px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-bold text-base leading-tight">{team.name}</h2>
              <p className="text-text-secondary text-xs mt-0.5">{team.base}</p>
            </div>
            <a
              href={team.website}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-text-muted hover:text-white text-xs underline flex-shrink-0"
            >
              Website ↗
            </a>
          </div>

          {/* Drivers */}
          <div className="flex gap-2 mt-3">
            {team.drivers.map((d) => (
              <DriverButton
                key={d.driver_id}
                driver={d}
                teamColor={team.color_primary}
                onClick={() => {
                  setSelectedDriver(d.driver_id);
                  setExpanded(true);
                }}
              />
            ))}
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-border/50">
            {[
              { label: "Founded", value: team.founded },
              { label: "Engine", value: team.engine_supplier },
              { label: "Const. WC", value: team.constructor_championships },
              { label: "Driver WC", value: team.driver_championships },
            ].map(({ label, value }) => (
              <div key={label} className="text-center">
                <p className="text-lg font-bold tabular-nums" style={{ color: team.color_primary }}>
                  {value}
                </p>
                <p className="text-xs text-text-muted leading-tight">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Expanded detail */}
        {expanded && (
          <div
            className="px-4 pb-4 border-t border-border/50"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-3 text-sm">
              <div>
                <p className="text-text-muted text-xs">Team Principal</p>
                <p className="font-medium">{team.team_principal}</p>
              </div>
              <div>
                <p className="text-text-muted text-xs">Technical Director</p>
                <p className="font-medium">{team.technical_director}</p>
              </div>
            </div>

            {/* Driver profile cards */}
            <div className="mt-4 flex flex-col gap-3">
              {team.drivers.map((d) => (
                <DriverProfile
                  key={d.driver_id}
                  driver={d}
                  teamColor={team.color_primary}
                  isSelected={selectedDriver === d.driver_id}
                />
              ))}
            </div>
          </div>
        )}

        {/* Expand indicator */}
        <div className="px-4 pb-2 text-center">
          <span className="text-text-muted text-xs">{expanded ? "▲ less" : "▼ more"}</span>
        </div>
      </div>
    </>
  );
}
