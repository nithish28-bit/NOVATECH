'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import { INITIAL_NETWORK_STATS, DIAGNOSTICS_FEED } from '@/lib/data';

export default function DashboardPage() {
  const [stats] = useState(INITIAL_NETWORK_STATS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 800);
  };

  return (
    <DashboardLayout title="Dashboard Overview">
      {/* Page Headline & Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-md">
        <div className="max-w-2xl">
          <h2 className="font-display-lg text-display-lg font-bold text-on-background mb-xs tracking-tight">
            Network Telemetry
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Don&apos;t just detect slow Wi-Fi. Understand why it&apos;s slow and how to fix it.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-xs bg-primary text-on-primary px-lg py-sm rounded-lg font-label-md text-label-md hover:bg-on-primary-fixed-variant transition-colors active:scale-95 duration-150 shadow-sm flex-shrink-0 self-start md:self-end cursor-pointer"
        >
          <span className={`material-symbols-outlined text-sm ${isRefreshing ? 'animate-spin' : ''}`}>
            refresh
          </span>
          {isRefreshing ? 'Refreshing...' : 'Refresh Telemetry'}
        </button>
      </div>

      {/* Top Section: Key Stats (Bento Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-md">
        {/* Health Score */}
        <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-container rounded-full blur-3xl opacity-20 -mr-10 -mt-10 pointer-events-none" />
          <div className="flex justify-between items-start mb-sm relative z-10">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Network Health</h3>
            <span className="material-symbols-outlined text-primary">health_and_safety</span>
          </div>
          <div className="flex items-end gap-sm relative z-10">
            <span className="font-display-lg text-display-lg font-bold text-primary tracking-tighter">
              {stats.healthScore}%
            </span>
            <div className="flex items-center text-primary font-label-md text-label-md bg-secondary-fixed px-2 py-1 rounded mb-1">
              <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
              <span>{stats.healthTrend}</span>
            </div>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant mt-xs relative z-10">
            Sub-optimal performance detected.
          </p>
        </div>

        {/* Total Devices */}
        <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant flex flex-col justify-between">
          <div className="flex justify-between items-start mb-sm">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Total Devices</h3>
            <span className="material-symbols-outlined text-on-surface-variant">devices</span>
          </div>
          <div className="flex items-end gap-sm">
            <span className="font-display-lg text-display-lg font-bold text-on-background tracking-tighter">
              {stats.totalDevices}
            </span>
          </div>
          <div className="mt-xs flex items-center gap-xs">
            <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden flex">
              <div className="h-full bg-primary" style={{ width: '80%' }} />
              <div className="h-full bg-tertiary-container" style={{ width: '12%' }} />
              <div className="h-full bg-error" style={{ width: '8%' }} />
            </div>
          </div>
        </div>

        {/* Healthy & Warning Combo */}
        <div className="grid grid-cols-2 gap-sm xl:col-span-2">
          <div className="bg-surface-container-lowest rounded-xl p-md shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant flex flex-col justify-center items-center text-center">
            <span className="material-symbols-outlined text-primary text-3xl mb-xs">check_circle</span>
            <span className="font-display-lg text-headline-md font-bold text-on-background">{stats.healthyCount}</span>
            <span className="font-label-md text-label-md text-on-surface-variant mt-1">Healthy</span>
          </div>
          <div className="flex flex-col gap-sm">
            <div className="bg-surface-container-lowest rounded-xl p-sm shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant flex items-center justify-between flex-1 px-md">
              <div className="flex items-center gap-xs">
                <span className="material-symbols-outlined text-tertiary-container text-xl">warning</span>
                <span className="font-label-md text-label-md text-on-surface-variant">Warning</span>
              </div>
              <span className="font-headline-md text-headline-md font-bold text-on-background">{stats.warningCount}</span>
            </div>
            <div className="bg-error-container rounded-xl p-sm shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-error/20 flex items-center justify-between flex-1 px-md">
              <div className="flex items-center gap-xs">
                <span className="material-symbols-outlined text-error text-xl">error</span>
                <span className="font-label-md text-label-md text-on-error-container font-semibold">Critical</span>
              </div>
              <span className="font-headline-md text-headline-md font-bold text-error">{stats.criticalCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Section: Visualizations & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-md">
        {/* Band Distribution Chart */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant lg:col-span-2 flex flex-col h-full overflow-hidden">
          <div className="p-md border-b border-outline-variant flex justify-between items-center bg-surface-bright">
            <div>
              <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">
                Band Distribution &amp; Utilization
              </h3>
              <p className="font-body-md text-[13px] text-on-surface-variant mt-1">
                Current spectrum load across active frequencies.
              </p>
            </div>
            <Link
              href="/devices"
              className="text-primary font-label-md text-label-md hover:underline flex items-center gap-xs"
            >
              Details <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
            </Link>
          </div>
          <div className="p-md flex-grow bg-data-grid relative flex items-end gap-md px-xl overflow-hidden" style={{ minHeight: '320px' }}>
            {/* Y-Axis labels */}
            <div className="absolute left-4 top-4 bottom-16 flex flex-col justify-between text-on-surface-variant font-mono-data text-[10px] opacity-70 z-10">
              <span>100%</span>
              <span>75%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            {/* Bars container — fixed height so percentage bars stay bounded */}
            <div className="flex items-end gap-md w-full ml-8" style={{ height: '240px' }}>
              {/* 2.4GHz Bar */}
              <div className="flex-1 flex flex-col items-center justify-end h-full group">
                <div
                  className="w-full max-w-[80px] bg-error-container rounded-t-md relative transition-all duration-300 group-hover:bg-error/30 border-t-2 border-error"
                  style={{ height: '85%' }}
                >
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 font-mono-data text-error font-bold text-sm whitespace-nowrap">
                    85%
                  </div>
                </div>
                <div className="mt-sm text-center">
                  <p className="font-semibold text-on-surface text-sm">2.4 GHz</p>
                  <p className="text-[11px] text-on-surface-variant">Congested</p>
                </div>
              </div>

              {/* 5GHz Bar */}
              <div className="flex-1 flex flex-col items-center justify-end h-full group">
                <div
                  className="w-full max-w-[80px] bg-primary-fixed rounded-t-md relative transition-all duration-300 group-hover:bg-primary/30 border-t-2 border-primary"
                  style={{ height: '45%' }}
                >
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 font-mono-data text-primary font-bold text-sm whitespace-nowrap">
                    45%
                  </div>
                </div>
                <div className="mt-sm text-center">
                  <p className="font-semibold text-on-surface text-sm">5 GHz</p>
                  <p className="text-[11px] text-on-surface-variant">Optimal</p>
                </div>
              </div>

              {/* 6GHz Bar */}
              <div className="flex-1 flex flex-col items-center justify-end h-full group">
                <div
                  className="w-full max-w-[80px] bg-surface-container-high rounded-t-md relative transition-all duration-300 group-hover:bg-outline-variant/50 border-t-2 border-outline"
                  style={{ height: '12%' }}
                >
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 font-mono-data text-on-surface-variant font-bold text-sm whitespace-nowrap">
                    12%
                  </div>
                </div>
                <div className="mt-sm text-center">
                  <p className="font-semibold text-on-surface text-sm">6 GHz</p>
                  <p className="text-[11px] text-on-surface-variant">Underutilized</p>
                </div>
              </div>
            </div>

            {/* Baseline */}
            <div className="absolute bottom-14 left-12 right-4 h-[1px] bg-outline-variant" />
          </div>
        </div>

        {/* Network Status Summary */}
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant flex flex-col h-full">
          <div className="p-md border-b border-outline-variant bg-surface-bright">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Overall Status</h3>
          </div>
          <div className="p-md flex-grow flex flex-col gap-md">
            {/* AI Insight Card */}
            <div className="bg-secondary-fixed/30 border border-secondary-fixed-dim rounded-lg p-sm flex gap-sm items-start">
              <span className="material-symbols-outlined text-secondary mt-0.5">auto_awesome</span>
              <div>
                <p className="font-label-md text-label-md text-on-surface font-semibold mb-1">
                  AI Recommendation
                </p>
                <p className="font-body-md text-on-surface-variant text-[13px] leading-relaxed">
                  {stats.aiRecommendation}
                </p>
              </div>
            </div>

            {/* Metric List */}
            <div className="flex flex-col gap-xs mt-auto">
              <div className="flex justify-between items-center py-xs border-b border-surface-container-high">
                <span className="font-body-md text-on-surface-variant">Avg Latency</span>
                <span className="font-mono-data text-mono-data text-on-surface font-medium">{stats.avgLatency}</span>
              </div>
              <div className="flex justify-between items-center py-xs border-b border-surface-container-high">
                <span className="font-body-md text-on-surface-variant">Packet Loss</span>
                <span className="font-mono-data text-mono-data text-on-surface font-medium">{stats.packetLoss}</span>
              </div>
              <div className="flex justify-between items-center py-xs border-b border-surface-container-high">
                <span className="font-body-md text-on-surface-variant">Throughput</span>
                <span className="font-mono-data text-mono-data text-on-surface font-medium">{stats.throughput}</span>
              </div>
              <div className="flex justify-between items-center py-xs">
                <span className="font-body-md text-on-surface-variant">Active Channels</span>
                <span className="font-mono-data text-mono-data text-on-surface font-medium">{stats.activeChannels}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Quick Diagnostics Feed */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant overflow-hidden">
        <div className="p-md border-b border-outline-variant bg-surface-bright flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface">Quick Diagnostics</h3>
          <span className="font-label-md text-label-md text-on-surface-variant bg-surface-container-high px-2 py-1 rounded">
            Live Feed
          </span>
        </div>
        <div className="flex flex-col divide-y divide-outline-variant">
          {DIAGNOSTICS_FEED.map((item) => (
            <div key={item.id} className="p-md flex items-start gap-md hover:bg-surface-bright transition-colors">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border ${
                  item.severity === 'critical'
                    ? 'bg-error-container border-error/20 text-error'
                    : item.severity === 'warning'
                    ? 'bg-tertiary-fixed border-tertiary/20 text-tertiary'
                    : 'bg-secondary-fixed border-secondary/20 text-secondary'
                }`}
              >
                <span className="material-symbols-outlined">{item.icon}</span>
              </div>
              <div className="flex-grow">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-label-md text-label-md font-semibold text-on-surface">{item.title}</h4>
                  <span className="font-mono-data text-[11px] text-on-surface-variant">{item.timestamp}</span>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant mb-sm">{item.description}</p>
                {item.actionText && (
                  <Link
                    href="/devices"
                    className="font-label-md text-label-md text-primary hover:text-on-primary-fixed-variant border border-outline-variant px-sm py-1 rounded hover:bg-surface-container-low transition-colors inline-block"
                  >
                    {item.actionText}
                  </Link>
                )}
                {item.impactedDevices && (
                  <div className="flex gap-2 flex-wrap">
                    {item.impactedDevices.map((dev) => (
                      <span
                        key={dev}
                        className="font-mono-data text-[11px] bg-surface-container-high px-2 py-1 rounded border border-outline-variant text-on-surface-variant"
                      >
                        {dev}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="p-sm bg-surface-container-lowest border-t border-outline-variant text-center">
          <Link href="/devices" className="font-label-md text-label-md text-primary hover:underline font-semibold">
            View Full Diagnostics Log
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
