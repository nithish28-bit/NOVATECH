'use client';

import DashboardLayout from '@/components/DashboardLayout';
import { ACCESS_POINTS, ROAMING_EVENTS, SAMPLE_DEVICES } from '@/lib/data';

export default function NetworkHealthPage() {
  // Compute AP device counts
  const apDeviceCounts: Record<string, number> = {};
  SAMPLE_DEVICES.forEach((d) => {
    apDeviceCounts[d.ap] = (apDeviceCounts[d.ap] || 0) + 1;
  });

  return (
    <DashboardLayout title="Network Health">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-md mb-xs">
        <div>
          <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-xs tracking-tight">
            Network Health &amp; Roaming
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Access Point topology, load distribution, and client roaming analysis.
          </p>
        </div>
      </div>

      {/* AP Topology Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
        {ACCESS_POINTS.map((ap) => (
          <div
            key={ap.id}
            className={`bg-surface-container-lowest rounded-xl p-md border shadow-sm relative overflow-hidden ${
              ap.status === 'Overloaded'
                ? 'border-error/30'
                : 'border-outline-variant'
            }`}
          >
            {ap.status === 'Overloaded' && (
              <div className="absolute top-0 right-0 w-24 h-24 bg-error/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
            )}
            <div className="flex items-center justify-between mb-md">
              <div className="flex items-center gap-sm">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  ap.status === 'Online' ? 'bg-green-50 text-green-700' : ap.status === 'Overloaded' ? 'bg-error-container text-error' : 'bg-surface-container text-on-surface-variant'
                }`}>
                  <span className="material-symbols-outlined fill-icon">cell_tower</span>
                </div>
                <div>
                  <h3 className="font-label-md text-label-md font-semibold text-on-surface">{ap.name}</h3>
                  <p className="font-body-md text-[11px] text-on-surface-variant">{ap.model}</p>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                ap.status === 'Online'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : ap.status === 'Overloaded'
                  ? 'bg-error-container text-error border border-error/20'
                  : 'bg-surface-container text-on-surface-variant border border-outline-variant'
              }`}>
                {ap.status}
              </span>
            </div>

            {/* Location */}
            <div className="flex items-center gap-xs mb-sm text-on-surface-variant">
              <span className="material-symbols-outlined text-[16px]">location_on</span>
              <span className="font-body-md text-body-md">{ap.location}</span>
            </div>

            {/* Load Bar */}
            <div className="mb-sm">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-on-surface-variant font-label-md">Load</span>
                <span className={`font-mono-data font-bold ${
                  ap.load >= 80 ? 'text-error' : ap.load >= 50 ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {ap.load}%
                </span>
              </div>
              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    ap.load >= 80 ? 'bg-error' : ap.load >= 50 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${ap.load}%` }}
                />
              </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-xs">
              <div className="bg-surface-container-low rounded px-2 py-1.5 text-center">
                <p className="text-[10px] text-on-surface-variant">Devices</p>
                <p className="font-mono-data font-bold text-on-surface">{apDeviceCounts[ap.name] || 0} / {ap.maxCapacity}</p>
              </div>
              <div className="bg-surface-container-low rounded px-2 py-1.5 text-center">
                <p className="text-[10px] text-on-surface-variant">Bands</p>
                <p className="font-mono-data font-medium text-on-surface text-xs">{ap.channels.map((c) => c.band.replace('GHz', '')).join(' / ')}</p>
              </div>
            </div>

            {/* Channel pills */}
            <div className="flex flex-wrap gap-1 mt-sm">
              {ap.channels.map((ch) => (
                <span
                  key={`${ch.band}-${ch.channel}`}
                  className="font-mono-data text-[10px] bg-surface-container px-2 py-0.5 rounded border border-outline-variant text-on-surface-variant"
                >
                  {ch.band} Ch{ch.channel} ({ch.width}MHz)
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Roaming Timeline */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
        <div className="p-md border-b border-outline-variant bg-surface-bright flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">swap_horiz</span>
            Roaming Transition History
          </h3>
          <span className="font-label-md text-label-md text-on-surface-variant bg-surface-container-high px-2 py-1 rounded">
            {ROAMING_EVENTS.length} events
          </span>
        </div>
        <div className="divide-y divide-outline-variant">
          {ROAMING_EVENTS.map((event, i) => (
            <div key={i} className="p-md flex items-center gap-md hover:bg-surface-bright transition-colors">
              {/* Icon */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                event.success
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-error-container text-error border border-error/20'
              }`}>
                <span className="material-symbols-outlined text-[20px]">
                  {event.success ? 'check' : 'close'}
                </span>
              </div>

              {/* Content */}
              <div className="flex-grow">
                <div className="flex items-center gap-xs flex-wrap">
                  <span className="font-label-md text-label-md font-semibold text-on-surface">{event.deviceName}</span>
                  <span className="font-mono-data text-[10px] text-on-surface-variant bg-surface-container-high px-1.5 py-0.5 rounded">
                    {event.protocol}
                  </span>
                </div>
                <div className="flex items-center gap-xs text-on-surface-variant font-body-md text-[13px] mt-1">
                  <span>{event.fromAP}</span>
                  <span className="material-symbols-outlined text-[14px] text-primary">arrow_forward</span>
                  <span>{event.toAP}</span>
                </div>
              </div>

              {/* Latency */}
              <div className="text-right flex-shrink-0">
                <p className={`font-mono-data font-bold ${
                  event.latencyMs <= 50 ? 'text-green-600' : event.latencyMs <= 150 ? 'text-yellow-600' : 'text-error'
                }`}>
                  {event.latencyMs}ms
                </p>
                <p className="font-mono-data text-[10px] text-on-surface-variant">{event.timestamp}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Network Metrics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
        {[
          { label: 'Avg Roaming Latency', value: `${Math.round(ROAMING_EVENTS.reduce((s, e) => s + e.latencyMs, 0) / ROAMING_EVENTS.length)}ms`, icon: 'timer', color: 'text-primary' },
          { label: 'Successful Roams', value: `${ROAMING_EVENTS.filter((e) => e.success).length}/${ROAMING_EVENTS.length}`, icon: 'check_circle', color: 'text-green-600' },
          { label: '802.11r/k/v Usage', value: `${ROAMING_EVENTS.filter((e) => e.protocol !== 'Legacy').length}`, icon: 'verified', color: 'text-secondary' },
          { label: 'Total APs Online', value: `${ACCESS_POINTS.filter((a) => a.status !== 'Offline').length}`, icon: 'cell_tower', color: 'text-primary' },
        ].map((metric) => (
          <div key={metric.label} className="bg-surface-container-lowest rounded-xl p-md border border-outline-variant shadow-sm text-center">
            <span className={`material-symbols-outlined text-2xl mb-xs ${metric.color}`}>{metric.icon}</span>
            <p className="font-display-lg text-headline-md font-bold text-on-background">{metric.value}</p>
            <p className="font-label-md text-label-md text-on-surface-variant mt-1">{metric.label}</p>
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
