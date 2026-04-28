export interface NextSession {
  name: string;
  start_time: string;
  meeting_name: string;
  circuit_name?: string;
}

export interface SessionResponse {
  session_key: number | null;
  session_name: string;
  session_type: string;
  status: "active" | "finished" | "upcoming" | "unknown" | "unavailable";
  meeting_name: string;
  circuit_short_name: string;
  country_name: string;
  date_start: string | null;
  date_end: string | null;
  next_session: NextSession | null;
  is_stale: boolean;
}

export interface LeaderboardEntry {
  position: number;
  driver_number: number;
  driver_name: string;
  full_name: string;
  team_name: string;
  team_colour: string;
  headshot_url: string | null;
  country_code: string;
  gap_to_leader: number | string | null;
  interval: number | string | null;
  last_lap_time: number | null;
  lap_number: number | null;
  tyre_compound: string | null;
  tyre_age: number | null;
  is_pit_out: boolean;
}

export interface LeaderboardResponse {
  session_key: number;
  entries: LeaderboardEntry[];
  is_stale: boolean;
}

export interface PitStop {
  driver_number: number;
  driver_name: string;
  team_colour: string;
  lap_number: number;
  stop_duration: number | null;
  compound_in: string | null;
  compound_out: string | null;
}

export interface PitStopsResponse {
  session_key: number;
  stops: PitStop[];
  is_stale: boolean;
}

export interface RaceControlMessage {
  date: string | null;
  category: string | null;
  flag: string | null;
  message: string | null;
  lap_number: number | null;
  scope: string | null;
  sector: number | null;
}

export interface RaceControlResponse {
  session_key: number;
  active_flag: string | null;
  messages: RaceControlMessage[];
  is_stale: boolean;
}

// Standings types

export interface PointsProgression {
  round: number;
  race: string;
  points: number;
  cumulative: number;
}

export interface DriverStanding {
  position: number;
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  nationality: string;
  permanent_number: string | null;
  points: number;
  wins: number;
  team_name: string;
  team_id: string;
  progression: PointsProgression[];
}

export interface RoundInfo {
  round: number;
  name: string;
}

export interface DriverStandingsResponse {
  season: string;
  rounds_completed: RoundInfo[];
  standings: DriverStanding[];
  is_stale?: boolean;
}

export interface ConstructorStanding {
  position: number;
  constructor_id: string;
  name: string;
  nationality: string;
  points: number;
  wins: number;
  progression: PointsProgression[];
}

export interface ConstructorStandingsResponse {
  season: string;
  rounds_completed: RoundInfo[];
  standings: ConstructorStanding[];
  is_stale?: boolean;
}

// Predictor types

export interface UpcomingRace {
  round: string;
  name: string;
  circuit_id: string;
  circuit_name: string;
  country: string;
  date: string;
}

export interface UpcomingRacesResponse {
  upcoming: UpcomingRace[];
}

export interface PredictedDriver {
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  team_name: string;
  constructor_id: string;
  points: number;
  championship_position: number;
  form_score: number;
  circuit_score: number;
  championship_score: number;
  dnf_risk: number;
  predicted_position: number;
  win_probability: number;
  podium_probability: number;
  confidence: number;
}

export interface PredictedWinner {
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  team_name: string;
  win_probability: number;
  reasoning: string[];
}

export interface UpsetAlert {
  driver_id: string;
  code: string;
  team_name: string;
  predicted_position: number;
  reason: string;
}

export interface DnfFlag {
  driver_id: string;
  code: string;
  dnf_risk: number;
  team_name: string;
}

export interface TyreStrategy {
  recommendation: string;
  note: string;
  expected_compounds: string[];
}

export interface PredictorFactors {
  recent_form: boolean;
  championship_pts: boolean;
  circuit_history: boolean;
  constructor: boolean;
  experience: boolean;
  dnf_risk: boolean;
}

export type PredictorMode = "ml" | "llm" | "both";

export interface LLMAnalysis {
  winner_prediction: string;
  top3: string[];
  analysis_narrative: string;
  key_factors: string[];
  upset_risk: string;
  confidence: "High" | "Medium" | "Low";
  is_simulated?: boolean;
}

export interface PredictionResponse {
  race: {
    round: string;
    name: string;
    circuit_id: string;
    circuit_name: string;
    circuit_type: string;
    date: string;
    country: string;
  };
  predicted_winner: PredictedWinner;
  drivers: PredictedDriver[];
  upset_alert: UpsetAlert | null;
  dnf_flags: DnfFlag[];
  tyre_strategy: TyreStrategy;
  methodology_note: string;
  is_stale?: boolean;
  error?: string;
}

export interface PredictionWithLLMResponse {
  ml: PredictionResponse;
  llm: LLMAnalysis;
  mode: "llm" | "both";
  is_stale?: boolean;
}

// Wiki types
export interface WikiDriver {
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  nationality: string;
  permanent_number: string | null;
  date_of_birth: string | null;
  url: string;
}

export interface WikiTeam {
  id: string;
  name: string;
  short_name: string;
  color_primary: string;
  color_secondary: string;
  constructor_id: string;
  team_principal: string;
  technical_director: string;
  engine_supplier: string;
  base: string;
  founded: number;
  constructor_championships: number;
  driver_championships: number;
  website: string;
  drivers: WikiDriver[];
}

export interface WikiTeamsResponse {
  teams: WikiTeam[];
}

export interface DriverCareerStats {
  driver_id: string;
  races: number;
  wins: number;
  podiums: number;
  poles: number;
  fastest_laps: number;
  dnfs: number;
  teams: string[];
  career_span: string;
}

// History types
export interface Champion {
  season: string;
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  nationality: string;
  team: string;
  points: number;
  wins: number;
}

export interface ChampionsResponse {
  champions: Champion[];
  total: number;
}

export interface WinLeader {
  driver_id: string;
  code: string;
  given_name: string;
  family_name: string;
  nationality: string;
  wins: number;
  first_win_season: string;
  last_win_season: string;
}

export interface WinLeadersResponse {
  leaders: WinLeader[];
  total_drivers: number;
}

export interface SeasonRace {
  round: string;
  name: string;
  circuit: string;
  country: string;
  date: string;
  winner_code: string | null;
  winner_name: string | null;
  winner_team: string | null;
  fastest_lap: string | null;
}

export interface SeasonResponse {
  year: number;
  races: SeasonRace[];
  driver_champion: Record<string, unknown> | null;
  constructor_champion: Record<string, unknown> | null;
}

export interface CareerSeason {
  season: string;
  races: number;
  wins: number;
  podiums: number;
  poles: number;
  points: number;
  dnfs: number;
  teams: string[];
}

export interface DriverCareerResponse {
  driver_id: string;
  career: {
    seasons: number;
    races: number;
    wins: number;
    podiums: number;
    poles: number;
    fastest_laps: number;
    dnfs: number;
    points: number;
    career_span: string;
  };
  seasons: CareerSeason[];
}

export interface H2HStats {
  id: string;
  races: number;
  seasons: string[];
  wins: number;
  podiums: number;
  poles: number;
  fastest_laps: number;
  dnfs: number;
  points: number;
}

export interface H2HResponse {
  driver1: H2HStats;
  driver2: H2HStats;
}

export interface DriverSearchResult {
  driverId: string;
  code?: string;
  givenName: string;
  familyName: string;
  nationality: string;
  permanentNumber?: string;
}

export interface DriverSearchResponse {
  drivers: DriverSearchResult[];
}
