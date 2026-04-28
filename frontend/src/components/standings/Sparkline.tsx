import type { PointsProgression } from "../../types/api";

interface Props {
  data: PointsProgression[];
  width?: number;
  height?: number;
  color?: string;
}

export default function Sparkline({ data, width = 100, height = 28, color = "#E10600" }: Props) {
  if (data.length === 0) return <div style={{ width, height }} />;

  const values = data.map((d) => d.cumulative);
  const max = Math.max(...values, 1);
  const min = 0;
  const range = max - min || 1;

  const padding = 2;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;

  const points = values.map((v, i) => {
    const x = padding + (i / Math.max(values.length - 1, 1)) * innerW;
    const y = padding + innerH - ((v - min) / range) * innerH;
    return `${x},${y}`;
  });

  const polyline = points.join(" ");

  // Fill area under the line
  const fillPoints = [
    `${padding},${padding + innerH}`,
    ...points,
    `${padding + innerW},${padding + innerH}`,
  ].join(" ");

  return (
    <svg width={width} height={height} className="inline-block">
      <polygon points={fillPoints} fill={color} opacity={0.15} />
      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Dot on the latest value */}
      {values.length > 0 && (
        <circle
          cx={padding + ((values.length - 1) / Math.max(values.length - 1, 1)) * innerW}
          cy={padding + innerH - ((values[values.length - 1] - min) / range) * innerH}
          r={2.5}
          fill={color}
        />
      )}
    </svg>
  );
}
