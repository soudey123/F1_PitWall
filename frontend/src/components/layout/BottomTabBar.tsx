import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/", label: "Home", icon: "🏠", end: true },
  { to: "/live", label: "Live", icon: "🔴" },
  { to: "/standings", label: "Standings", icon: "📊" },
  { to: "/predictor", label: "Predict", icon: "🏁" },
  { to: "/wiki", label: "Wiki", icon: "📖" },
  { to: "/history", label: "History", icon: "📈" },
  { to: "/simulation", label: "Replay", icon: "🎬" },
];

export default function BottomTabBar() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-bg-secondary border-t border-border flex justify-around py-2 z-50">
      {TABS.map(({ to, label, icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 text-xs font-medium px-2 py-1 ${
              isActive ? "text-f1-red" : "text-text-muted"
            }`
          }
        >
          <span className="text-lg">{icon}</span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
