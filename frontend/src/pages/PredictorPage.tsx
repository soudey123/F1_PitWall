import { useState } from "react";
import { useUpcomingRaces, usePrediction } from "../api/hooks";
import WinnerCard from "../components/predictor/WinnerCard";
import PredictedGrid from "../components/predictor/PredictedGrid";
import PodiumProbabilityBar from "../components/predictor/PodiumProbabilityBar";
import LoadingSpinner from "../components/shared/LoadingSpinner";
import ErrorFallback from "../components/shared/ErrorFallback";
import type { PredictorMode, LLMAnalysis, PredictionResponse } from "../types/api";

// ── Factor config ────────────────────────────────────────────────────────────

interface FactorDef {
  key: string;
  label: string;
  description: string;
}

const FACTOR_DEFS: FactorDef[] = [
  { key: "recent_form",       label: "Recent Form",          description: "Last 5 race finishes (weighted)" },
  { key: "championship_pts",  label: "Championship Points",  description: "Season points standing" },
  { key: "circuit_history",   label: "Circuit History",      description: "Historical wins at this track" },
  { key: "constructor",       label: "Constructor",          description: "Team performance at circuit type" },
  { key: "experience",        label: "Experience",           description: "Career seasons multiplier" },
  { key: "dnf_risk",          label: "DNF Risk",             description: "Reliability penalty" },
];

const DEFAULT_FACTORS: Record<string, boolean> = {
  recent_form: true,
  championship_pts: true,
  circuit_history: true,
  constructor: true,
  experience: false,
  dnf_risk: false,
};

function factorsToString(active: Record<string, boolean>): string {
  return Object.entries(active)
    .filter(([, on]) => on)
    .map(([k]) => k)
    .join(",");
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ConfidenceBadge({ confidence }: { confidence: "High" | "Medium" | "Low" }) {
  const colour =
    confidence === "High"
      ? "bg-green-500/20 text-green-400 border-green-500/40"
      : confidence === "Medium"
      ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/40"
      : "bg-red-500/20 text-red-400 border-red-500/40";
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${colour}`}>
      {confidence} Confidence
    </span>
  );
}

function AIAnalysisPanel({ llm }: { llm: LLMAnalysis }) {
  return (
    <div className="bg-bg-secondary rounded-lg border border-purple-500/30 p-4 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-base font-bold">AI Analysis</span>
        <ConfidenceBadge confidence={llm.confidence} />
        {llm.is_simulated && (
          <span className="text-xs text-text-muted bg-bg-tertiary border border-border rounded-full px-2 py-0.5">
            Simulated (no API key)
          </span>
        )}
      </div>

      {/* Predicted podium pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {(["P1", "P2", "P3"] as const).map((pos, i) => {
          const name = llm.top3[i] ?? "—";
          const colours = [
            "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
            "bg-slate-400/20 text-slate-300 border-slate-400/40",
            "bg-orange-500/20 text-orange-300 border-orange-500/40",
          ];
          return (
            <span
              key={pos}
              className={`text-xs font-semibold px-3 py-1 rounded-full border ${colours[i]}`}
            >
              {pos} {name}
            </span>
          );
        })}
      </div>

      {/* Narrative */}
      <p className="text-sm text-text-secondary italic leading-relaxed">
        {llm.analysis_narrative}
      </p>

      {/* Key factors */}
      <div>
        <p className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-1.5">
          Key Factors
        </p>
        <ul className="flex flex-col gap-1">
          {llm.key_factors.map((f, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-text-secondary">
              <span className="text-purple-400 mt-0.5 shrink-0">✦</span>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Upset risk */}
      <div className="flex items-start gap-2 bg-bg-tertiary rounded-md px-3 py-2 text-sm">
        <span className="shrink-0 mt-0.5">⚠️</span>
        <div>
          <span className="text-xs font-semibold text-text-muted uppercase tracking-wider block mb-0.5">
            Upset Risk
          </span>
          <span className="text-text-secondary">{llm.upset_risk}</span>
        </div>
      </div>
    </div>
  );
}

function MLResultsPanel({ prediction }: { prediction: PredictionResponse }) {
  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: insights sidebar */}
        <div className="lg:col-span-1">
          <WinnerCard
            winner={prediction.predicted_winner}
            tyre={prediction.tyre_strategy}
            upset={prediction.upset_alert}
            dnfFlags={prediction.dnf_flags}
          />
        </div>

        {/* Right: predicted grid + podium bars */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="bg-bg-secondary rounded-lg border border-border p-4">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">
              Predicted Top 10
            </h3>
            <PredictedGrid
              drivers={prediction.drivers}
              expectedCompounds={prediction.tyre_strategy.expected_compounds}
            />
          </div>

          <div className="bg-bg-secondary rounded-lg border border-border p-4">
            <h3 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-3">
              Podium Probability
            </h3>
            <PodiumProbabilityBar drivers={prediction.drivers} />
          </div>
        </div>
      </div>

      {/* Methodology note */}
      <div className="mt-4 p-3 bg-bg-secondary/50 rounded-lg border border-border/50">
        <p className="text-xs text-text-muted leading-relaxed">
          <span className="font-semibold text-text-secondary">Methodology: </span>
          {prediction.methodology_note}
        </p>
      </div>
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PredictorPage() {
  const { data: racesData, isLoading: racesLoading } = useUpcomingRaces();
  const [selectedCircuit, setSelectedCircuit] = useState<string | null>(null);
  const [mode, setMode] = useState<PredictorMode>("ml");
  const [activeFactors, setActiveFactors] = useState<Record<string, boolean>>(DEFAULT_FACTORS);
  const [showFactors, setShowFactors] = useState(false);

  const races = racesData?.upcoming ?? [];
  const effectiveCircuit = selectedCircuit ?? races[0]?.circuit_id ?? null;
  const factorsStr = factorsToString(activeFactors);

  const { data: rawData, isLoading: predLoading, error } = usePrediction(
    effectiveCircuit,
    mode,
    factorsStr
  );

  // Normalise response shape — backend may return {ml, llm} (compare mode) or a plain PredictionResponse
  const rawObj = rawData as Record<string, unknown> | undefined;
  const mlData: PredictionResponse | undefined =
    rawObj && "ml" in rawObj ? (rawObj.ml as PredictionResponse) : (rawData as PredictionResponse | undefined);
  const llmData: LLMAnalysis | undefined =
    rawObj && "llm" in rawObj ? (rawObj.llm as LLMAnalysis) : undefined;

  const selectedRace = races.find((r) => r.circuit_id === effectiveCircuit);

  function toggleFactor(key: string) {
    setActiveFactors((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // ── Algorithm toggle pills ───────────────────────────────────────────────
  const modeOptions: { value: PredictorMode; label: string; accent: string; activeClass: string }[] = [
    {
      value: "ml",
      label: "ML Model",
      accent: "blue",
      activeClass: "bg-blue-600 text-white border-blue-500",
    },
    {
      value: "llm",
      label: "AI Analysis",
      accent: "purple",
      activeClass: "bg-purple-600 text-white border-purple-500",
    },
    {
      value: "both",
      label: "Compare Both",
      accent: "gradient",
      activeClass: "bg-gradient-to-r from-blue-600 to-purple-600 text-white border-transparent",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold">Race Predictor</h1>
          <p className="text-text-secondary text-sm mt-1">
            AI-generated pre-race predictions — not guaranteed outcomes
          </p>
        </div>

        {/* Race selector */}
        {!racesLoading && races.length > 0 && (
          <select
            value={effectiveCircuit ?? ""}
            onChange={(e) => setSelectedCircuit(e.target.value)}
            className="bg-bg-tertiary text-white text-sm border border-border rounded-lg px-3 py-2 focus:outline-none focus:border-f1-red min-w-52"
          >
            {races.map((r) => (
              <option key={r.circuit_id} value={r.circuit_id}>
                R{r.round} — {r.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* ── Section A: Algorithm + Factor Controls ── */}
      <div className="bg-bg-secondary rounded-lg border border-border p-4 mb-4">
        {/* Algorithm toggle */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-xs font-semibold text-text-muted uppercase tracking-wider mr-1">
            Algorithm
          </span>
          {modeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setMode(opt.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold border transition-all duration-150 ${
                mode === opt.value
                  ? opt.activeClass
                  : "bg-bg-tertiary text-text-secondary border-border hover:border-text-muted"
              }`}
            >
              {opt.value === "ml" ? "🧮 " : opt.value === "llm" ? "🤖 " : "⚖️ "}
              {opt.label}
            </button>
          ))}

          {/* Factors toggle */}
          <button
            onClick={() => setShowFactors((p) => !p)}
            className={`ml-auto px-3 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150 ${
              showFactors
                ? "bg-f1-red/20 text-f1-red border-f1-red/40"
                : "bg-bg-tertiary text-text-secondary border-border hover:border-text-muted"
            }`}
          >
            ⚙ Factors
          </button>
        </div>

        {/* Factor toggles — collapsible */}
        {showFactors && (
          <div className="border-t border-border pt-3">
            <p className="text-xs text-text-muted mb-2">
              Toggle scoring factors — active factors are normalised to 100% weight.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FACTOR_DEFS.map((factor) => {
                const isOn = activeFactors[factor.key];
                return (
                  <button
                    key={factor.key}
                    onClick={() => toggleFactor(factor.key)}
                    className={`flex items-center gap-2 text-left px-3 py-2 rounded-lg border text-xs transition-all ${
                      isOn
                        ? "bg-blue-500/10 border-blue-500/40 text-blue-300"
                        : "bg-bg-tertiary border-border text-text-muted"
                    }`}
                  >
                    {/* Toggle pip */}
                    <span
                      className={`inline-block w-8 h-4 rounded-full flex-shrink-0 relative transition-colors ${
                        isOn ? "bg-blue-500" : "bg-bg-secondary border border-border"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                          isOn ? "translate-x-4" : "translate-x-0.5"
                        }`}
                      />
                    </span>
                    <span>
                      <span className="font-semibold block">{factor.label}</span>
                      <span className="text-text-muted">{factor.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Race header bar ── */}
      {selectedRace && (
        <div className="flex items-center gap-4 mb-5 p-4 bg-bg-secondary rounded-lg border border-border">
          <div>
            <p className="text-xs text-text-muted uppercase tracking-wider">Round {selectedRace.round}</p>
            <h2 className="text-lg font-bold">{selectedRace.name}</h2>
            <p className="text-text-secondary text-sm">
              {selectedRace.circuit_name} · {selectedRace.country} ·{" "}
              {new Date(selectedRace.date).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          {mlData?.race.circuit_type && (
            <span className="ml-auto px-3 py-1 bg-bg-tertiary rounded-full text-xs font-semibold text-text-secondary uppercase tracking-wider">
              {mlData.race.circuit_type.replace(/_/g, " ")}
            </span>
          )}
        </div>
      )}

      {/* ── Loading / error states ── */}
      {(predLoading || racesLoading) && (
        <LoadingSpinner message="Generating race prediction..." />
      )}
      {error && <ErrorFallback message="Failed to generate prediction" />}

      {/* ── Section B + C: Results ── */}
      {!predLoading && mlData && (
        <>
          {(rawData as { is_stale?: boolean })?.is_stale && (
            <div className="text-center text-xs text-sc-yellow bg-sc-yellow/10 rounded py-1 mb-3">
              Showing cached prediction
            </div>
          )}

          {/* mode = "both": side-by-side compare */}
          {mode === "both" && llmData ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                {/* ML column */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-base font-bold">🧮 ML Model</span>
                    <span className="text-xs text-text-muted bg-blue-500/10 border border-blue-500/30 rounded-full px-2 py-0.5 text-blue-400">
                      Weighted Scoring
                    </span>
                  </div>
                  <MLResultsPanel prediction={mlData} />
                </div>

                {/* AI column */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-base font-bold">🤖 AI Analysis</span>
                    <span className="text-xs text-text-muted bg-purple-500/10 border border-purple-500/30 rounded-full px-2 py-0.5 text-purple-400">
                      Claude Haiku
                    </span>
                  </div>
                  <AIAnalysisPanel llm={llmData} />
                </div>
              </div>

              {/* "Which was right?" placeholder */}
              <div className="mt-4 text-center">
                <button
                  onClick={() => console.log("Which was right? — comparison feature coming soon")}
                  className="text-xs text-text-muted border border-border rounded-full px-4 py-1.5 hover:border-text-secondary transition-colors"
                >
                  Which was right? (post-race comparison — coming soon)
                </button>
              </div>
            </>
          ) : (
            <>
              {/* ML results — always shown */}
              <MLResultsPanel prediction={mlData} />

              {/* Section C: AI panel — shown for llm mode */}
              {mode === "llm" && llmData && (
                <div className="mt-6">
                  <AIAnalysisPanel llm={llmData} />
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
