import { useCurrentSession, useLeaderboard, usePitStops, useRaceControl } from "../api/hooks";
import SessionStatus from "../components/live/SessionStatus";
import Leaderboard from "../components/live/Leaderboard";
import PitStopTracker from "../components/live/PitStopTracker";
import RaceControlBanner from "../components/live/RaceControlBanner";
import LoadingSpinner from "../components/shared/LoadingSpinner";
import ErrorFallback from "../components/shared/ErrorFallback";

export default function LivePage() {
  const { data: session, isLoading: sessionLoading, error: sessionError } = useCurrentSession();
  const isLive = session?.status === "active";
  const sessionKey = session?.session_key;

  const { data: leaderboard } = useLeaderboard(sessionKey, isLive);
  const { data: pitStops } = usePitStops(sessionKey, isLive);
  const { data: raceControl } = useRaceControl(sessionKey, isLive);

  if (sessionLoading) return <LoadingSpinner message="Connecting to race control..." />;
  if (sessionError || !session) return <ErrorFallback message="Unable to connect to race data" />;

  const latestMessage = raceControl?.messages?.length
    ? raceControl.messages[raceControl.messages.length - 1]?.message
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <SessionStatus session={session} />

      <RaceControlBanner
        activeFlag={raceControl?.active_flag ?? null}
        message={latestMessage}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Leaderboard - main content */}
        <div className="lg:col-span-2">
          {leaderboard?.entries?.length ? (
            <Leaderboard
              entries={leaderboard.entries}
              isStale={leaderboard.is_stale}
            />
          ) : (
            <div className="text-center py-12 text-text-muted">
              {isLive ? "Waiting for position data..." : "No live session data available"}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4">
          <PitStopTracker stops={pitStops?.stops ?? []} />
        </div>
      </div>
    </div>
  );
}
