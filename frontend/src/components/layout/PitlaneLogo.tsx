/**
 * PitLane app logo — a pit board / lap counter icon.
 * A bold hexagonal badge with a stylised "P" and racing stripe.
 */

interface Props {
  size?: number;
  className?: string;
}

export default function PitlaneLogo({ size = 36, className = "" }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="PitLane logo"
    >
      {/* Hexagonal badge background */}
      <path
        d="M18 2 L32 9.5 L32 26.5 L18 34 L4 26.5 L4 9.5 Z"
        fill="#E10600"
      />
      {/* Inner hexagon outline */}
      <path
        d="M18 5 L29 11.5 L29 24.5 L18 31 L7 24.5 L7 11.5 Z"
        fill="none"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
      />
      {/* Racing stripe — diagonal white band */}
      <path
        d="M4 20 L18 13 L32 20 L32 23 L18 16 L4 23 Z"
        fill="rgba(255,255,255,0.12)"
      />
      {/* Bold "P" letterform */}
      <text
        x="18"
        y="23"
        textAnchor="middle"
        fill="white"
        fontSize="17"
        fontWeight="900"
        fontFamily="Arial Black, Arial, sans-serif"
        letterSpacing="-1"
      >
        P
      </text>
      {/* Checkered flag micro-detail bottom-right */}
      <rect x="24" y="24" width="4" height="4" fill="white" opacity="0.7" />
      <rect x="26" y="24" width="2" height="2" fill="#E10600" opacity="0.8" />
      <rect x="24" y="26" width="2" height="2" fill="#E10600" opacity="0.8" />
    </svg>
  );
}
