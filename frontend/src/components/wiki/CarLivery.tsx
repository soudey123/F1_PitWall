/**
 * F1 car side-profile SVG liveries.
 * viewBox="0 0 400 160" — simplified silhouette styled in official team colours.
 */

interface Props {
  teamId: string;
  primary: string;
  secondary: string;
}

// Shared car silhouette path: body + nose + halo + rear wing + front wing
function CarBody({ primary, secondary, accent }: { primary: string; secondary: string; accent?: string }) {
  const a = accent ?? secondary;
  return (
    <g>
      {/* ── Main body ── */}
      <path
        d="M80 90 Q100 70 140 68 L280 68 Q320 70 340 80 L345 88 Q330 92 310 93 L160 93 Q120 92 95 90 Z"
        fill={primary}
      />
      {/* ── Sidepod left ── */}
      <path
        d="M140 93 L290 93 L295 105 Q270 110 210 111 Q160 110 138 105 Z"
        fill={primary}
      />
      {/* ── Nose cone ── */}
      <path d="M80 90 L55 87 Q45 86 38 88 L40 92 Q50 94 60 93 L80 93 Z" fill={secondary} />
      {/* ── Cockpit surround ── */}
      <path
        d="M160 68 L190 52 Q210 47 230 48 L255 52 L270 68 Z"
        fill={a}
        opacity={0.9}
      />
      {/* ── Halo ── */}
      <path
        d="M190 67 Q210 55 230 55 Q240 55 248 60 L245 64 Q236 60 228 60 Q210 60 195 70 Z"
        fill={secondary}
        opacity={0.8}
      />
      {/* ── Rear wing ── */}
      <rect x="330" y="62" width="22" height="5" rx="1" fill={secondary} />
      <rect x="330" y="69" width="22" height="4" rx="1" fill={a} />
      <rect x="348" y="62" width="3" height="30" fill={primary} />
      {/* ── Front wing ── */}
      <rect x="30" y="93" width="32" height="3" rx="1" fill={secondary} />
      <rect x="26" y="97" width="40" height="3" rx="1" fill={a} />
      <rect x="36" y="90" width="2" height="7" fill={primary} />
      {/* ── Wheels ── */}
      {/* Front tyre */}
      <ellipse cx="75" cy="103" rx="14" ry="10" fill="#222" />
      <ellipse cx="75" cy="103" rx="9" ry="6" fill="#444" />
      {/* Rear tyre */}
      <ellipse cx="308" cy="105" rx="17" ry="12" fill="#222" />
      <ellipse cx="308" cy="105" rx="11" ry="7" fill="#444" />
      {/* ── Engine cover stripe ── */}
      <path
        d="M165 69 L265 69 L262 80 L168 80 Z"
        fill={a}
        opacity={0.4}
      />
      {/* ── Floor line ── */}
      <line x1="100" y1="93" x2="330" y2="93" stroke={secondary} strokeWidth="1.5" opacity="0.5" />
    </g>
  );
}

const LIVERY_OVERRIDES: Record<string, (p: string, s: string) => React.ReactNode> = {
  // Cadillac — navy/black body with gold pinstripe and Cadillac crest detail
  cadillac: (_p, _s) => (
    <g>
      <CarBody primary="#0A0F2C" secondary="#C5A028" accent="#C5A028" />
      {/* Gold pinstripe along body */}
      <path d="M95 88 L330 88 L330 90 L95 90 Z" fill="#C5A028" opacity={0.9} />
      {/* Stars-and-bars Cadillac crest area on engine cover */}
      <rect x="195" y="70" width="30" height="8" rx="2" fill="#C5A028" opacity={0.7} />
      <rect x="197" y="71" width="8" height="6" rx="1" fill="#1A3A8F" />
      <rect x="207" y="71" width="4" height="6" rx="1" fill="#C5A028" />
      <rect x="213" y="71" width="8" height="6" rx="1" fill="#1A3A8F" />
      {/* Gold wing tips */}
      <rect x="330" y="62" width="22" height="5" rx="1" fill="#C5A028" />
      <rect x="330" y="69" width="22" height="4" rx="1" fill="#8B6914" />
    </g>
  ),
  // Red Bull — dark blue body, yellow wing tips
  red_bull: (p, s) => (
    <g>
      <CarBody primary={p} secondary={s} accent="#FFD700" />
      {/* Extra yellow stripe */}
      <path d="M200 68 L260 68 L258 75 L202 75 Z" fill="#FFD700" opacity={0.7} />
    </g>
  ),
  // Ferrari — red body, yellow prancing horse area
  ferrari: (p, s) => (
    <g>
      <CarBody primary={p} secondary={s} accent="#FFF200" />
      <path d="M215 68 L245 68 L243 76 L217 76 Z" fill="#FFF200" opacity={0.6} />
    </g>
  ),
  // McLaren — papaya with blue livery accent
  mclaren: (p, s) => (
    <g>
      <CarBody primary={p} secondary={s} accent={s} />
      <path d="M160 68 L230 68 L228 80 L162 80 Z" fill={s} opacity={0.4} />
    </g>
  ),
  // Alpine — blue with pink accents
  alpine: (p, s) => (
    <g>
      <CarBody primary={p} secondary={s} accent={s} />
      <path d="M220 68 L270 68 L268 78 L222 78 Z" fill={s} opacity={0.6} />
    </g>
  ),
  // Haas — white base, red stripes
  haas: (_p, _s) => (
    <g>
      <CarBody primary="#FFFFFF" secondary="#E8002D" accent="#666666" />
      <path d="M165 69 L265 69 L262 75 L168 75 Z" fill="#E8002D" opacity={0.8} />
    </g>
  ),
};

export default function CarLivery({ teamId, primary, secondary }: Props) {
  const override = LIVERY_OVERRIDES[teamId];
  return (
    <svg viewBox="0 0 400 160" className="w-full h-auto" aria-label={`${teamId} car livery`}>
      <rect width="400" height="160" fill="transparent" />
      {override ? override(primary, secondary) : <CarBody primary={primary} secondary={secondary} />}
    </svg>
  );
}
