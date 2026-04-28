import type { SessionResponse } from "../../types/api";
import CountdownTimer from "./CountdownTimer";

interface Props {
  session: SessionResponse;
}

export default function SessionStatus({ session }: Props) {
  const isLive = session.status === "active";

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
      <div className="flex items-center gap-3">
        {isLive ? (
          <span className="flex items-center gap-2 px-3 py-1 bg-f1-red/20 border border-f1-red/40 rounded-full text-sm font-semibold text-f1-red">
            <span className="w-2.5 h-2.5 rounded-full bg-f1-red animate-pulse-live" />
            LIVE
          </span>
        ) : (
          <span className="px-3 py-1 bg-bg-tertiary rounded-full text-sm font-medium text-text-secondary">
            {session.status === "upcoming" ? "UPCOMING" : "FINISHED"}
          </span>
        )}
        <div>
          <h1 className="text-lg sm:text-xl font-bold leading-tight">
            {session.meeting_name || "Formula 1"}
          </h1>
          <p className="text-text-secondary text-sm">
            {session.session_name}
            {session.circuit_short_name && ` — ${session.circuit_short_name}`}
          </p>
        </div>
      </div>

      {!isLive && session.next_session && (
        <CountdownTimer nextSession={session.next_session} />
      )}
    </div>
  );
}
