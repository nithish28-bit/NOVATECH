'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import { useLiveData } from '@/lib/use-live-data';
import type { Device } from '@/lib/types';

type SortKey = 'health' | 'rssi' | 'linkRate' | 'name';
type ViewMode = 'table' | 'grid';

export default function DevicesPage() {
  const { devices: liveDevices, isLive, isLoading, lastUpdate, refresh } = useLiveData(3000);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBand, setFilterBand] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [sortKey, setSortKey] = useState<SortKey>('health');
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filteredDevices = useMemo(() => {
    let devices = [...liveDevices];

    // Search
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      devices = devices.filter(
        (d) =>
          d.name.toLowerCase().includes(term) ||
          d.mac.toLowerCase().includes(term) ||
          d.ip.toLowerCase().includes(term) ||
          d.type.toLowerCase().includes(term) ||
          (d.manufacturer?.toLowerCase().includes(term) ?? false) ||
          d.ap.toLowerCase().includes(term)
      );
    }

    // Band filter
    if (filterBand !== 'ALL') {
      devices = devices.filter((d) => d.activeBand.includes(filterBand));
    }

    // Status filter
    if (filterStatus !== 'ALL') {
      devices = devices.filter((d) => d.status === filterStatus);
    }

    // Type filter
    if (filterType !== 'ALL') {
      devices = devices.filter((d) => d.type === filterType);
    }

    // Sort
    switch (sortKey) {
      case 'health':
        devices.sort((a, b) => a.healthScore - b.healthScore);
        break;
      case 'rssi':
        devices.sort((a, b) => a.rssiValue - b.rssiValue);
        break;
      case 'linkRate':
        devices.sort((a, b) => b.linkRateValue - a.linkRateValue);
        break;
      case 'name':
        devices.sort((a, b) => a.name.localeCompare(b.name));
        break;
    }

    return devices;
  }, [liveDevices, searchTerm, filterBand, filterStatus, filterType, sortKey]);

  const statusBadge = (device: Device) => {
    const colors: Record<string, string> = {
      Optimal: 'bg-green-50 text-green-700 border-green-200',
      'Band Mismatch': 'bg-yellow-50 text-yellow-700 border-yellow-200',
      'Legacy Client': 'bg-surface-container-low text-on-surface-variant border-outline-variant',
      'Weak Signal': 'bg-red-50 text-red-700 border-red-200',
      Congestion: 'bg-orange-50 text-orange-700 border-orange-200',
    };
    return (
      <span className={`px-2 py-1 ${colors[device.status] || ''} rounded-full text-xs font-semibold border`}>
        {device.status}
      </span>
    );
  };

  const healthColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-error';
  };

  const uniqueTypes = [...new Set(liveDevices.map((d) => d.type))];

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refresh();
    setTimeout(() => setIsRefreshing(false), 400);
  };

  return (
    <DashboardLayout title="Connected Devices" onSearch={(term) => setSearchTerm(term)}>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-md mb-xs">
        <div>
          <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-xs tracking-tight">
            Connected Devices
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            {isLive ? (
              <>
                <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1 animate-pulse" />
                Live monitoring — {liveDevices.length} clients detected
                {lastUpdate && (
                  <span className="text-xs ml-2 opacity-60">
                    Updated {lastUpdate.toLocaleTimeString()}
                  </span>
                )}
              </>
            ) : isLoading ? (
              'Connecting to backend...'
            ) : (
              <>
                <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 mr-1" />
                Sample data — start backend for live telemetry
              </>
            )}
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

      {/* Live Status Banner */}
      {isLive && (
        <div className="bg-green-50 border border-green-200 rounded-lg px-md py-sm flex items-center gap-sm mb-xs">
          <span className="material-symbols-outlined text-green-600 text-lg">cell_tower</span>
          <span className="text-green-700 font-label-md text-label-md font-semibold">
            Live Telemetry Active
          </span>
          <span className="text-green-600 text-xs">
            — Polling every 3 seconds from local network scanner
          </span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-surface-container-lowest rounded-xl p-sm border border-outline-variant shadow-sm flex flex-wrap items-center gap-sm">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-sm">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, MAC, IP, AP..."
            className="pl-9 pr-4 py-2 w-full bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow text-sm"
          />
        </div>

        {/* Band */}
        <select
          value={filterBand}
          onChange={(e) => setFilterBand(e.target.value)}
          className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface cursor-pointer"
        >
          <option value="ALL">All Bands</option>
          <option value="2.4GHz">2.4 GHz</option>
          <option value="5GHz">5 GHz</option>
          <option value="6GHz">6 GHz</option>
        </select>

        {/* Status */}
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface cursor-pointer"
        >
          <option value="ALL">All Status</option>
          <option value="Optimal">Optimal</option>
          <option value="Band Mismatch">Band Mismatch</option>
          <option value="Legacy Client">Legacy Client</option>
          <option value="Weak Signal">Weak Signal</option>
          <option value="Congestion">Congestion</option>
        </select>

        {/* Type */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface cursor-pointer"
        >
          <option value="ALL">All Types</option>
          {uniqueTypes.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>

        {/* Sort */}
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface cursor-pointer"
        >
          <option value="health">Sort: Health ↑</option>
          <option value="rssi">Sort: RSSI ↑</option>
          <option value="linkRate">Sort: Link Rate ↓</option>
          <option value="name">Sort: Name A-Z</option>
        </select>

        {/* View Toggle */}
        <div className="flex bg-surface-container-low border border-outline-variant rounded-lg overflow-hidden">
          <button
            onClick={() => setViewMode('table')}
            className={`p-2 ${viewMode === 'table' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-high'} transition-colors cursor-pointer`}
          >
            <span className="material-symbols-outlined text-sm">table_rows</span>
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 ${viewMode === 'grid' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-high'} transition-colors cursor-pointer`}
          >
            <span className="material-symbols-outlined text-sm">grid_view</span>
          </button>
        </div>

        <span className="font-label-md text-label-md text-on-surface-variant ml-auto">
          {filteredDevices.length} devices
        </span>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center py-xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          <span className="ml-3 text-on-surface-variant">Connecting to backend...</span>
        </div>
      )}

      {/* TABLE VIEW */}
      {!isLoading && viewMode === 'table' && (
        <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container-low font-label-md text-label-md text-on-surface-variant">
                  <th className="p-sm font-semibold">Device</th>
                  <th className="p-sm font-semibold">Type</th>
                  <th className="p-sm font-semibold">Wi-Fi Std</th>
                  <th className="p-sm font-semibold">Band</th>
                  <th className="p-sm font-semibold text-right">RSSI</th>
                  <th className="p-sm font-semibold text-right">SNR</th>
                  <th className="p-sm font-semibold text-right">Link Rate</th>
                  <th className="p-sm font-semibold text-center">Health</th>
                  <th className="p-sm font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="font-body-md text-body-md">
                {filteredDevices.map((device: Device) => (
                  <tr
                    key={device.id}
                    className="border-b border-outline-variant hover:bg-surface-bright transition-colors group"
                  >
                    <td className="p-sm">
                      <Link href={`/devices/${device.id}`} className="flex items-center gap-sm group-hover:text-primary transition-colors">
                        <span className="material-symbols-outlined text-primary text-xl">{device.icon}</span>
                        <div>
                          <p className="font-semibold text-on-surface">{device.name}</p>
                          <p className="font-mono-data text-[10px] text-on-surface-variant">{device.mac}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="p-sm text-on-surface-variant">{device.type}</td>
                    <td className="p-sm">
                      <span className="font-mono-data text-primary bg-primary/5 px-1.5 py-0.5 rounded text-xs font-semibold">
                        {device.wifiStandard}
                      </span>
                    </td>
                    <td className="p-sm font-mono-data text-on-surface">{device.activeBand}</td>
                    <td className="p-sm text-right font-mono-data text-on-surface">{device.rssi}</td>
                    <td className="p-sm text-right font-mono-data text-on-surface">{device.snr}</td>
                    <td className="p-sm text-right">
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="font-mono-data text-on-surface font-medium">{device.linkRate}</span>
                        <div className="w-16 h-1 bg-surface-container-high rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{ width: `${Math.min(100, (device.linkRateValue / device.maxTheoreticalRateValue) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-sm text-center">
                      <span className={`font-mono-data font-bold ${healthColor(device.healthScore)}`}>
                        {device.healthScore}%
                      </span>
                    </td>
                    <td className="p-sm">{statusBadge(device)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GRID VIEW */}
      {!isLoading && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
          {filteredDevices.map((device: Device) => (
            <Link
              key={device.id}
              href={`/devices/${device.id}`}
              className="bg-surface-container-lowest rounded-xl p-md border border-outline-variant shadow-sm hover:shadow-md hover:border-primary/30 transition-all group"
            >
              <div className="flex items-center justify-between mb-sm">
                <div className="flex items-center gap-sm">
                  <div className="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center">
                    <span className="material-symbols-outlined text-primary fill-icon">{device.icon}</span>
                  </div>
                  <div>
                    <h4 className="font-label-md text-label-md font-semibold text-on-surface group-hover:text-primary transition-colors">
                      {device.name}
                    </h4>
                    <p className="font-mono-data text-[10px] text-on-surface-variant">{device.ip}</p>
                  </div>
                </div>
                {statusBadge(device)}
              </div>

              <div className="grid grid-cols-3 gap-xs mb-sm">
                <div className="bg-surface-container-low rounded px-2 py-1 text-center">
                  <p className="text-[10px] text-on-surface-variant">Health</p>
                  <p className={`font-mono-data font-bold text-sm ${healthColor(device.healthScore)}`}>{device.healthScore}%</p>
                </div>
                <div className="bg-surface-container-low rounded px-2 py-1 text-center">
                  <p className="text-[10px] text-on-surface-variant">RSSI</p>
                  <p className="font-mono-data font-medium text-sm text-on-surface">{device.rssiValue}</p>
                </div>
                <div className="bg-surface-container-low rounded px-2 py-1 text-center">
                  <p className="text-[10px] text-on-surface-variant">Band</p>
                  <p className="font-mono-data font-medium text-sm text-on-surface">{device.activeBand.replace('GHz', '')}</p>
                </div>
              </div>

              {/* Performance delta bar */}
              <div>
                <div className="flex justify-between text-[10px] text-on-surface-variant mb-1">
                  <span>{device.linkRate}</span>
                  <span>{device.maxTheoreticalRate}</span>
                </div>
                <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all"
                    style={{ width: `${Math.min(100, (device.linkRateValue / device.maxTheoreticalRateValue) * 100)}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
