'use client';

/**
 * SpectrumVisualizer — Interactive SVG RF spectrum chart.
 * Shows signal strength (dBm) vs frequency (MHz) with parabolic curves
 * for each active AP/channel. Supports 2.4 GHz, 5 GHz, and 6 GHz bands.
 */

import { useState } from 'react';
import type { NeighborAP, ChannelDef } from '@/lib/types';

interface SpectrumVisualizerProps {
  channels: ChannelDef[];
  neighborAPs: NeighborAP[];
  noiseFloor: number;
  recommendedChannel?: number;
  bandLabel: string;
}

const AP_COLORS = [
  '#0058be', '#e53935', '#43a047', '#fb8c00', '#8e24aa',
  '#00897b', '#d81b60', '#5e35b1', '#3949ab', '#00acc1',
];

export default function SpectrumVisualizer({
  channels,
  neighborAPs,
  noiseFloor,
  recommendedChannel,
  bandLabel,
}: SpectrumVisualizerProps) {
  const [hoveredAP, setHoveredAP] = useState<string | null>(null);

  const WIDTH = 700;
  const HEIGHT = 300;
  const PADDING = { top: 30, right: 30, bottom: 50, left: 50 };
  const plotW = WIDTH - PADDING.left - PADDING.right;
  const plotH = HEIGHT - PADDING.top - PADDING.bottom;

  const minFreq = Math.min(...channels.map((c) => c.centerFreqMHz)) - 15;
  const maxFreq = Math.max(...channels.map((c) => c.centerFreqMHz)) + 15;
  const freqRange = maxFreq - minFreq;

  const minDbm = -100;
  const maxDbm = -20;
  const dbmRange = maxDbm - minDbm;

  const freqToX = (f: number) => PADDING.left + ((f - minFreq) / freqRange) * plotW;
  const dbmToY = (d: number) => PADDING.top + plotH - ((d - minDbm) / dbmRange) * plotH;

  // Generate parabolic curve for an AP centered on its channel
  const generateCurve = (ap: NeighborAP, channel: ChannelDef): string => {
    const centerX = freqToX(channel.centerFreqMHz);
    const peakY = dbmToY(ap.rssi);
    const halfWidth = (ap.widthMHz / 2 / freqRange) * plotW;
    const baseY = dbmToY(noiseFloor);

    const points: string[] = [];
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 2 - 1; // -1 to 1
      const x = centerX + t * halfWidth;
      const decay = 1 - t * t; // parabolic
      const y = baseY + (peakY - baseY) * decay;
      points.push(`${x},${y}`);
    }

    return `M ${points[0]} ` + points.slice(1).map((p) => `L ${p}`).join(' ') + ' Z';
  };

  // Find matching channel for an AP
  const findChannel = (ap: NeighborAP): ChannelDef | undefined =>
    channels.find((c) => c.number === ap.channel);

  // Determine x-axis tick labels (show subset of channel numbers)
  const tickChannels = channels.filter((_, i) => {
    if (channels.length <= 15) return true;
    return i % Math.ceil(channels.length / 12) === 0;
  });

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full min-w-[600px]"
        style={{ maxHeight: '320px' }}
      >
        {/* Background grid */}
        {[-20, -40, -60, -80, -100].map((dbm) => (
          <g key={dbm}>
            <line
              x1={PADDING.left}
              y1={dbmToY(dbm)}
              x2={WIDTH - PADDING.right}
              y2={dbmToY(dbm)}
              stroke="#e0e3e5"
              strokeDasharray="3,3"
            />
            <text
              x={PADDING.left - 6}
              y={dbmToY(dbm)}
              textAnchor="end"
              dominantBaseline="central"
              className="fill-on-surface-variant"
              style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace' }}
            >
              {dbm}
            </text>
          </g>
        ))}

        {/* Noise floor line */}
        <line
          x1={PADDING.left}
          y1={dbmToY(noiseFloor)}
          x2={WIDTH - PADDING.right}
          y2={dbmToY(noiseFloor)}
          stroke="#ba1a1a"
          strokeDasharray="6,3"
          strokeWidth="1"
          opacity="0.6"
        />
        <text
          x={WIDTH - PADDING.right + 2}
          y={dbmToY(noiseFloor)}
          dominantBaseline="central"
          className="fill-error"
          style={{ fontSize: '8px', fontFamily: 'JetBrains Mono, monospace' }}
        >
          Noise
        </text>

        {/* Recommended channel highlight */}
        {recommendedChannel && (() => {
          const ch = channels.find((c) => c.number === recommendedChannel);
          if (!ch) return null;
          const x = freqToX(ch.centerFreqMHz);
          return (
            <g>
              <rect
                x={x - 12}
                y={PADDING.top}
                width={24}
                height={plotH}
                fill="#43a047"
                opacity="0.08"
                rx="4"
              />
              <text
                x={x}
                y={PADDING.top - 6}
                textAnchor="middle"
                className="fill-primary"
                style={{ fontSize: '8px', fontWeight: 700 }}
              >
                ★ Best
              </text>
            </g>
          );
        })()}

        {/* AP signal curves */}
        {neighborAPs.map((ap, i) => {
          const ch = findChannel(ap);
          if (!ch) return null;
          const color = AP_COLORS[i % AP_COLORS.length];
          const isHovered = hoveredAP === ap.bssid;

          return (
            <g key={ap.bssid}>
              <path
                d={generateCurve(ap, ch)}
                fill={color}
                fillOpacity={isHovered ? 0.45 : 0.25}
                stroke={color}
                strokeWidth={isHovered ? 2.5 : 1.5}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredAP(ap.bssid)}
                onMouseLeave={() => setHoveredAP(null)}
              />
              {/* SSID label at peak */}
              <text
                x={freqToX(ch.centerFreqMHz)}
                y={dbmToY(ap.rssi) - 8}
                textAnchor="middle"
                fill={color}
                style={{ fontSize: '9px', fontWeight: 600 }}
                className="pointer-events-none"
              >
                {ap.ssid}
              </text>
            </g>
          );
        })}

        {/* X-Axis channel labels */}
        {tickChannels.map((ch) => (
          <g key={ch.number}>
            <line
              x1={freqToX(ch.centerFreqMHz)}
              y1={PADDING.top + plotH}
              x2={freqToX(ch.centerFreqMHz)}
              y2={PADDING.top + plotH + 6}
              stroke="#727785"
            />
            <text
              x={freqToX(ch.centerFreqMHz)}
              y={PADDING.top + plotH + 16}
              textAnchor="middle"
              className="fill-on-surface-variant"
              style={{ fontSize: '9px', fontFamily: 'JetBrains Mono, monospace' }}
            >
              Ch {ch.number}
            </text>
          </g>
        ))}

        {/* Axes labels */}
        <text
          x={WIDTH / 2}
          y={HEIGHT - 4}
          textAnchor="middle"
          className="fill-on-surface-variant"
          style={{ fontSize: '10px', fontWeight: 600 }}
        >
          {bandLabel} — Channel
        </text>
        <text
          x={12}
          y={HEIGHT / 2}
          textAnchor="middle"
          className="fill-on-surface-variant"
          style={{ fontSize: '10px', fontWeight: 600 }}
          transform={`rotate(-90, 12, ${HEIGHT / 2})`}
        >
          Signal (dBm)
        </text>

        {/* Plot border */}
        <rect
          x={PADDING.left}
          y={PADDING.top}
          width={plotW}
          height={plotH}
          fill="none"
          stroke="#c2c6d6"
          strokeWidth="1"
        />
      </svg>

      {/* Hovered AP tooltip */}
      {hoveredAP && (() => {
        const ap = neighborAPs.find((a) => a.bssid === hoveredAP);
        if (!ap) return null;
        return (
          <div className="mt-xs bg-surface-container-low border border-outline-variant rounded-lg px-sm py-xs flex items-center gap-md font-mono-data text-[11px] text-on-surface-variant">
            <span className="font-semibold text-on-surface">{ap.ssid}</span>
            <span>Ch {ap.channel}</span>
            <span>{ap.rssi} dBm</span>
            <span>{ap.widthMHz} MHz</span>
            <span>{ap.security}</span>
          </div>
        );
      })()}
    </div>
  );
}
