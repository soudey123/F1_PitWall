import { Routes, Route } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import HomePage from "./pages/HomePage";
import LivePage from "./pages/LivePage";
import StandingsPage from "./pages/StandingsPage";
import PredictorPage from "./pages/PredictorPage";
import WikiPage from "./pages/WikiPage";
import HistoryPage from "./pages/HistoryPage";
import SimulationPage from "./pages/SimulationPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/live" element={<LivePage />} />
        <Route path="/standings" element={<StandingsPage />} />
        <Route path="/predictor" element={<PredictorPage />} />
        <Route path="/wiki" element={<WikiPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/simulation" element={<SimulationPage />} />
      </Route>
    </Routes>
  );
}
