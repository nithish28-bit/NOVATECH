'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import { SAMPLE_DEVICES, Device } from '@/lib/data';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function DeviceDiagnosticsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const deviceId = resolvedParams.id;

  const initialDevice =
    SAMPLE_DEVICES.find((d) => d.id === deviceId) || SAMPLE_DEVICES[1]; // default to iPhone 13 if unknown

  const [device] = useState<Device>(initialDevice);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionDone, setActionDone] = useState<string | null>(null);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 800);
  };

  const handleAction = (message: string) => {
    setActionDone(message);
    setTimeout(() => setActionDone(null), 3000);
  };

  return (
    <DashboardLayout title="Device Diagnostics">
      {/* Toast Notification */}
      {actionDone && (
        <div className="fixed bottom-6 right-6 z-50 bg-primary text-on-primary px-lg py-sm rounded-lg shadow-lg flex items-center gap-xs font-label-md text-label-md animate-bounce">
          <span className="material-symbols-outlined">check_circle</span>
          <span>{actionDone}</span>
        </div>
      )}

      {/* Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
        <div>
          <div className="flex items-center gap-xs text-on-surface-variant mb-2">
            <Link
              href="/devices"
              className="font-label-md text-label-md hover:text-primary transition-colors flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span> Devices
            </Link>
            <span className="font-label-md text-label-md">/</span>
            <span className="font-label-md text-label-md text-on-surface">Device Details</span>
          </div>
          <div className="flex items-center gap-md">
            <div className="w-14 h-14 rounded-xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-primary shadow-sm flex-shrink-0">
              <span className="material-symbols-outlined text-[32px] fill-icon">
                {device.icon}
              </span>
            </div>
            <div>
              <h2 className="font-headline-md text-headline-md font-semibold text-on-surface flex items-center gap-sm flex-wrap">
                {device.name}
                <span className="px-2 py-1 rounded text-[11px] font-bold tracking-wide uppercase bg-error-container text-on-error-container flex items-center gap-1 border border-error/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-error indicator-pulse" />
                  {device.status}
                </span>
              </h2>
              <p className="font-mono-data text-mono-data text-on-surface-variant mt-1">
                IP: {device.ip} • Connected to: {device.ap}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-sm">
          <button
            onClick={handleRefresh}
            className="px-4 py-2 border border-outline-variant bg-surface-container-lowest text-on-surface font-label-md text-label-md rounded-lg shadow-sm hover:bg-surface-container-high transition-colors flex items-center gap-2 cursor-pointer"
          >
            <span className={`material-symbols-outlined text-[18px] ${isRefreshing ? 'animate-spin' : ''}`}>
              refresh
            </span>
            Refresh Telemetry
          </button>
          <button
            onClick={() => handleAction('Diagnostics suite executed cleanly')}
            className="px-4 py-2 bg-primary text-on-primary font-label-md text-label-md rounded-lg shadow-sm hover:bg-on-primary-fixed-variant transition-colors flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">build</span>
            Run Diagnostics
          </button>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-md">
        {/* Row 1: Diagnostics & Performance */}

        {/* Diagnostic Analysis */}
        <div className="col-span-12 md:col-span-4 glass-card flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-6 -top-6 w-32 h-32 bg-error/5 rounded-full blur-2xl pointer-events-none" />
          <div>
            <h3 className="font-headline-sm text-headline-sm font-semibold flex items-center gap-2 mb-sm text-on-surface">
              <span className="material-symbols-outlined text-error">monitor_heart</span>
              Diagnostic Analysis
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant mb-md">
              Real-time health evaluation based on link quality and channel congestion.
            </p>
          </div>
          <div className="flex items-end justify-between mt-auto">
            <div>
              <div className="font-label-md text-label-md text-on-surface-variant mb-1 uppercase tracking-wider">
                Health Score
              </div>
              <div className="font-display-lg text-display-lg font-bold text-error flex items-baseline gap-1">
                {device.healthScore}
                <span className="text-headline-md font-headline-md">%</span>
              </div>
            </div>
            <div className="text-right">
              <div className="font-label-md text-label-md text-on-surface-variant mb-1 uppercase tracking-wider">
                Root Cause
              </div>
              <div className="font-body-lg text-body-lg font-medium text-on-surface bg-surface-container py-1 px-3 rounded-md border border-outline-variant inline-block">
                {device.status}
              </div>
            </div>
          </div>
        </div>

        {/* Performance Comparison */}
        <div className="col-span-12 md:col-span-8 glass-card">
          <div className="flex justify-between items-start mb-md">
            <div>
              <h3 className="font-headline-sm text-headline-sm font-semibold flex items-center gap-2 text-on-surface">
                <span className="material-symbols-outlined text-primary">speed</span>
                Performance Comparison
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant mt-1">
                Theoretical Capabilities vs. Actual Link Rate Realized
              </p>
            </div>
            <div className="px-3 py-1 bg-surface-container-high rounded text-on-surface-variant font-mono-data text-mono-data border border-outline-variant">
              Gap: <span className="text-error font-bold">1128 Mbps</span>
            </div>
          </div>
          <div className="mt-xl relative">
            {/* Theoretical Bar (Background) */}
            <div className="relative w-full h-8 bg-surface-container-high rounded-full overflow-hidden border border-outline-variant shadow-inner">
              {/* Actual Bar (Foreground) */}
              <div
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-error to-tertiary-container rounded-full"
                style={{ width: '6%' }}
              />
              {/* Marker line */}
              <div className="absolute top-0 left-[6%] h-full w-[2px] bg-on-error z-10 indicator-pulse" />
            </div>
            {/* Labels below bar */}
            <div className="flex justify-between mt-3">
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-error flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">arrow_drop_down</span>
                  Actual Link Rate
                </span>
                <span className="font-mono-data text-mono-data text-on-surface font-bold text-lg mt-1">
                  {device.linkRate}
                </span>
              </div>
              <div className="flex flex-col items-end text-right">
                <span className="font-label-md text-label-md text-on-surface-variant">
                  Max Theoretical PHY Rate
                </span>
                <span className="font-mono-data text-mono-data text-on-surface font-bold text-lg mt-1">
                  {device.maxTheoreticalRate}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Device Info, Capabilities, Telemetry */}

        {/* Device Info */}
        <div className="col-span-12 md:col-span-3 glass-card flex flex-col">
          <h3 className="font-headline-sm text-headline-sm font-semibold mb-md text-on-surface border-b border-surface-container pb-2">
            Device Info
          </h3>
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Name</span>
              <span className="font-body-md text-body-md text-on-surface font-medium">{device.name}</span>
            </div>
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Type</span>
              <span className="font-body-md text-body-md text-on-surface">{device.type}</span>
            </div>
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Manufacturer</span>
              <span className="font-body-md text-body-md text-on-surface">{device.manufacturer}</span>
            </div>
            <div className="flex justify-between items-center py-xs">
              <span className="font-label-md text-label-md text-on-surface-variant">MAC Address</span>
              <span className="font-mono-data text-mono-data text-on-surface text-xs bg-surface-container px-2 py-1 rounded">
                {device.mac}
              </span>
            </div>
          </div>
        </div>

        {/* Capabilities */}
        <div className="col-span-12 md:col-span-3 glass-card flex flex-col">
          <h3 className="font-headline-sm text-headline-sm font-semibold mb-md text-on-surface border-b border-surface-container pb-2">
            Capabilities
          </h3>
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Standard</span>
              <span className="font-mono-data text-mono-data text-primary font-bold bg-primary/10 px-2 py-0.5 rounded">
                {device.wifiStandard}
              </span>
            </div>
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Supported Bands</span>
              <span className="font-body-md text-body-md text-on-surface">{device.supportedBands}</span>
            </div>
            <div className="flex justify-between items-center py-xs border-b border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Channel Width</span>
              <span className="font-mono-data text-mono-data text-on-surface">{device.channelWidth}</span>
            </div>
            <div className="flex justify-between items-center py-xs">
              <span className="font-label-md text-label-md text-on-surface-variant">Spatial Streams</span>
              <span className="font-mono-data text-mono-data text-on-surface">{device.spatialStreams}</span>
            </div>
          </div>
        </div>

        {/* Live Telemetry */}
        <div className="col-span-12 md:col-span-6 glass-card">
          <div className="flex justify-between items-center mb-md border-b border-surface-container pb-2">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary indicator-pulse">sensors</span>
              Live Telemetry
            </h3>
            <span className="flex items-center gap-1 font-label-md text-label-md text-primary font-semibold">
              <span className="w-2 h-2 rounded-full bg-primary indicator-pulse" />
              Streaming
            </span>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3">
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Active Band</span>
              <span className="font-mono-data text-mono-data text-error font-bold">{device.activeBand}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Link Rate</span>
              <span className="font-mono-data text-mono-data text-error font-bold">{device.linkRate}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">RSSI</span>
              <span className="font-mono-data text-mono-data text-on-surface font-medium">{device.rssi}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Retry Rate</span>
              <span className="font-mono-data text-mono-data text-error font-bold">{device.retryRate}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">SNR</span>
              <span className="font-mono-data text-mono-data text-on-surface font-medium">{device.snr}</span>
            </div>
            <div className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
              <span className="font-label-md text-label-md text-on-surface-variant">Packet Loss</span>
              <span className="font-mono-data text-mono-data text-on-surface font-medium">{device.packetLoss}</span>
            </div>
            <div className="col-span-2 flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container mt-1">
              <span className="font-label-md text-label-md text-on-surface-variant">
                Channel Airtime Utilization
              </span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                  <div
                    className="h-full bg-secondary"
                    style={{ width: `${device.airtimeUtilization}%` }}
                  />
                </div>
                <span className="font-mono-data text-mono-data text-on-surface font-medium">
                  {device.airtimeUtilization}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: RF Analysis & Recommendation */}

        {/* Recommendation Action */}
        <div className="col-span-12 md:col-span-6 bg-error-container/20 border-2 border-error/30 rounded-xl p-md shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none text-on-surface">
            <span className="material-symbols-outlined text-[150px]">lightbulb</span>
          </div>
          <div className="flex gap-md relative z-10">
            <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center shrink-0 shadow-md">
              <span className="material-symbols-outlined text-[24px]">priority_high</span>
            </div>
            <div>
              <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface mb-xs">
                Sub-Optimal Band Connection Detected
              </h3>
              <p className="font-body-md text-body-md text-on-surface-variant mb-md leading-relaxed">
                Your device capabilities indicate support for high-throughput{' '}
                <strong>5 GHz (Wi-Fi 6)</strong>, but it is currently associated with the congested{' '}
                <strong>2.4 GHz</strong> spectrum, artificially capping link rates at 72 Mbps.
              </p>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-sm inline-block">
                <span className="font-label-md text-label-md text-on-surface font-semibold uppercase tracking-wider block mb-2">
                  Recommended Action:
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleAction('Disconnect signal sent to AP steering manager')}
                    className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary px-4 py-2 rounded font-label-md text-label-md transition-colors shadow-sm cursor-pointer"
                  >
                    Force Disconnect &amp; Reassociate
                  </button>
                  <button
                    onClick={() => handleAction('AP Band Steering threshold updated')}
                    className="border border-outline-variant hover:bg-surface-container-high text-on-surface px-4 py-2 rounded font-label-md text-label-md transition-colors cursor-pointer"
                  >
                    Configure AP Band Steering
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RF Analysis */}
        <div className="col-span-12 md:col-span-6 glass-card">
          <h3 className="font-headline-sm text-headline-sm font-semibold mb-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-tertiary-container">waves</span>
            RF Environment Analysis
          </h3>
          <div className="space-y-md mt-sm">
            {/* Signal Strength */}
            <div>
              <div className="flex justify-between items-end mb-1">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase">
                  Signal Strength (RSSI)
                </span>
                <span className="font-mono-data text-mono-data text-on-surface font-bold">
                  {device.rssi}
                </span>
              </div>
              <div className="flex h-3 rounded-full overflow-hidden bg-surface-container-high border border-outline-variant">
                <div
                  className="h-full bg-gradient-to-r from-error via-tertiary-container to-secondary"
                  style={{ width: '45%' }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-outline mt-1 font-mono-data">
                <span>-90 (Weak)</span>
                <span>-67 (Fair)</span>
                <span>-30 (Excellent)</span>
              </div>
            </div>

            {/* SNR */}
            <div>
              <div className="flex justify-between items-end mb-1">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase">
                  Signal-to-Noise Ratio (SNR)
                </span>
                <span className="font-mono-data text-mono-data text-on-surface font-bold">
                  {device.snr}
                </span>
              </div>
              <div className="flex h-3 rounded-full overflow-hidden bg-surface-container-high border border-outline-variant">
                <div className="h-full bg-secondary opacity-80" style={{ width: '60%' }} />
              </div>
              <div className="flex justify-between text-[10px] text-outline mt-1 font-mono-data">
                <span>0 (No Signal)</span>
                <span>20 (Good)</span>
                <span>40+ (Perfect)</span>
              </div>
            </div>

            {/* Environment Estimator */}
            <div className="bg-surface-container rounded p-sm border border-outline-variant grid grid-cols-2 gap-4 mt-sm">
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1 mb-1">
                  <span className="material-symbols-outlined text-[16px]">straighten</span>
                  Est. Distance to AP
                </span>
                <span className="font-body-md text-body-md text-on-surface">{device.estDistance}</span>
              </div>
              <div className="flex flex-col">
                <span className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1 mb-1">
                  <span className="material-symbols-outlined text-[16px]">wall_art</span>
                  Barrier Impact
                </span>
                <span className="font-body-md text-body-md text-on-surface font-medium text-tertiary-container">
                  {device.barrierImpact}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
