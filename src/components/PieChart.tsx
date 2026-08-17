'use client';

/**
 * PieChart — Pure SVG donut / pie chart for band distribution.
 * No external charting library required.
 */

interface PieSlice {
  label: string;
  value: number;
  color: string;
  deviceCount?: number;
}

interface PieChartProps {
  data: PieSlice[];
  size?: number;
  innerRadius?: number;
  className?: string;
}

export default function PieChart({
  data,
  size = 220,
  innerRadius = 60,
  className = '',
}: PieChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return null;

  const outerRadius = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2;

  // Build pie arcs
  let cumulativeAngle = -90; // start at 12 o'clock
  const arcs = data.map((slice) => {
    const angle = (slice.value / total) * 360;
    const startAngle = cumulativeAngle;
    const endAngle = cumulativeAngle + angle;
    cumulativeAngle = endAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1Outer = cx + outerRadius * Math.cos(startRad);
    const y1Outer = cy + outerRadius * Math.sin(startRad);
    const x2Outer = cx + outerRadius * Math.cos(endRad);
    const y2Outer = cy + outerRadius * Math.sin(endRad);

    const x1Inner = cx + innerRadius * Math.cos(endRad);
    const y1Inner = cy + innerRadius * Math.sin(endRad);
    const x2Inner = cx + innerRadius * Math.cos(startRad);
    const y2Inner = cy + innerRadius * Math.sin(startRad);

    const largeArc = angle > 180 ? 1 : 0;

    const path = [
      `M ${x1Outer} ${y1Outer}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2Outer} ${y2Outer}`,
      `L ${x1Inner} ${y1Inner}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x2Inner} ${y2Inner}`,
      'Z',
    ].join(' ');

    // Label position (midpoint of arc)
    const midAngle = ((startAngle + endAngle) / 2) * (Math.PI / 180);
    const labelRadius = (outerRadius + innerRadius) / 2;
    const labelX = cx + labelRadius * Math.cos(midAngle);
    const labelY = cy + labelRadius * Math.sin(midAngle);

    return { ...slice, path, angle, labelX, labelY, percentage: Math.round((slice.value / total) * 100) };
  });

  return (
    <div className={`flex flex-col items-center gap-md ${className}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="drop-shadow-sm">
        {arcs.map((arc, i) => (
          <g key={i}>
            <path
              d={arc.path}
              fill={arc.color}
              stroke="white"
              strokeWidth="2"
              className="transition-all duration-300 hover:opacity-80 cursor-pointer"
              style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.1))' }}
            />
            {arc.angle > 25 && (
              <text
                x={arc.labelX}
                y={arc.labelY}
                textAnchor="middle"
                dominantBaseline="central"
                className="fill-white font-bold pointer-events-none"
                style={{ fontSize: '11px' }}
              >
                {arc.percentage}%
              </text>
            )}
          </g>
        ))}
        {/* Center label */}
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-on-surface font-bold"
          style={{ fontSize: '18px' }}
        >
          {total}%
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          dominantBaseline="central"
          className="fill-on-surface-variant"
          style={{ fontSize: '10px' }}
        >
          Total Load
        </text>
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-md gap-y-xs">
        {arcs.map((arc, i) => (
          <div key={i} className="flex items-center gap-xs">
            <span
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: arc.color }}
            />
            <span className="font-label-md text-label-md text-on-surface-variant whitespace-nowrap">
              {arc.label}
              {arc.deviceCount !== undefined && (
                <span className="text-on-surface font-medium ml-1">({arc.deviceCount})</span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
