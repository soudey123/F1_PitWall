import { motion, AnimatePresence } from "framer-motion";

const FLAG_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  RED: { bg: "bg-red-flag", text: "text-white", label: "RED FLAG" },
  SAFETY_CAR: { bg: "bg-sc-yellow", text: "text-black", label: "SAFETY CAR" },
  VSC: { bg: "bg-yellow-flag", text: "text-black", label: "VIRTUAL SAFETY CAR" },
  YELLOW: { bg: "bg-yellow-flag/60", text: "text-yellow-flag", label: "YELLOW FLAG" },
};

interface Props {
  activeFlag: string | null;
  message?: string | null;
}

export default function RaceControlBanner({ activeFlag, message }: Props) {
  const style = activeFlag ? FLAG_STYLES[activeFlag] : null;

  return (
    <AnimatePresence>
      {style && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className={`${style.bg} ${style.text} rounded-lg overflow-hidden mb-3`}
        >
          <div className="px-4 py-2.5 flex items-center gap-3">
            <span className="font-bold text-sm tracking-wider">{style.label}</span>
            {message && (
              <span className="text-sm opacity-80 truncate">{message}</span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
