import type { PredictedWinner, TyreStrategy, UpsetAlert, DnfFlag } from "../../types/api";
import { getTeamColor } from "../../utils/teamColors";
import TyreBadge from "../live/TyreBadge";

interface Props {
  winner: PredictedWinner;
  tyre: TyreStrategy;
  upset: UpsetAlert | null;
  dnfFlags: DnfFlag[];
}

export default function WinnerCard({ winner, tyre, upset, dnfFlags }: Props) {
  const color = getTeamColor(winner.team_name);

  return (
    <div className="flex flex-col gap-3">
      {/* Predicted winner */}
      <div
        className="rounded-xl border border-border overflow-hidden"
        style={{ borderTopColor: color, borderTopWidth: 3 }}
      >
        <div className="bg-bg-secondary px-4 py-3">
          <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
            🏆 Predicted Winner
          </p>
          <div className="flex items-center gap-3">
            <div
              className="w-1.5 rounded-full self-stretch"
              style={{ backgroundColor: color }}
            />
            <div>
              <p className="text-xl font-bold">
                {winner.given_name}{" "}
                <span className="uppercase">{winner.family_name}</span>
              </p>
              <p className="text-text-secondary text-sm">{winner.team_name}</p>
            </div>
            <span
              className="ml-auto text-2xl font-black tabular-nums"
              style={{ color }}
            >
              {winner.win_probability}%
            </span>
          </div>
        </div>
        <div className="bg-bg-tertiary/40 px-4 py-3 flex flex-col gap-1.5">
          {winner.reasoning.map((r, i) => (
            <p key={i} className="text-sm text-text-secondary flex gap-2">
              <span className="text-f1-red mt-0.5">•</span>
              {r}
            </p>
          ))}
        </div>
      </div>

      {/* Tyre strategy */}
      <div className="bg-bg-secondary rounded-lg border border-border px-4 py-3">
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">
          🔧 Tyre Strategy
        </p>
        <div className="flex items-center gap-3 mb-2">
          <span className="font-bold text-white">{tyre.recommendation.toUpperCase()}</span>
          <div className="flex gap-1">
            {tyre.expected_compounds.map((c) => (
              <TyreBadge key={c} compound={c} />
            ))}
          </div>
        </div>
        <p className="text-sm text-text-secondary">{tyre.note}</p>
      </div>

      {/* Upset alert */}
      {upset && (
        <div className="bg-yellow-flag/10 border border-yellow-flag/30 rounded-lg px-4 py-3">
          <p className="text-xs font-semibold text-yellow-flag uppercase tracking-wider mb-1.5">
            ⚡ Upset Alert
          </p>
          <p className="text-sm font-semibold">
            {upset.code} ({upset.team_name}) — P{upset.predicted_position}
          </p>
          <p className="text-sm text-text-secondary mt-1">{upset.reason}</p>
        </div>
      )}

      {/* DNF risk flags */}
      {dnfFlags.length > 0 && (
        <div className="bg-red-flag/10 border border-red-flag/30 rounded-lg px-4 py-3">
          <p className="text-xs font-semibold text-red-flag uppercase tracking-wider mb-2">
            ⚠ DNF Risk
          </p>
          <div className="flex flex-col gap-1">
            {dnfFlags.map((f) => (
              <div key={f.driver_id} className="flex items-center justify-between text-sm">
                <span>
                  <span className="font-semibold">{f.code}</span>
                  <span className="text-text-muted ml-2">{f.team_name}</span>
                </span>
                <span className="font-mono text-red-400">{f.dnf_risk}% risk</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
