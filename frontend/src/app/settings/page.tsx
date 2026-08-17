'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { DEFAULT_SETTINGS } from '@/lib/types';
import type { AppSettings, IntegrationMode } from '@/lib/types';

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>({ ...DEFAULT_SETTINGS });
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const updateSetting = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    setSaveStatus('Settings saved successfully.');
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const handleExport = (format: 'json' | 'csv') => {
    setSaveStatus(`Diagnostic report exported as ${format.toUpperCase()}.`);
    setTimeout(() => setSaveStatus(null), 3000);
  };

  const integrationModes: { mode: IntegrationMode; label: string; desc: string; icon: string }[] = [
    { mode: 'simulator', label: 'Live Simulator', desc: 'High-fidelity simulated telemetry engine', icon: 'science' },
    { mode: 'snmp', label: 'SNMP v2c/v3', desc: 'Router SNMP polling integration', icon: 'dns' },
    { mode: 'unifi', label: 'UniFi Controller', desc: 'Ubiquiti UniFi API connector', icon: 'hub' },
    { mode: 'openwrt', label: 'OpenWrt / ubus', desc: 'OpenWrt RPC API integration', icon: 'router' },
    { mode: 'local', label: 'Local Adapter', desc: 'netsh wlan / iw local probe', icon: 'laptop_mac' },
  ];

  return (
    <DashboardLayout title="Settings">
      {/* Toast */}
      {saveStatus && (
        <div className="fixed bottom-6 right-6 z-50 bg-primary text-on-primary px-lg py-sm rounded-lg shadow-lg flex items-center gap-xs font-label-md text-label-md animate-bounce">
          <span className="material-symbols-outlined">check_circle</span>
          <span>{saveStatus}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-md mb-xs">
        <div>
          <h2 className="font-display-lg text-display-lg font-bold text-on-surface mb-xs tracking-tight">
            Settings &amp; Integrations
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant">
            Configure telemetry sources, diagnostic thresholds, and export preferences.
          </p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-xs bg-primary text-on-primary px-lg py-sm rounded-lg font-label-md text-label-md hover:bg-on-primary-fixed-variant transition-colors shadow-sm cursor-pointer self-start md:self-end"
        >
          <span className="material-symbols-outlined text-sm">save</span>
          Save Settings
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-md">
        {/* Integration Mode */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="p-md border-b border-outline-variant bg-surface-bright">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">integration_instructions</span>
              Telemetry Integration Mode
            </h3>
          </div>
          <div className="p-md flex flex-col gap-sm">
            {integrationModes.map((m) => (
              <button
                key={m.mode}
                onClick={() => updateSetting('integrationMode', m.mode)}
                className={`flex items-center gap-md p-sm rounded-lg border transition-all cursor-pointer text-left ${
                  settings.integrationMode === m.mode
                    ? 'bg-primary/5 border-primary ring-1 ring-primary/30'
                    : 'border-outline-variant hover:bg-surface-container-low'
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  settings.integrationMode === m.mode
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant'
                }`}>
                  <span className="material-symbols-outlined">{m.icon}</span>
                </div>
                <div>
                  <p className="font-label-md text-label-md font-semibold text-on-surface">{m.label}</p>
                  <p className="font-body-md text-[11px] text-on-surface-variant">{m.desc}</p>
                </div>
                {settings.integrationMode === m.mode && (
                  <span className="material-symbols-outlined text-primary ml-auto fill-icon">check_circle</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Diagnostic Thresholds */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="p-md border-b border-outline-variant bg-surface-bright">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary-container">tune</span>
              Diagnostic Thresholds
            </h3>
          </div>
          <div className="p-md flex flex-col gap-lg">
            {/* RSSI Warning */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="font-label-md text-label-md text-on-surface">RSSI Warning Threshold</label>
                <span className="font-mono-data text-mono-data text-error font-bold">{settings.rssiWarningThreshold} dBm</span>
              </div>
              <input
                type="range"
                min={-90}
                max={-40}
                value={settings.rssiWarningThreshold}
                onChange={(e) => updateSetting('rssiWarningThreshold', Number(e.target.value))}
                className="w-full accent-primary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-on-surface-variant font-mono-data">
                <span>-90 dBm</span>
                <span>-40 dBm</span>
              </div>
            </div>

            {/* RSSI Critical */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="font-label-md text-label-md text-on-surface">RSSI Critical Threshold</label>
                <span className="font-mono-data text-mono-data text-error font-bold">{settings.rssiCriticalThreshold} dBm</span>
              </div>
              <input
                type="range"
                min={-95}
                max={-50}
                value={settings.rssiCriticalThreshold}
                onChange={(e) => updateSetting('rssiCriticalThreshold', Number(e.target.value))}
                className="w-full accent-error cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-on-surface-variant font-mono-data">
                <span>-95 dBm</span>
                <span>-50 dBm</span>
              </div>
            </div>

            {/* SNR Minimum */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="font-label-md text-label-md text-on-surface">SNR Minimum Threshold</label>
                <span className="font-mono-data text-mono-data text-secondary font-bold">{settings.snrMinThreshold} dB</span>
              </div>
              <input
                type="range"
                min={5}
                max={40}
                value={settings.snrMinThreshold}
                onChange={(e) => updateSetting('snrMinThreshold', Number(e.target.value))}
                className="w-full accent-secondary cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-on-surface-variant font-mono-data">
                <span>5 dB</span>
                <span>40 dB</span>
              </div>
            </div>

            {/* Retry Rate Alert */}
            <div>
              <div className="flex justify-between mb-1">
                <label className="font-label-md text-label-md text-on-surface">Retry Rate Alert Limit</label>
                <span className="font-mono-data text-mono-data text-tertiary-container font-bold">{settings.retryRateAlertLimit}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={settings.retryRateAlertLimit}
                onChange={(e) => updateSetting('retryRateAlertLimit', Number(e.target.value))}
                className="w-full accent-tertiary-container cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-on-surface-variant font-mono-data">
                <span>1%</span>
                <span>30%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Simulator Config & Export */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-md">
        {/* Simulator Settings */}
        {settings.integrationMode === 'simulator' && (
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="p-md border-b border-outline-variant bg-surface-bright">
              <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">science</span>
                Simulator Configuration
              </h3>
            </div>
            <div className="p-md flex flex-col gap-md">
              <div>
                <label className="font-label-md text-label-md text-on-surface block mb-1">Update Interval</label>
                <select
                  value={settings.simulatorInterval}
                  onChange={(e) => updateSetting('simulatorInterval', Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body-md text-on-surface cursor-pointer"
                >
                  <option value={1000}>1 second (Real-time)</option>
                  <option value={5000}>5 seconds (Default)</option>
                  <option value={10000}>10 seconds</option>
                  <option value={30000}>30 seconds</option>
                </select>
              </div>
              <div>
                <label className="font-label-md text-label-md text-on-surface block mb-1">Simulated Device Count</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={settings.simulatorDeviceCount}
                  onChange={(e) => updateSetting('simulatorDeviceCount', Number(e.target.value))}
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono-data text-on-surface"
                />
              </div>
            </div>
          </div>
        )}

        {/* Export Center */}
        <div className={`bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden ${settings.integrationMode !== 'simulator' ? 'lg:col-span-2' : ''}`}>
          <div className="p-md border-b border-outline-variant bg-surface-bright">
            <h3 className="font-headline-sm text-headline-sm font-semibold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">download</span>
              Diagnostic Export Center
            </h3>
          </div>
          <div className="p-md flex flex-col sm:flex-row gap-md">
            <button
              onClick={() => handleExport('json')}
              className="flex-1 flex items-center justify-center gap-sm p-md bg-surface-container-low border border-outline-variant rounded-lg hover:bg-surface-container-high hover:border-primary/30 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-2xl">code</span>
              <div className="text-left">
                <p className="font-label-md text-label-md font-semibold text-on-surface">Export JSON</p>
                <p className="font-body-md text-[11px] text-on-surface-variant">Full telemetry dump</p>
              </div>
            </button>
            <button
              onClick={() => handleExport('csv')}
              className="flex-1 flex items-center justify-center gap-sm p-md bg-surface-container-low border border-outline-variant rounded-lg hover:bg-surface-container-high hover:border-primary/30 transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-secondary text-2xl">table_chart</span>
              <div className="text-left">
                <p className="font-label-md text-label-md font-semibold text-on-surface">Export CSV</p>
                <p className="font-body-md text-[11px] text-on-surface-variant">Spreadsheet-friendly</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
