// ============================================================
// Wi-Fi Band Analyzer — Live Backend API Client
// Fetches real-time telemetry from the FastAPI backend
// and transforms backend models into frontend Device format
// ============================================================

import type { Device, DeviceStatus, StatusVariant, FrequencyBand, WifiStandard, NetworkStats } from './types';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

// ── Backend API Response Types ──────────────────────────────

interface BackendClient {
  mac: string;
  hostname: string | null;
  manufacturer: string | null;
  band: string | null;
  channel: number | null;
  rssi: number | null;
  snr: number | null;
  tx_rate: number | null;
  rx_rate: number | null;
  link_rate: number | null;
  retry_rate: number | null;
  packet_loss: number | null;
  connection_time: number | null;
  signal_quality: number | null;
  spatial_streams: number | null;
  timestamp: string | null;
}

interface BackendRadio {
  radio_id: string | null;
  band: string;
  frequency: number | null;
  channel: number | null;
  channel_width: string | null;
  noise_floor: number | null;
  channel_utilization: number | null;
  interference_level: number | null;
  tx_power: number | null;
  phy_mode: string | null;
  client_count: number | null;
  timestamp: string | null;
}

interface BackendRouterStatus {
  connected: boolean;
  source: string;
  router_name: string | null;
  manufacturer: string | null;
  model: string | null;
  firmware: string | null;
  uptime: number | null;
  connection_method: string;
  last_update: string | null;
}

interface BackendLiveTelemetry {
  timestamp: string;
  source: string;
  connection_method: string;
  data_age: number;
  status: 'fresh' | 'stale' | 'offline';
  router: BackendRouterStatus | null;
  radios: BackendRadio[];
  clients: BackendClient[];
  last_successful_update: string | null;
}

interface BackendDiagnostic {
  mac: string;
  category: string;
  severity: string;
  health_score: number;
  confidence: number;
  reasoning: string;
  evidence: Record<string, unknown>;
  recommendation: string;
}

// ── Helper Functions ────────────────────────────────────────

function guessDeviceType(hostname: string | null, manufacturer: string | null): string {
  const h = (hostname || '').toLowerCase();
  const m = (manufacturer || '').toLowerCase();

  if (h.includes('laptop') || h.includes('desktop') || h.includes('pc') || m.includes('intel') || m.includes('dell') || m.includes('asus') || m.includes('hp') || m.includes('lenovo'))
    return 'Laptop';
  if (m.includes('apple') && (h.includes('iphone') || h.includes('ios'))) return 'Smartphone';
  if (m.includes('apple') && (h.includes('ipad'))) return 'Tablet';
  if (m.includes('apple')) return 'Laptop';
  if (m.includes('samsung') || m.includes('xiaomi') || m.includes('vivo') || m.includes('oppo') || m.includes('oneplus') || m.includes('google') || m.includes('pixel'))
    return 'Smartphone';
  if (m.includes('philips') || m.includes('tuya') || m.includes('ring') || m.includes('nest'))
    return 'IoT';
  if (m.includes('sony') || h.includes('tv')) return 'Media';
  if (h.includes('printer') || m.includes('hp')) return 'Printer';
  if (h.includes('hotspot') || h.includes('gateway')) return 'Router';

  return 'Device';
}

function getDeviceIcon(type: string): string {
  const icons: Record<string, string> = {
    Laptop: 'laptop_mac',
    Smartphone: 'smartphone',
    Tablet: 'tablet_mac',
    IoT: 'sensors',
    Media: 'tv',
    Printer: 'print',
    Desktop: 'desktop_windows',
    Router: 'router',
    Device: 'devices',
  };
  return icons[type] || 'devices';
}

function guessWifiStandard(phyMode: string | null, linkRate: number | null): WifiStandard {
  const mode = (phyMode || '').toLowerCase();
  if (mode.includes('be') || mode.includes('wi-fi 7')) return 'Wi-Fi 7';
  if (mode.includes('ax') || mode.includes('wi-fi 6')) return 'Wi-Fi 6';
  if (mode.includes('6e')) return 'Wi-Fi 6E';
  if (mode.includes('ac') || mode.includes('wi-fi 5')) return 'Wi-Fi 5';
  if (mode.includes('n') || mode.includes('wi-fi 4')) return 'Wi-Fi 4';

  // Fallback: guess by link rate
  if (linkRate && linkRate > 2400) return 'Wi-Fi 7';
  if (linkRate && linkRate > 1200) return 'Wi-Fi 6';
  if (linkRate && linkRate > 433) return 'Wi-Fi 5';
  return 'Wi-Fi 4';
}

function deriveHealthStatus(healthScore: number, rssi: number | null, category?: string): { status: DeviceStatus; variant: StatusVariant } {
  // If backend diagnostic category is available, map it
  if (category) {
    const catMap: Record<string, { status: DeviceStatus; variant: StatusVariant }> = {
      OPTIMAL: { status: 'Optimal', variant: 'success' },
      BAND_MISMATCH: { status: 'Band Mismatch', variant: 'warning' },
      LEGACY_CLIENT: { status: 'Legacy Client', variant: 'info' },
      FAR_DISTANCE: { status: 'Weak Signal', variant: 'error' },
      ATTENUATED_SIGNAL: { status: 'Weak Signal', variant: 'error' },
      CHANNEL_CONGESTION: { status: 'Congestion', variant: 'orange' },
      HARDWARE_LIMITED: { status: 'Legacy Client', variant: 'info' },
    };
    if (catMap[category]) return catMap[category];
  }

  // Fallback: derive from score
  if (healthScore >= 80) return { status: 'Optimal', variant: 'success' };
  if (healthScore >= 60) return { status: 'Band Mismatch', variant: 'warning' };
  if (rssi !== null && rssi <= -75) return { status: 'Weak Signal', variant: 'error' };
  return { status: 'Congestion', variant: 'orange' };
}

function calcHealthScore(client: BackendClient): number {
  let components: { score: number; weight: number }[] = [];

  if (client.rssi !== null) {
    const rssiNorm = Math.min(100, Math.max(0, ((client.rssi + 90) / 60) * 100));
    let sigScore = rssiNorm;
    if (client.snr !== null) {
      const snrNorm = Math.min(100, Math.max(0, (client.snr / 50) * 100));
      sigScore = rssiNorm * 0.6 + snrNorm * 0.4;
    }
    components.push({ score: sigScore, weight: 0.35 });
  }

  if (client.link_rate !== null || client.tx_rate !== null) {
    const rate = client.link_rate || client.tx_rate || 100;
    components.push({ score: Math.min(100, (rate / 866) * 100), weight: 0.30 });
  }

  if (client.retry_rate !== null || client.packet_loss !== null) {
    const retry = client.retry_rate ?? 0;
    const pl = client.packet_loss ?? 0;
    const errScore = Math.max(0, 100 - (retry / 30) * 100) * 0.6 + Math.max(0, 100 - (pl / 5) * 100) * 0.4;
    components.push({ score: errScore, weight: 0.20 });
  }

  if (client.signal_quality !== null) {
    components.push({ score: client.signal_quality, weight: 0.15 });
  }

  if (components.length === 0) return 75;

  const totalWeight = components.reduce((sum, c) => sum + c.weight, 0);
  const weightedSum = components.reduce((sum, c) => sum + c.score * c.weight, 0);
  return Math.round(Math.min(100, Math.max(0, weightedSum / totalWeight)));
}

// ── Transform Backend Client → Frontend Device ──────────────

function transformClientToDevice(
  client: BackendClient,
  radio: BackendRadio | null,
  diagnostic: BackendDiagnostic | null,
  index: number
): Device {
  const healthScore = diagnostic?.health_score ?? calcHealthScore(client);
  const { status, variant } = deriveHealthStatus(healthScore, client.rssi, diagnostic?.category);
  const band = (client.band || radio?.band || '2.4GHz') as FrequencyBand;
  const linkRate = client.link_rate || client.tx_rate || 0;
  const phyMode = radio?.phy_mode || null;
  const wifiStandard = guessWifiStandard(phyMode, linkRate);
  const deviceType = guessDeviceType(client.hostname, client.manufacturer);

  // Estimate theoretical max by Wi-Fi standard
  const maxRateMap: Record<WifiStandard, number> = {
    'Wi-Fi 4': 150, 'Wi-Fi 5': 866, 'Wi-Fi 6': 1200, 'Wi-Fi 6E': 2400, 'Wi-Fi 7': 5764
  };
  const maxRate = maxRateMap[wifiStandard] || 866;

  const noiseFloor = radio?.noise_floor ?? null;
  const frequency = radio?.frequency ?? null;

  // Estimate distance from RSSI using log-distance model
  let estDistance = '— unknown';
  if (client.rssi !== null) {
    const freqMHz = frequency || (band === '5GHz' ? 5180 : band === '6GHz' ? 6000 : 2437);
    const fspl1m = 20 * Math.log10(freqMHz) - 27.55;
    const pathLoss = 20 - client.rssi;
    const n = 2.8;
    const d = Math.pow(10, (pathLoss - fspl1m) / (10 * n));
    const distM = Math.max(0.5, Math.min(100, d));
    estDistance = `~ ${Math.round(distM)} meters`;
  }

  return {
    id: client.mac.replace(/:/g, '-').toLowerCase(),
    name: client.hostname || `Device ${client.mac.slice(-5)}`,
    mac: client.mac,
    ip: '—',
    ap: 'Local Network',
    type: deviceType,
    icon: getDeviceIcon(deviceType),
    wifiStandard,
    supportedBands: band.replace('GHz', ''),
    activeBand: band as FrequencyBand,
    rssi: client.rssi !== null ? `${client.rssi} dBm` : '—',
    rssiValue: client.rssi ?? -65,
    snr: client.snr !== null ? `${client.snr} dB` : '—',
    snrValue: client.snr ?? 0,
    linkRate: linkRate > 0 ? `${linkRate} Mbps` : '—',
    linkRateValue: linkRate,
    maxTheoreticalRate: `${maxRate} Mbps`,
    maxTheoreticalRateValue: maxRate,
    healthScore,
    status,
    statusVariant: variant,
    manufacturer: client.manufacturer || undefined,
    channelWidth: radio?.channel_width || undefined,
    spatialStreams: client.spatial_streams ? `${client.spatial_streams}x${client.spatial_streams} MIMO` : undefined,
    retryRate: client.retry_rate !== null ? `${client.retry_rate}%` : '—',
    packetLoss: client.packet_loss !== null ? `${client.packet_loss}%` : '—',
    airtimeUtilization: radio?.channel_utilization ?? undefined,
    estDistance,
    barrierImpact: undefined,
    noiseFloor: noiseFloor ?? undefined,
    frequencyMHz: frequency ?? undefined,
    channelNumber: client.channel ?? radio?.channel ?? undefined,
    connectedSince: client.connection_time
      ? client.connection_time > 3600
        ? `${Math.round(client.connection_time / 3600)} hrs ago`
        : `${Math.round(client.connection_time / 60)} mins ago`
      : '—',
    lastSeen: 'Now',
  };
}

// ── Public API Functions ────────────────────────────────────

export async function fetchLiveDevices(): Promise<Device[]> {
  try {
    const [telemetryRes, diagRes] = await Promise.all([
      fetch(`${BACKEND_URL}/api/telemetry/live`),
      fetch(`${BACKEND_URL}/api/diagnostics/live`).catch(() => null),
    ]);

    if (!telemetryRes.ok) {
      console.warn('Backend telemetry fetch failed:', telemetryRes.status);
      return [];
    }

    const telemetry: BackendLiveTelemetry = await telemetryRes.json();
    let diagnostics: BackendDiagnostic[] = [];

    if (diagRes && diagRes.ok) {
      diagnostics = await diagRes.json();
    }

    const devices: Device[] = telemetry.clients.map((client, i) => {
      // Find matching radio for this client's band
      const radio = telemetry.radios.find(r => r.band === client.band) || telemetry.radios[0] || null;
      // Find matching diagnostic
      const diag = diagnostics.find(d => d.mac === client.mac) || null;
      return transformClientToDevice(client, radio, diag, i);
    });

    return devices;
  } catch (err) {
    console.error('Error fetching live devices from backend:', err);
    return [];
  }
}

export async function fetchLiveNetworkStats(): Promise<NetworkStats | null> {
  try {
    const [telemetryRes, diagRes] = await Promise.all([
      fetch(`${BACKEND_URL}/api/telemetry/live`),
      fetch(`${BACKEND_URL}/api/diagnostics/live`).catch(() => null),
    ]);

    if (!telemetryRes.ok) return null;

    const telemetry: BackendLiveTelemetry = await telemetryRes.json();
    let diagnostics: BackendDiagnostic[] = [];
    if (diagRes && diagRes.ok) {
      diagnostics = await diagRes.json();
    }

    const totalDevices = telemetry.clients.length;
    const scores = diagnostics.map(d => d.health_score);
    const avgHealth = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 75;
    const criticals = diagnostics.filter(d => d.severity === 'critical').length;
    const warnings = diagnostics.filter(d => d.severity === 'warning').length;
    const healthy = totalDevices - criticals - warnings;

    // Count bands
    const band24 = telemetry.clients.filter(c => c.band === '2.4GHz').length;
    const band5 = telemetry.clients.filter(c => c.band === '5GHz').length;
    const band6 = telemetry.clients.filter(c => c.band === '6GHz').length;

    const channels = telemetry.radios.map(r => r.channel).filter(Boolean).join(', ') || '—';

    return {
      healthScore: avgHealth,
      healthTrend: telemetry.status === 'fresh' ? 'Live' : telemetry.status === 'stale' ? 'Stale' : 'Offline',
      totalDevices,
      healthyCount: healthy,
      warningCount: warnings,
      criticalCount: criticals,
      avgLatency: '—',
      packetLoss: '—',
      throughput: '—',
      activeChannels: channels,
      aiRecommendation: diagnostics.length > 0
        ? diagnostics.filter(d => d.severity !== 'ok')[0]?.recommendation || 'All devices performing optimally.'
        : 'Connect to a router to receive AI-powered recommendations.',
      bandUtilization: [
        {
          band: '2.4 GHz',
          percentage: totalDevices > 0 ? Math.round((band24 / totalDevices) * 100) : 0,
          deviceCount: band24,
          status: band24 > 5 ? 'Congested' : band24 > 0 ? 'Optimal' : 'Underutilized',
          statusVariant: band24 > 5 ? 'error' : band24 > 0 ? 'primary' : 'neutral',
        },
        {
          band: '5 GHz',
          percentage: totalDevices > 0 ? Math.round((band5 / totalDevices) * 100) : 0,
          deviceCount: band5,
          status: band5 > 5 ? 'Congested' : band5 > 0 ? 'Optimal' : 'Underutilized',
          statusVariant: band5 > 5 ? 'error' : band5 > 0 ? 'primary' : 'neutral',
        },
        {
          band: '6 GHz',
          percentage: totalDevices > 0 ? Math.round((band6 / totalDevices) * 100) : 0,
          deviceCount: band6,
          status: band6 > 0 ? 'Optimal' : 'Underutilized',
          statusVariant: band6 > 0 ? 'primary' : 'neutral',
        },
      ],
    };
  } catch (err) {
    console.error('Error fetching live network stats:', err);
    return null;
  }
}

export async function fetchRouterStatus(): Promise<BackendRouterStatus | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/router/status`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export type { BackendLiveTelemetry, BackendClient, BackendRadio, BackendRouterStatus, BackendDiagnostic };
