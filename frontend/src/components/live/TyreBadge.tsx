const COMPOUND_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  SOFT: { bg: "bg-tyre-soft", text: "text-white", label: "S" },
  MEDIUM: { bg: "bg-tyre-medium", text: "text-black", label: "M" },
  HARD: { bg: "bg-tyre-hard", text: "text-black", label: "H" },
  INTERMEDIATE: { bg: "bg-tyre-inter", text: "text-white", label: "I" },
  WET: { bg: "bg-tyre-wet", text: "text-white", label: "W" },
};

export default function TyreBadge({ compound }: { compound: string | null | undefined }) {
  if (!compound) return <span className="text-text-muted text-xs">--</span>;
  const style = COMPOUND_STYLES[compound.toUpperCase()] ?? {
    bg: "bg-bg-tertiary",
    text: "text-white",
    label: compound[0],
  };

  return (
    <span
      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${style.bg} ${style.text}`}
    >
      {style.label}
    </span>
  );
}
