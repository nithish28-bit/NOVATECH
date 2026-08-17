export interface Device {
  id: string;
  name: string;
  mac: string;
  ip: string;
  ap: string;
  type: string;
  icon: string;
  wifiStandard: string;
  supportedBands: string;
  activeBand: string;
  rssi: string;
  rssiValue: number;
  snr: string;
  snrValue: number;
  linkRate: string;
  linkRateValue: number;
  maxTheoreticalRate: string;
  maxTheoreticalRateValue: number;
  healthScore: number;
  status: 'Optimal' | 'Band Mismatch' | 'Legacy Client' | 'Weak Signal' | 'Congestion';
  statusVariant: 'success' | 'warning' | 'info' | 'error' | 'orange';
  manufacturer?: string;
  channelWidth?: string;
  spatialStreams?: string;
  retryRate?: string;
  packetLoss?: string;
  airtimeUtilization?: number;
  estDistance?: string;
  barrierImpact?: string;
}

export interface DiagnosticAlert {
  id: string;
  title: string;
  timestamp: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  icon: string;
  actionText?: string;
  impactedDevices?: string[];
}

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
  bandUtilization: {
    band: string;
    percentage: number;
    status: 'Congested' | 'Optimal' | 'Underutilized';
    statusVariant: 'error' | 'primary' | 'neutral';
  }[];
}

export const INITIAL_NETWORK_STATS: NetworkStats = {
  healthScore: 82,
  healthTrend: '3%',
  totalDevices: 42,
  healthyCount: 34,
  warningCount: 5,
  criticalCount: 3,
  avgLatency: '42ms',
  packetLoss: '0.4%',
  throughput: '340 Mbps',
  activeChannels: '1, 6, 36, 149',
  aiRecommendation: 'Shift 5 devices from 2.4GHz to 5GHz to reduce immediate congestion. Channel 6 on 2.4GHz is experiencing high interference from neighboring networks.',
  bandUtilization: [
    { band: '2.4 GHz', percentage: 85, status: 'Congested', statusVariant: 'error' },
    { band: '5 GHz', percentage: 45, status: 'Optimal', statusVariant: 'primary' },
    { band: '6 GHz', percentage: 12, status: 'Underutilized', statusVariant: 'neutral' },
  ],
};

export const SAMPLE_DEVICES: Device[] = [
  {
    id: 'macbook-pro',
    name: 'MacBook Pro',
    mac: '00:1A:2B:3C:4D:5E',
    ip: '192.168.1.102',
    ap: 'AP-Lobby-Main',
    type: 'Laptop',
    icon: 'laptop_mac',
    wifiStandard: 'Wi-Fi 6',
    supportedBands: '2.4 / 5',
    activeBand: '5GHz',
    rssi: '-55 dBm',
    rssiValue: -55,
    snr: '32 dB',
    snrValue: 32,
    linkRate: '1200 Mbps',
    linkRateValue: 1200,
    maxTheoreticalRate: '2400 Mbps',
    maxTheoreticalRateValue: 2400,
    healthScore: 98,
    status: 'Optimal',
    statusVariant: 'success',
    manufacturer: 'Apple Inc.',
    channelWidth: '80 MHz',
    spatialStreams: '2x2 MIMO',
    retryRate: '1.2%',
    packetLoss: '0.1%',
    airtimeUtilization: 18,
    estDistance: '~ 4 - 6 meters',
    barrierImpact: 'Minimal (Direct Line)',
  },
  {
    id: 'iphone-13',
    name: 'iPhone 13',
    mac: 'A4:B1:C2:D3:E4:F5',
    ip: '192.168.1.145',
    ap: 'AP-Lobby-Main',
    type: 'Smartphone',
    icon: 'smartphone',
    wifiStandard: 'Wi-Fi 6 (802.11ax)',
    supportedBands: '2.4 GHz, 5 GHz',
    activeBand: '2.4 GHz',
    rssi: '-68 dBm',
    rssiValue: -68,
    snr: '24 dB',
    snrValue: 24,
    linkRate: '72 Mbps',
    linkRateValue: 72,
    maxTheoreticalRate: '1200 Mbps',
    maxTheoreticalRateValue: 1200,
    healthScore: 62,
    status: 'Band Mismatch',
    statusVariant: 'warning',
    manufacturer: 'Apple Inc.',
    channelWidth: '20/40/80 MHz',
    spatialStreams: '2x2 MIMO',
    retryRate: '12.0%',
    packetLoss: '0.5%',
    airtimeUtilization: 45,
    estDistance: '~ 12 - 18 meters',
    barrierImpact: 'Moderate (1-2 walls)',
  },
  {
    id: 'living-room-bulb',
    name: 'Living Room Bulb',
    mac: 'A4:E5:7C:88:99:AA',
    ip: '192.168.1.201',
    ap: 'AP-Lobby-Main',
    type: 'IoT',
    icon: 'lightbulb',
    wifiStandard: 'Wi-Fi 4',
    supportedBands: '2.4',
    activeBand: '2.4GHz',
    rssi: '-45 dBm',
    rssiValue: -45,
    snr: '40 dB',
    snrValue: 40,
    linkRate: '72 Mbps',
    linkRateValue: 72,
    maxTheoreticalRate: '150 Mbps',
    maxTheoreticalRateValue: 150,
    healthScore: 85,
    status: 'Legacy Client',
    statusVariant: 'info',
    manufacturer: 'Philips Hue',
    channelWidth: '20 MHz',
    spatialStreams: '1x1 SISO',
    retryRate: '2.5%',
    packetLoss: '0.0%',
    airtimeUtilization: 5,
    estDistance: '~ 3 - 5 meters',
    barrierImpact: 'None',
  },
  {
    id: 'kids-tablet',
    name: 'Kids Tablet',
    mac: 'C0:25:E9:12:34:56',
    ip: '192.168.1.189',
    ap: 'AP-Lobby-Secondary',
    type: 'Tablet',
    icon: 'tablet_mac',
    wifiStandard: 'Wi-Fi 5',
    supportedBands: '2.4 / 5',
    activeBand: '5GHz',
    rssi: '-78 dBm',
    rssiValue: -78,
    snr: '12 dB',
    snrValue: 12,
    linkRate: '86 Mbps',
    linkRateValue: 86,
    maxTheoreticalRate: '866 Mbps',
    maxTheoreticalRateValue: 866,
    healthScore: 45,
    status: 'Weak Signal',
    statusVariant: 'error',
    manufacturer: 'Samsung Electronics',
    channelWidth: '40 MHz',
    spatialStreams: '2x2 MIMO',
    retryRate: '24.5%',
    packetLoss: '3.2%',
    airtimeUtilization: 60,
    estDistance: '~ 22 - 28 meters',
    barrierImpact: 'Severe (3+ concrete walls)',
  },
  {
    id: 'android-tv',
    name: 'Android TV',
    mac: 'B8:27:EB:AA:BB:CC',
    ip: '192.168.1.177',
    ap: 'AP-LivingRoom',
    type: 'Media',
    icon: 'tv',
    wifiStandard: 'Wi-Fi 5',
    supportedBands: '2.4 / 5',
    activeBand: '5GHz',
    rssi: '-65 dBm',
    rssiValue: -65,
    snr: '18 dB',
    snrValue: 18,
    linkRate: '433 Mbps',
    linkRateValue: 433,
    maxTheoreticalRate: '866 Mbps',
    maxTheoreticalRateValue: 866,
    healthScore: 68,
    status: 'Congestion',
    statusVariant: 'orange',
    manufacturer: 'Sony Corporation',
    channelWidth: '80 MHz',
    spatialStreams: '1x1 SISO',
    retryRate: '8.4%',
    packetLoss: '0.8%',
    airtimeUtilization: 72,
    estDistance: '~ 8 - 12 meters',
    barrierImpact: 'Light (1 drywall)',
  },
];

export const DIAGNOSTICS_FEED: DiagnosticAlert[] = [
  {
    id: 'alert-1',
    title: 'Channel Congestion in 2.4GHz',
    timestamp: '2 mins ago',
    description: 'Overlapping networks detected on Channel 6 causing severe packet loss for legacy IoT devices.',
    severity: 'critical',
    icon: 'sensors_off',
    actionText: 'Analyze Channel Map',
  },
  {
    id: 'alert-2',
    title: 'Band Mismatch Detected',
    timestamp: '15 mins ago',
    description: '3 dual-band capable devices are currently connected to the crowded 2.4GHz band instead of 5GHz.',
    severity: 'warning',
    icon: 'swap_calls',
    impactedDevices: ['MacBook-Pro-14', 'iPhone-13', 'Smart-TV-LivingRoom'],
  },
  {
    id: 'alert-3',
    title: 'New 6GHz Client Identified',
    timestamp: '1 hr ago',
    description: 'A Wi-Fi 6E compatible device has joined the network and successfully negotiated a 6GHz connection.',
    severity: 'info',
    icon: 'new_releases',
  },
];
