'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import SpectrumVisualizer from '@/components/SpectrumVisualizer';
import { getSpectrumData } from '@/lib/spectrum-data';
import type { FrequencyBand } from '@/lib/types';

export default function RFAnalysisPage() {
  const [selectedBand, setSelectedBand] = useState<FrequencyBand>('2.4GHz');
  const spectrumData = getSpectrumData(selectedBand);

  const bands: { band: FrequencyBand; label: string; icon: string }[] = [
    { band: '2.4GHz', label: '2.4 GHz', icon: 'wifi' },
    { band: '5GHz', label: '5 GHz', icon: 'wifi' },
    { band: '6GHz', label: '6 GHz', icon: 'network_wifi_3_bar' },
  ];

  return (
    <DashboardLayout title="RF Analysis">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-md mb-xs">
        <div>
          <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-xs tracking-tight">
            RF Spectrum Analysis
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Interactive frequency spectrum visualization and channel optimization.
          </p>
        </div>
      </div>

      {/* Band Selector Tabs */}
      <div className="flex gap-sm">
        {bands.map((b) => (
          <button
            key={b.band}
            onClick={() => setSelectedBand(b.band)}
            className={`flex items-center gap-xs px-md py-sm rounded-lg font-label-md text-label-md transition-all cursor-pointer ${
              selectedBand === b.band
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-sm">{b.icon}</span>
            {b.label}
          </button>
        ))}
      </div>

      {/* Spectrum Visualizer */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant overflow-hidden">
        <div className="p-md border-b border-outline-variant bg-surface-bright flex justify-between items-center">
          <div>
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              {selectedBand} Spectrum View
            </h3>
            <p className="font-body-md text-[13px] text-on-surface-variant mt-1">
              Signal strength (dBm) vs. frequency — showing {spectrumData.neighborAPs.length} detected networks.
            </p>
          </div>
          <div className="flex items-center gap-sm">
            <span className="font-mono-data text-[11px] text-on-surface-variant">
              Noise Floor: <span className="font-bold text-error">{spectrumData.noiseFloor} dBm</span>
            </span>
          </div>
        </div>
        <div className="p-md bg-data-grid">
          <SpectrumVisualizer
            channels={spectrumData.channels}
            neighborAPs={spectrumData.neighborAPs}
            noiseFloor={spectrumData.noiseFloor}
            recommendedChannel={spectrumData.recommendedChannel}
            bandLabel={selectedBand}
          />
        </div>
      </div>

      {/* Bottom Grid: Stats & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
        {/* AI Channel Recommendation */}
        <div className="lg:col-span-1 bg-secondary-fixed/20 border border-secondary-fixed-dim rounded-xl p-md">
          <div className="flex items-center gap-xs mb-sm">
            <span className="material-symbols-outlined text-secondary">auto_awesome</span>
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              AI Recommendation
            </h3>
          </div>
          <div className="bg-surface-container-lowest rounded-lg p-sm border border-outline-variant mb-sm">
            <p className="font-label-md text-label-md text-on-surface-variant mb-1">Best Channel</p>
            <p className="font-display-lg text-display-lg font-bold text-primary">
              Ch {spectrumData.recommendedChannel}
            </p>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant text-[13px] leading-relaxed">
            {selectedBand === '2.4GHz'
              ? `Channel ${spectrumData.recommendedChannel} has the lowest interference score. Consider switching from Channel 6 to avoid ${spectrumData.neighborAPs.filter((ap) => ap.channel === 6).length} overlapping SSIDs.`
              : selectedBand === '5GHz'
              ? 'UNII-1 channels (36-48) are currently the cleanest. DFS channels available but may require radar detection.'
              : '6 GHz spectrum is virtually interference-free. Ideal for latency-sensitive applications.'}
          </p>
        </div>

        {/* Neighbor APs Table */}
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
          <div className="p-md border-b border-outline-variant bg-surface-bright">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
              Detected Networks ({spectrumData.neighborAPs.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low font-label-md text-label-md text-on-surface-variant">
                  <th className="p-sm font-semibold">SSID</th>
                  <th className="p-sm font-semibold">Channel</th>
                  <th className="p-sm font-semibold">Width</th>
                  <th className="p-sm font-semibold text-right">RSSI</th>
                  <th className="p-sm font-semibold">Security</th>
                </tr>
              </thead>
              <tbody className="font-body-md text-body-md">
                {spectrumData.neighborAPs.map((ap) => (
                  <tr key={ap.bssid} className="border-b border-outline-variant hover:bg-surface-bright transition-colors">
                    <td className="p-sm font-semibold text-on-surface">{ap.ssid}</td>
                    <td className="p-sm font-mono-data text-on-surface">{ap.channel}</td>
                    <td className="p-sm font-mono-data text-on-surface-variant">{ap.widthMHz} MHz</td>
                    <td className="p-sm text-right font-mono-data">
                      <span className={ap.rssi >= -60 ? 'text-green-600 font-bold' : ap.rssi >= -75 ? 'text-yellow-600' : 'text-error'}>
                        {ap.rssi} dBm
                      </span>
                    </td>
                    <td className="p-sm">
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        ap.security === 'WPA3'
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : ap.security === 'Open'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-surface-container text-on-surface-variant border border-outline-variant'
                      }`}>
                        {ap.security}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Interference Score Card */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant p-md">
        <div className="flex items-center justify-between mb-sm">
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-tertiary-container">wifi_find</span>
            Interference Score
          </h3>
          <span className={`font-mono-data text-mono-data font-bold text-lg ${
            spectrumData.interferenceScore <= 30 ? 'text-green-600' : spectrumData.interferenceScore <= 60 ? 'text-yellow-600' : 'text-error'
          }`}>
            {spectrumData.interferenceScore}/100
          </span>
        </div>
        <div className="w-full h-3 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              spectrumData.interferenceScore <= 30
                ? 'bg-green-500'
                : spectrumData.interferenceScore <= 60
                ? 'bg-yellow-500'
                : 'bg-error'
            }`}
            style={{ width: `${spectrumData.interferenceScore}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-outline mt-1 font-mono-data">
          <span>0 (Clean)</span>
          <span>50 (Moderate)</span>
          <span>100 (Severe)</span>
        </div>
      </div>
    </DashboardLayout>
  );
}
