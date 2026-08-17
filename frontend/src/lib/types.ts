// ============================================================
// Wi-Fi Band Analyzer — Central Type Definitions
// ============================================================

// ── Wi-Fi Standards ──────────────────────────────────────────
export type WifiStandard = 'Wi-Fi 4' | 'Wi-Fi 5' | 'Wi-Fi 6' | 'Wi-Fi 6E' | 'Wi-Fi 7';

// ── Frequency Bands ──────────────────────────────────────────
export type FrequencyBand = '2.4GHz' | '5GHz' | '6GHz';

// ── Device Health Status ─────────────────────────────────────
export type DeviceStatus =
  | 'Optimal'
  | 'Band Mismatch'
  | 'Legacy Client'
  | 'Weak Signal'
  | 'Congestion';

export type StatusVariant = 'success' | 'warning' | 'info' | 'error' | 'orange';

export type Severity = 'critical' | 'warning' | 'info';

// ── Barrier Types ────────────────────────────────────────────
export type BarrierType = 'none' | 'drywall' | 'wood' | 'brick' | 'concrete' | 'metal';

export const BARRIER_ATTENUATION: Record<BarrierType, number> = {
  none: 0,
  drywall: -3,
  wood: -4,
  brick: -10,
  concrete: -15,
  metal: -20,
};

// ── RSSI / SNR Quality Tiers ─────────────────────────────────
export type SignalQuality = 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Critical';

// ── Device Model ─────────────────────────────────────────────
export interface Device {
  id: string;
  name: string;
  mac: string;
  ip: string;
  ap: string;
  type: string;
  icon: string;
  wifiStandard: WifiStandard;
  supportedBands: string;
  activeBand: FrequencyBand;
  rssi: string;
  rssiValue: number;
  snr: string;
  snrValue: number;
  linkRate: string;
  linkRateValue: number;
  maxTheoreticalRate: string;
  maxTheoreticalRateValue: number;
  healthScore: number;
  status: DeviceStatus;
  statusVariant: StatusVariant;
  manufacturer?: string;
  channelWidth?: string;
  spatialStreams?: string;
  retryRate?: string;
  packetLoss?: string;
  airtimeUtilization?: number;
  estDistance?: string;
  barrierImpact?: string;
  // Extended fields for integration
  noiseFloor?: number;
  frequencyMHz?: number;
  channelNumber?: number;
  mcsIndex?: number;
  qamModulation?: string;
  barrierType?: BarrierType;
  barrierCount?: number;
  connectedSince?: string;
  lastSeen?: string;
}

// ── Diagnostic Alert Model ───────────────────────────────────
export interface DiagnosticAlert {
  id: string;
  title: string;
  timestamp: string;
  description: string;
  severity: Severity;
  icon: string;
  actionText?: string;
  impactedDevices?: string[];
  recommendation?: string;
}

// ── Band Utilization Model ───────────────────────────────────
export interface BandUtilization {
  band: string;
  percentage: number;
  deviceCount: number;
  status: 'Congested' | 'Optimal' | 'Underutilized';
  statusVariant: 'error' | 'primary' | 'neutral';
}

// ── Network Stats (Dashboard) ────────────────────────────────
export interface NetworkStats {
  healthScore: number;
  healthTrend: string;
  totalDevices: number;
  healthyCount: number;
  warningCount: number;
  criticalCount: number;
  avgLatency: string;
  packetLoss: string;
  throughput: string;
  activeChannels: string;
  aiRecommendation: string;
  bandUtilization: BandUtilization[];
}

// ── Channel Definition (for Spectrum) ────────────────────────
export interface ChannelDef {
  number: number;
  centerFreqMHz: number;
  band: FrequencyBand;
  widthMHz: number;
  dfsRequired?: boolean;
}

// ── Neighboring AP (for Spectrum view) ───────────────────────
export interface NeighborAP {
  ssid: string;
  bssid: string;
  channel: number;
  band: FrequencyBand;
  rssi: number;
  security: string;
  widthMHz: number;
}

// ── Spectrum Band Data ───────────────────────────────────────
export interface SpectrumBandData {
  band: FrequencyBand;
  channels: ChannelDef[];
  neighborAPs: NeighborAP[];
  noiseFloor: number;
  recommendedChannel: number;
  interferenceScore: number; // 0-100, lower is better
}

// ── AP (Access Point) Model ──────────────────────────────────
export interface AccessPoint {
  id: string;
  name: string;
  model: string;
  location: string;
  connectedDevices: number;
  maxCapacity: number;
  load: number; // percentage
  channels: { band: FrequencyBand; channel: number; width: number }[];
  status: 'Online' | 'Overloaded' | 'Offline';
}

// ── Roaming Event ────────────────────────────────────────────
export interface RoamingEvent {
  deviceId: string;
  deviceName: string;
  fromAP: string;
  toAP: string;
  timestamp: string;
  latencyMs: number;
  protocol: '802.11r' | '802.11k' | '802.11v' | 'Legacy';
  success: boolean;
}

// ── Diagnostic Rule Result ───────────────────────────────────
export interface DiagnosticResult {
  ruleId: string;
  ruleName: string;
  severity: Severity;
  deviceId: string;
  deviceName: string;
  triggered: boolean;
  description: string;
  recommendation: string;
  impact: string;
  actionCommand?: string;
}

// ── Settings / Config ────────────────────────────────────────
export type IntegrationMode = 'simulator' | 'snmp' | 'unifi' | 'openwrt' | 'local';

export interface AppSettings {
  integrationMode: IntegrationMode;
  simulatorInterval: number; // ms
  simulatorDeviceCount: number;
  rssiWarningThreshold: number;
  rssiCriticalThreshold: number;
  snrMinThreshold: number;
  retryRateAlertLimit: number;
  snmpHost?: string;
  snmpCommunity?: string;
  unifiHost?: string;
  unifiUsername?: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  integrationMode: 'simulator',
  simulatorInterval: 5000,
  simulatorDeviceCount: 12,
  rssiWarningThreshold: -70,
  rssiCriticalThreshold: -78,
  snrMinThreshold: 20,
  retryRateAlertLimit: 10,
};
