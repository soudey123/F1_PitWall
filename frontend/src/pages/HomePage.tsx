import { NavLink } from "react-router-dom";
import { motion, type Variants } from "framer-motion";
import { useCurrentSession } from "../api/hooks";
import { useEffect, useState } from "react";

const MODULES = [
  {
    to: "/live",
    icon: "🔴",
    label: "Live",
    description: "Real-time race leaderboard, pit stops & race control messages.",
    color: "#E10600",
    borderClass: "border-l-[#E10600]",
  },
  {
    to: "/standings",
    icon: "📊",
    label: "Standings",
    description: "Driver & constructor championship standings with points progression charts.",
    color: "#4FC3F7",
    borderClass: "border-l-[#4FC3F7]",
  },
  {
    to: "/predictor",
    icon: "🏁",
    label: "Predictor",
    description: "AI-powered race outcome predictions based on form, circuit data & strategy.",
    color: "#9C27B0",
    borderClass: "border-l-[#9C27B0]",
  },
  {
    to: "/wiki",
    icon: "📖",
    label: "Wiki",
    description: "Team profiles, driver headshots, car liveries & championship history.",
    color: "#27F4D2",
    borderClass: "border-l-[#27F4D2]",
  },
  {
    to: "/history",
    icon: "📈",
    label: "History",
    description: "All-time champions, win leaders, head-to-head records & season archives.",
    color: "#F59E0B",
    borderClass: "border-l-[#F59E0B]",
  },
];

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: "easeOut" as const },
  }),
};

function useCountdown(targetIso: string | null) {
  const [parts, setParts] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    if (!targetIso) return;
    const tick = () => {
      const diff = new Date(targetIso).getTime() - Date.now();
      if (diff <= 0) {
        setParts({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }
      const days = Math.floor(diff / 86_400_000);
      const hours = Math.floor((diff % 86_400_000) / 3_600_000);
      const minutes = Math.floor((diff % 3_600_000) / 60_000);
      const seconds = Math.floor((diff % 60_000) / 1_000);
      setParts({ days, hours, minutes, seconds });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  return parts;
}

function CountdownUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center bg-bg-tertiary rounded-lg px-4 py-2 min-w-[60px]">
      <span className="text-2xl font-bold tabular-nums text-white">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-xs text-text-muted uppercase tracking-wider">{label}</span>
    </div>
  );
}

export default function HomePage() {
  const { data: session } = useCurrentSession();
  const next = session?.next_session ?? null;
  const countdown = useCountdown(next?.start_time ?? null);

  return (
    <div className="min-h-screen bg-bg-primary text-white pb-24 md:pb-8">
      {/* Hero */}
      <section className="pt-12 pb-8 px-6 text-center">
        <motion.h1
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="text-6xl md:text-8xl font-extrabold tracking-widest text-white"
          style={{ textShadow: "0 0 40px rgba(225,6,0,0.4)" }}
        >
          PIT<span className="text-f1-red">LANE</span>
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="mt-3 text-text-secondary text-lg md:text-xl tracking-wide"
        >
          The Ultimate F1 Dashboard
        </motion.p>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.35, duration: 0.5, ease: "easeOut" }}
          className="mx-auto mt-5 h-0.5 w-40 bg-f1-red origin-center"
        />
      </section>

      {/* Module cards */}
      <section className="px-4 md:px-8 max-w-5xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          {MODULES.map((mod, i) => (
            <motion.div
              key={mod.to}
              custom={i}
              variants={cardVariants}
              initial="hidden"
              animate="visible"
            >
              <NavLink
                to={mod.to}
                className="flex flex-col h-full bg-bg-secondary rounded-xl border border-border border-l-4 hover:border-opacity-80 hover:bg-bg-tertiary transition-all duration-200 p-4 group"
                style={{ borderLeftColor: mod.color }}
              >
                <span className="text-4xl mb-3 group-hover:scale-110 transition-transform duration-200 inline-block">
                  {mod.icon}
                </span>
                <h3 className="font-bold text-base text-white mb-1">{mod.label}</h3>
                <p className="text-text-muted text-xs leading-relaxed">{mod.description}</p>
              </NavLink>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Next Race countdown */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.4 }}
        className="mt-10 px-4 md:px-8 max-w-5xl mx-auto"
      >
        <div className="bg-bg-secondary border border-border rounded-xl p-6">
          <h2 className="text-xs font-semibold text-text-muted uppercase tracking-widest mb-4">
            Next Race
          </h2>

          {next ? (
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-xl font-bold text-white">{next.meeting_name}</p>
                <p className="text-text-secondary text-sm mt-0.5">{next.name}</p>
                <p className="text-text-muted text-xs mt-1">
                  {new Date(next.start_time).toLocaleString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZoneName: "short",
                  })}
                </p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <CountdownUnit value={countdown.days} label="Days" />
                <CountdownUnit value={countdown.hours} label="Hrs" />
                <CountdownUnit value={countdown.minutes} label="Min" />
                <CountdownUnit value={countdown.seconds} label="Sec" />
              </div>
            </div>
          ) : (
            <p className="text-text-muted text-sm">No upcoming session data available.</p>
          )}
        </div>
      </motion.section>

      {/* Footer */}
      <p className="mt-10 text-center text-text-muted text-xs">
        Built with ❤️ for F1 fans
      </p>
    </div>
  );
}
