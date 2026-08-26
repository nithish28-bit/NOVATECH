'use client';

import { useState, use } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import ActionModal from '@/components/ActionModal';
import { SAMPLE_DEVICES } from '@/lib/data';
import { useLiveData } from '@/lib/use-live-data';
import { runAllDiagnostics } from '@/lib/diagnostic-engine';
import type { Device } from '@/lib/types';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function DeviceDiagnosticsPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const deviceId = resolvedParams.id;

  const { devices: liveDevices, isLive } = useLiveData(3000);

  // Try to find device in live data first, fall back to sample data
  const initialDevice =
    liveDevices.find((d) => d.id === deviceId) ||
    SAMPLE_DEVICES.find((d) => d.id === deviceId) ||
    (liveDevices.length > 0 ? liveDevices[0] : SAMPLE_DEVICES[0]);

  const device = initialDevice;
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionDone, setActionDone] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    open: boolean;
    title: string;
    description: string;
    impact?: string;
    onConfirm: () => void;
  }>({ open: false, title: '', description: '', onConfirm: () => {} });

  const diagnostics = runAllDiagnostics(device);
  const triggeredRules = diagnostics.filter((d) => d.triggered);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 800);
  };

  const handleAction = (message: string) => {
    setActionDone(message);
    setTimeout(() => setActionDone(null), 3000);
  };

  const openActionModal = (title: string, desc: string, impact: string, message: string) => {
    setModalState({
      open: true,
      title,
      description: desc,
      impact,
      onConfirm: () => handleAction(message),
    });
  };

  const linkEfficiency = Math.round((device.linkRateValue / device.maxTheoreticalRateValue) * 100);
  const performanceGap = device.maxTheoreticalRateValue - device.linkRateValue;

  return (
    <DashboardLayout title="Device Diagnostics">
      {/* Action Modal */}
      <ActionModal
        isOpen={modalState.open}
        onClose={() => setModalState({ ...modalState, open: false })}
        onConfirm={modalState.onConfirm}
        title={modalState.title}
        description={modalState.description}
        impact={modalState.impact}
        actionLabel="Execute"
      />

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
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 min-w-[3.5rem] rounded-xl bg-primary-fixed border border-primary-fixed-dim flex items-center justify-center text-primary shadow-sm flex-shrink-0">
              <span className="material-symbols-outlined text-[32px] fill-icon">
                {device.icon}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-on-surface flex items-center gap-3 flex-wrap">
                {device.name}
                <span className={`px-2.5 py-1 rounded text-[11px] font-bold tracking-wide uppercase flex items-center gap-1.5 border ${
                  device.status === 'Optimal'
                    ? 'bg-green-50 text-green-700 border-green-200'
                    : device.status === 'Weak Signal'
                    ? 'bg-error-container text-on-error-container border-error/20'
                    : device.status === 'Band Mismatch'
                    ? 'bg-yellow-50 text-yellow-700 border-yellow-200'
                    : device.status === 'Legacy Client'
                    ? 'bg-surface-container text-on-surface-variant border-outline-variant'
                    : 'bg-orange-50 text-orange-700 border-orange-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full indicator-pulse ${
                    device.status === 'Optimal' ? 'bg-green-600' : device.status === 'Weak Signal' ? 'bg-error' : 'bg-yellow-600'
                  }`} />
                  {device.status}
                </span>
              </h2>
              <p className="font-mono-data text-sm text-on-surface-variant mt-1">
                IP: {device.ip} • AP: {device.ap} • MAC: {device.mac}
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
            Refresh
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
              <div className={`font-display-lg text-display-lg font-bold flex items-baseline gap-1 ${
                device.healthScore >= 80 ? 'text-green-600' : device.healthScore >= 60 ? 'text-yellow-600' : 'text-error'
              }`}>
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
              Gap: <span className="text-error font-bold">{performanceGap} Mbps</span>
            </div>
          </div>
          <div className="mt-xl relative">
            {/* Theoretical Bar (Background) */}
            <div className="relative w-full h-8 bg-surface-container-high rounded-full overflow-hidden border border-outline-variant shadow-inner">
              {/* Actual Bar (Foreground) */}
              <div
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-error to-tertiary-container rounded-full transition-all duration-500"
                style={{ width: `${linkEfficiency}%` }}
              />
              {/* Marker line */}
              <div
                className="absolute top-0 h-full w-[2px] bg-on-error z-10 indicator-pulse"
                style={{ left: `${linkEfficiency}%` }}
              />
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
            {[
              ['Name', device.name],
              ['Type', device.type],
              ['Manufacturer', device.manufacturer || '-'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between items-center py-xs border-b border-surface-container">
                <span className="font-label-md text-label-md text-on-surface-variant">{label}</span>
                <span className="font-body-md text-body-md text-on-surface font-medium">{val}</span>
              </div>
            ))}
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
            {[
              ['Supported Bands', device.supportedBands],
              ['Channel Width', device.channelWidth || '-'],
              ['Spatial Streams', device.spatialStreams || '-'],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between items-center py-xs border-b border-surface-container last:border-b-0">
                <span className="font-label-md text-label-md text-on-surface-variant">{label}</span>
                <span className="font-mono-data text-mono-data text-on-surface">{val}</span>
              </div>
            ))}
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
            {[
              ['Active Band', device.activeBand, true],
              ['Link Rate', device.linkRate, true],
              ['RSSI', device.rssi, false],
              ['Retry Rate', device.retryRate || '-', true],
              ['SNR', device.snr, false],
              ['Packet Loss', device.packetLoss || '-', false],
            ].map(([label, val, isHighlight]) => (
              <div key={label as string} className="flex justify-between items-center bg-surface-container-low p-2 rounded border border-surface-container">
                <span className="font-label-md text-label-md text-on-surface-variant">{label as string}</span>
                <span className={`font-mono-data text-mono-data font-bold ${isHighlight ? 'text-error' : 'text-on-surface'}`}>
                  {val as string}
                </span>
              </div>
            ))}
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

        {/* Row 3: Triggered Diagnostic Rules */}
        {triggeredRules.length > 0 && (
          <div className="col-span-12 bg-error-container/20 border-2 border-error/30 rounded-xl p-md shadow-sm relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none text-on-surface">
              <span className="material-symbols-outlined text-[150px]">lightbulb</span>
            </div>
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface mb-md flex items-center gap-2">
              <span className="material-symbols-outlined text-error">priority_high</span>
              Triggered Diagnostic Rules ({triggeredRules.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md relative z-10">
              {triggeredRules.map((rule) => (
                <div
                  key={rule.ruleId}
                  className="bg-surface-container-lowest border border-outline-variant rounded-lg p-sm"
                >
                  <div className="flex items-center gap-xs mb-xs">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      rule.severity === 'critical'
                        ? 'bg-error text-on-error'
                        : rule.severity === 'warning'
                        ? 'bg-tertiary-container text-white'
                        : 'bg-secondary text-on-primary'
                    }`}>
                      {rule.severity}
                    </span>
                    <span className="font-label-md text-label-md font-semibold text-on-surface">{rule.ruleName}</span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface-variant mb-xs text-[13px]">{rule.description}</p>
                  <p className="font-body-md text-[12px] text-primary italic mb-sm">{rule.recommendation}</p>
                  {rule.actionCommand && (
                    <button
                      onClick={() =>
                        openActionModal(
                          rule.ruleName,
                          rule.recommendation,
                          rule.impact,
                          `${rule.ruleName} action executed for ${device.name}`
                        )
                      }
                      className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary px-3 py-1.5 rounded font-label-md text-label-md transition-colors shadow-sm cursor-pointer text-sm"
                    >
                      Apply Fix
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Row 4: RF Analysis */}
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
                  style={{ width: `${Math.min(100, ((device.rssiValue + 90) / 60) * 100)}%` }}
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
                <div
                  className="h-full bg-secondary opacity-80"
                  style={{ width: `${Math.min(100, (device.snrValue / 50) * 100)}%` }}
                />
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

        {/* Quick Actions Panel */}
        <div className="col-span-12 md:col-span-6 glass-card flex flex-col">
          <h3 className="font-headline-sm text-headline-sm font-semibold mb-md text-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">bolt</span>
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm flex-grow">
            {[
              {
                icon: 'swap_horiz',
                label: 'Force Band Steering',
                desc: 'Move to optimal band',
                msg: 'Band steering signal sent to AP',
                color: 'bg-primary',
              },
              {
                icon: 'restart_alt',
                label: 'Reconnect Device',
                desc: 'Disconnect & reassociate',
                msg: 'Disconnect signal sent to AP',
                color: 'bg-secondary',
              },
              {
                icon: 'tune',
                label: 'Optimize Channel',
                desc: 'Switch to cleanest channel',
                msg: 'Channel optimization initiated',
                color: 'bg-tertiary',
              },
              {
                icon: 'hub',
                label: 'Isolate to IoT VLAN',
                desc: 'Separate legacy traffic',
                msg: 'Device queued for IoT VLAN',
                color: 'bg-error',
              },
            ].map((action) => (
              <button
                key={action.label}
                onClick={() =>
                  openActionModal(
                    action.label,
                    action.desc,
                    `This action will be applied to ${device.name} on ${device.ap}.`,
                    action.msg
                  )
                }
                className="flex items-center gap-sm p-sm bg-surface-container-low border border-outline-variant rounded-lg hover:bg-surface-container-high hover:border-primary/30 transition-all cursor-pointer text-left group"
              >
                <div className={`w-10 h-10 rounded-lg ${action.color} text-white flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform`}>
                  <span className="material-symbols-outlined text-[20px]">{action.icon}</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md font-semibold text-on-surface">{action.label}</p>
                  <p className="font-body-md text-[11px] text-on-surface-variant">{action.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
