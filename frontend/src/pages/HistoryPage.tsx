import { useState } from "react";
import AllTimeWins from "../components/history/AllTimeWins";
import ChampionshipHistory from "../components/history/ChampionshipHistory";
import SeasonBrowser from "../components/history/SeasonBrowser";
import DriverCareerView from "../components/history/DriverCareerView";
import HeadToHead from "../components/history/HeadToHead";

type Tab = "champions" | "wins" | "season" | "career" | "h2h";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "champions", label: "Champions", icon: "🏆" },
  { id: "wins",      label: "All-Time Wins", icon: "🥇" },
  { id: "season",    label: "Season Browser", icon: "📅" },
  { id: "career",    label: "Driver Career", icon: "👤" },
  { id: "h2h",       label: "Head-to-Head", icon: "⚔️" },
];

export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>("champions");

  return (
    <div className="max-w-5xl mx-auto px-4 py-4">
      <div className="mb-5">
        <h1 className="text-2xl font-bold">Historical Data</h1>
        <p className="text-text-secondary text-sm mt-1">
          F1 records from the 1950 World Championship to present
        </p>
      </div>

      {/* Tab bar — scrollable on mobile */}
      <div className="flex gap-1 overflow-x-auto pb-1 mb-5 scrollbar-hide">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap transition-colors flex-shrink-0 ${
              tab === t.id
                ? "bg-f1-red text-white"
                : "bg-bg-secondary text-text-secondary hover:text-white hover:bg-bg-tertiary"
            }`}
          >
            <span>{t.icon}</span> {t.label}
          </button>
        ))}
      </div>

      {tab === "champions" && <ChampionshipHistory />}
      {tab === "wins"      && <AllTimeWins />}
      {tab === "season"    && <SeasonBrowser />}
      {tab === "career"    && <DriverCareerView />}
      {tab === "h2h"       && <HeadToHead />}
    </div>
  );
}
