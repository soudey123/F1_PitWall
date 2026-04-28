import { NavLink } from "react-router-dom";
import PitlaneLogo from "./PitlaneLogo";

const NAV_ITEMS = [
  { to: "/", label: "HOME", icon: "🏠", end: true },
  { to: "/live", label: "LIVE", icon: "🔴" },
  { to: "/standings", label: "STANDINGS", icon: "📊" },
  { to: "/predictor", label: "PREDICTOR", icon: "🏁" },
  { to: "/wiki", label: "WIKI", icon: "📖" },
  { to: "/history", label: "HISTORY", icon: "📈" },
  { to: "/simulation", label: "REPLAY", icon: "🎬" },
];

export default function TopNav() {
  return (
    <nav className="hidden md:flex items-center bg-bg-secondary/90 backdrop-blur border-b border-border px-6 h-14 relative z-50">
      <NavLink to="/" className="flex items-center gap-2.5 mr-10 group" end>
        <PitlaneLogo size={32} />
        <span className="text-xl font-black tracking-widest text-white group-hover:text-f1-red transition-colors">
          PIT<span className="text-f1-red group-hover:text-white transition-colors">LANE</span>
        </span>
      </NavLink>
      <div className="flex gap-1">
        {NAV_ITEMS.map(({ to, label, icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `px-4 py-2 text-sm font-semibold rounded transition-colors ${
                isActive
                  ? "text-white bg-bg-tertiary border-b-2 border-f1-red"
                  : "text-text-secondary hover:text-white hover:bg-bg-tertiary"
              }`
            }
          >
            <span className="mr-1.5">{icon}</span>
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
