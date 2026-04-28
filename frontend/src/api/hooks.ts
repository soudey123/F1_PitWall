import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "./client";
import type {
  SessionResponse,
  LeaderboardResponse,
  PitStopsResponse,
  RaceControlResponse,
  DriverStandingsResponse,
  ConstructorStandingsResponse,
  UpcomingRacesResponse,
  PredictionResponse,
  PredictionWithLLMResponse,
  PredictorMode,
  WikiTeamsResponse,
  DriverCareerStats,
  ChampionsResponse,
  WinLeadersResponse,
  SeasonResponse,
  DriverCareerResponse,
  H2HResponse,
  DriverSearchResponse,
} from "../types/api";

export function useCurrentSession() {
  return useQuery({
    queryKey: ["session", "current"],
    queryFn: () => fetchApi<SessionResponse>("/session/current"),
    refetchInterval: 30_000,
    staleTime: 10_000,
  });
}

export function useLeaderboard(sessionKey: number | null | undefined, isLive: boolean) {
  return useQuery({
    queryKey: ["leaderboard", sessionKey],
    queryFn: () => fetchApi<LeaderboardResponse>(`/leaderboard?session_key=${sessionKey}`),
    enabled: !!sessionKey,
    refetchInterval: isLive ? 5_000 : false,
    staleTime: 4_000,
  });
}

export function usePitStops(sessionKey: number | null | undefined, isLive: boolean) {
  return useQuery({
    queryKey: ["pitstops", sessionKey],
    queryFn: () => fetchApi<PitStopsResponse>(`/pitstops?session_key=${sessionKey}`),
    enabled: !!sessionKey,
    refetchInterval: isLive ? 10_000 : false,
    staleTime: 8_000,
  });
}

export function useRaceControl(sessionKey: number | null | undefined, isLive: boolean) {
  return useQuery({
    queryKey: ["race-control", sessionKey],
    queryFn: () => fetchApi<RaceControlResponse>(`/race-control?session_key=${sessionKey}`),
    enabled: !!sessionKey,
    refetchInterval: isLive ? 5_000 : false,
    staleTime: 4_000,
  });
}

export function useDriverStandings(year: string = "current") {
  return useQuery({
    queryKey: ["standings", "drivers", year],
    queryFn: () => fetchApi<DriverStandingsResponse>(`/standings/drivers?year=${year}`),
    staleTime: 60_000,
  });
}

export function useConstructorStandings(year: string = "current") {
  return useQuery({
    queryKey: ["standings", "constructors", year],
    queryFn: () => fetchApi<ConstructorStandingsResponse>(`/standings/constructors?year=${year}`),
    staleTime: 60_000,
  });
}

export function useUpcomingRaces() {
  return useQuery({
    queryKey: ["predictor", "races"],
    queryFn: () => fetchApi<UpcomingRacesResponse>("/predictor/races"),
    staleTime: 300_000,
  });
}

export function usePrediction(
  circuitId: string | null,
  mode: PredictorMode = "ml",
  factors: string = "recent_form,championship_pts,circuit_history,constructor"
) {
  return useQuery<PredictionResponse | PredictionWithLLMResponse>({
    queryKey: ["predictor", "predict", circuitId, mode, factors],
    queryFn: (): Promise<PredictionResponse | PredictionWithLLMResponse> => {
      const url = `/predictor/predict?circuit_id=${circuitId}&mode=${mode}&factors=${encodeURIComponent(factors)}`;
      if (mode === "ml") {
        return fetchApi<PredictionResponse>(url);
      }
      return fetchApi<PredictionWithLLMResponse>(url);
    },
    enabled: !!circuitId,
    staleTime: 300_000,
  });
}

// Wiki hooks
export function useWikiTeams() {
  return useQuery({
    queryKey: ["wiki", "teams"],
    queryFn: () => fetchApi<WikiTeamsResponse>("/wiki/teams"),
    staleTime: 300_000,
  });
}

export function useDriverCareerStats(driverId: string | null) {
  return useQuery({
    queryKey: ["wiki", "driver", driverId],
    queryFn: () => fetchApi<DriverCareerStats>(`/wiki/driver/${driverId}`),
    enabled: !!driverId,
    staleTime: 300_000,
  });
}

// History hooks
export function useChampions() {
  return useQuery({
    queryKey: ["history", "champions"],
    queryFn: () => fetchApi<ChampionsResponse>("/history/champions"),
    staleTime: 600_000,
  });
}

export function useWinLeaders(limit = 25) {
  return useQuery({
    queryKey: ["history", "win-leaders", limit],
    queryFn: () => fetchApi<WinLeadersResponse>(`/history/alltime-wins?limit=${limit}`),
    staleTime: 600_000,
  });
}

export function useSeasonResults(year: number | null) {
  return useQuery({
    queryKey: ["history", "season", year],
    queryFn: () => fetchApi<SeasonResponse>(`/history/season/${year}`),
    enabled: !!year,
    staleTime: 300_000,
  });
}

export function useDriverCareer(driverId: string | null) {
  return useQuery({
    queryKey: ["history", "driver-career", driverId],
    queryFn: () => fetchApi<DriverCareerResponse>(`/history/driver/${driverId}/career`),
    enabled: !!driverId,
    staleTime: 300_000,
  });
}

export function useHeadToHead(driver1: string | null, driver2: string | null) {
  return useQuery({
    queryKey: ["history", "h2h", driver1, driver2],
    queryFn: () => fetchApi<H2HResponse>(`/history/head-to-head?driver1=${driver1}&driver2=${driver2}`),
    enabled: !!driver1 && !!driver2,
    staleTime: 300_000,
  });
}

export function useDriverSearch(q: string) {
  return useQuery({
    queryKey: ["history", "driver-search", q],
    queryFn: () => fetchApi<DriverSearchResponse>(`/history/drivers/search?q=${encodeURIComponent(q)}`),
    enabled: q.length >= 2,
    staleTime: 300_000,
  });
}
