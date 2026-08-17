'use client';

import { useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout';
import { SAMPLE_DEVICES, Device } from '@/lib/data';

export default function DevicesPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBand, setFilterBand] = useState<string>('ALL');

  const filteredDevices = SAMPLE_DEVICES.filter((device) => {
    const matchesSearch =
      device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.mac.toLowerCase().includes(searchTerm.toLowerCase()) ||
      device.type.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesBand =
      filterBand === 'ALL' || device.activeBand.includes(filterBand);

    return matchesSearch && matchesBand;
  });

  return (
    <DashboardLayout title="Connected Devices" onSearch={(term) => setSearchTerm(term)}>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-md mb-xs">
        <div>
          <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-xs tracking-tight">
            Connected Devices
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Real-time monitoring and analysis of client connectivity.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-sm">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search devices..."
              className="pl-10 pr-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-md text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-shadow shadow-sm"
            />
          </div>
          <button
            onClick={() =>
              setFilterBand((prev) => (prev === 'ALL' ? '5GHz' : prev === '5GHz' ? '2.4GHz' : 'ALL'))
            }
            className="flex items-center gap-xs px-4 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg font-label-md text-label-md text-on-surface hover:bg-surface-container-high transition-colors shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">filter_list</span>
            Filter: {filterBand}
          </button>
        </div>
      </div>

      {/* Devices Table Card */}
      <div className="bg-surface-container-lowest rounded-xl shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border border-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low font-label-md text-label-md text-on-surface-variant">
                <th className="p-sm font-semibold">Device</th>
                <th className="p-sm font-semibold">Type</th>
                <th className="p-sm font-semibold">Wi-Fi Std</th>
                <th className="p-sm font-semibold">Bands</th>
                <th className="p-sm font-semibold text-right">RSSI</th>
                <th className="p-sm font-semibold text-right">SNR</th>
                <th className="p-sm font-semibold text-right">Rate</th>
                <th className="p-sm font-semibold text-center">Health</th>
                <th className="p-sm font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="font-body-md text-body-md">
              {filteredDevices.map((device: Device) => {
                const getStatusBadge = (status: Device['status']) => {
                  switch (status) {
                    case 'Optimal':
                      return (
                        <span className="px-2 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-semibold">
                          Optimal
                        </span>
                      );
                    case 'Band Mismatch':
                      return (
                        <span className="px-2 py-1 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-full text-xs font-semibold">
                          Band Mismatch
                        </span>
                      );
                    case 'Legacy Client':
                      return (
                        <span className="px-2 py-1 bg-surface-container-low text-on-surface-variant border border-outline-variant rounded-full text-xs font-semibold">
                          Legacy Client
                        </span>
                      );
                    case 'Weak Signal':
                      return (
                        <span className="px-2 py-1 bg-error-container text-on-error-container border border-error/20 rounded-full text-xs font-semibold">
                          Weak Signal
                        </span>
                      );
                    case 'Congestion':
                      return (
                        <span className="px-2 py-1 bg-orange-50 text-orange-700 border border-orange-200 rounded-full text-xs font-semibold">
                          Congestion
                        </span>
                      );
                    default:
                      return null;
                  }
                };

                const getHealthBadge = (score: number) => {
                  if (score >= 90)
                    return 'bg-green-100 text-green-700';
                  if (score >= 70)
                    return 'bg-yellow-100 text-yellow-700';
                  if (score >= 60)
                    return 'bg-amber-100 text-amber-700';
                  return 'bg-error-container text-on-error-container';
                };

                return (
                  <tr
                    key={device.id}
                    className="border-b border-outline-variant hover:bg-surface-bright transition-colors group cursor-pointer"
                  >
                    <td className="p-sm">
                      <Link href={`/devices/${device.id}`} className="block">
                        <div className="font-semibold text-on-surface hover:text-primary transition-colors">
                          {device.name}
                        </div>
                        <div className="text-xs text-on-surface-variant font-mono-data">
                          {device.mac}
                        </div>
                      </Link>
                    </td>
                    <td className="p-sm">
                      <div className="flex items-center gap-xs text-on-surface-variant">
                        <span className="material-symbols-outlined text-lg">{device.icon}</span>
                        <span>{device.type}</span>
                      </div>
                    </td>
                    <td className="p-sm">{device.wifiStandard}</td>
                    <td className="p-sm">
                      <span className="px-2 py-1 bg-surface-container-high rounded text-xs">
                        {device.supportedBands}
                      </span>
                      <span
                        className={`font-bold ml-1 ${
                          device.activeBand.includes('5')
                            ? 'text-primary'
                            : device.activeBand.includes('2.4')
                            ? 'text-tertiary'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        {device.activeBand}
                      </span>
                    </td>
                    <td
                      className={`p-sm text-right font-mono-data ${
                        device.rssiValue < -75 ? 'text-error font-bold' : 'text-on-surface'
                      }`}
                    >
                      {device.rssi}
                    </td>
                    <td
                      className={`p-sm text-right font-mono-data ${
                        device.snrValue < 15 ? 'text-error font-bold' : 'text-on-surface'
                      }`}
                    >
                      {device.snr}
                    </td>
                    <td className="p-sm text-right font-mono-data text-on-surface">
                      {device.linkRate}
                    </td>
                    <td className="p-sm text-center">
                      <span
                        className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-bold text-xs ${getHealthBadge(
                          device.healthScore
                        )}`}
                      >
                        {device.healthScore}
                      </span>
                    </td>
                    <td className="p-sm">{getStatusBadge(device.status)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="p-sm border-t border-outline-variant bg-surface-container-lowest flex justify-between items-center text-body-md text-on-surface-variant">
          <span>
            Showing 1-{filteredDevices.length} of {SAMPLE_DEVICES.length} devices
          </span>
          <div className="flex gap-2">
            <button className="p-1 rounded hover:bg-surface-container-high disabled:opacity-50">
              <span className="material-symbols-outlined text-sm">chevron_left</span>
            </button>
            <button className="p-1 rounded hover:bg-surface-container-high">
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
