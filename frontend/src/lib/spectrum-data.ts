// ============================================================
// Wi-Fi Band Analyzer — Spectrum Data & Channel Definitions
// ============================================================
import type { ChannelDef, NeighborAP, SpectrumBandData } from './types';

// ── 2.4 GHz Channels (1–14) ─────────────────────────────────
export const CHANNELS_2_4GHZ: ChannelDef[] = [
  { number: 1, centerFreqMHz: 2412, band: '2.4GHz', widthMHz: 20 },
  { number: 2, centerFreqMHz: 2417, band: '2.4GHz', widthMHz: 20 },
  { number: 3, centerFreqMHz: 2422, band: '2.4GHz', widthMHz: 20 },
  { number: 4, centerFreqMHz: 2427, band: '2.4GHz', widthMHz: 20 },
  { number: 5, centerFreqMHz: 2432, band: '2.4GHz', widthMHz: 20 },
  { number: 6, centerFreqMHz: 2437, band: '2.4GHz', widthMHz: 20 },
  { number: 7, centerFreqMHz: 2442, band: '2.4GHz', widthMHz: 20 },
  { number: 8, centerFreqMHz: 2447, band: '2.4GHz', widthMHz: 20 },
  { number: 9, centerFreqMHz: 2452, band: '2.4GHz', widthMHz: 20 },
  { number: 10, centerFreqMHz: 2457, band: '2.4GHz', widthMHz: 20 },
  { number: 11, centerFreqMHz: 2462, band: '2.4GHz', widthMHz: 20 },
  { number: 12, centerFreqMHz: 2467, band: '2.4GHz', widthMHz: 20 },
  { number: 13, centerFreqMHz: 2472, band: '2.4GHz', widthMHz: 20 },
  { number: 14, centerFreqMHz: 2484, band: '2.4GHz', widthMHz: 20 },
];

// ── 5 GHz Channels (UNII-1 to UNII-3) ──────────────────────
export const CHANNELS_5GHZ: ChannelDef[] = [
  // UNII-1
  { number: 36, centerFreqMHz: 5180, band: '5GHz', widthMHz: 20 },
  { number: 40, centerFreqMHz: 5200, band: '5GHz', widthMHz: 20 },
  { number: 44, centerFreqMHz: 5220, band: '5GHz', widthMHz: 20 },
  { number: 48, centerFreqMHz: 5240, band: '5GHz', widthMHz: 20 },
  // UNII-2
  { number: 52, centerFreqMHz: 5260, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 56, centerFreqMHz: 5280, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 60, centerFreqMHz: 5300, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 64, centerFreqMHz: 5320, band: '5GHz', widthMHz: 20, dfsRequired: true },
  // UNII-2 Extended
  { number: 100, centerFreqMHz: 5500, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 104, centerFreqMHz: 5520, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 108, centerFreqMHz: 5540, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 112, centerFreqMHz: 5560, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 116, centerFreqMHz: 5580, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 120, centerFreqMHz: 5600, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 124, centerFreqMHz: 5620, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 128, centerFreqMHz: 5640, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 132, centerFreqMHz: 5660, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 136, centerFreqMHz: 5680, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 140, centerFreqMHz: 5700, band: '5GHz', widthMHz: 20, dfsRequired: true },
  { number: 144, centerFreqMHz: 5720, band: '5GHz', widthMHz: 20, dfsRequired: true },
  // UNII-3
  { number: 149, centerFreqMHz: 5745, band: '5GHz', widthMHz: 20 },
  { number: 153, centerFreqMHz: 5765, band: '5GHz', widthMHz: 20 },
  { number: 157, centerFreqMHz: 5785, band: '5GHz', widthMHz: 20 },
  { number: 161, centerFreqMHz: 5805, band: '5GHz', widthMHz: 20 },
  { number: 165, centerFreqMHz: 5825, band: '5GHz', widthMHz: 20 },
];

// ── 6 GHz Channels (subset for visualization) ───────────────
export const CHANNELS_6GHZ: ChannelDef[] = [
  { number: 1, centerFreqMHz: 5955, band: '6GHz', widthMHz: 20 },
  { number: 5, centerFreqMHz: 5975, band: '6GHz', widthMHz: 20 },
  { number: 9, centerFreqMHz: 5995, band: '6GHz', widthMHz: 20 },
  { number: 13, centerFreqMHz: 6015, band: '6GHz', widthMHz: 20 },
  { number: 17, centerFreqMHz: 6035, band: '6GHz', widthMHz: 20 },
  { number: 21, centerFreqMHz: 6055, band: '6GHz', widthMHz: 20 },
  { number: 25, centerFreqMHz: 6075, band: '6GHz', widthMHz: 20 },
  { number: 29, centerFreqMHz: 6095, band: '6GHz', widthMHz: 20 },
  { number: 33, centerFreqMHz: 6115, band: '6GHz', widthMHz: 20 },
  { number: 37, centerFreqMHz: 6135, band: '6GHz', widthMHz: 20 },
  { number: 41, centerFreqMHz: 6155, band: '6GHz', widthMHz: 20 },
  { number: 45, centerFreqMHz: 6175, band: '6GHz', widthMHz: 20 },
  { number: 49, centerFreqMHz: 6195, band: '6GHz', widthMHz: 20 },
  { number: 53, centerFreqMHz: 6215, band: '6GHz', widthMHz: 20 },
  { number: 57, centerFreqMHz: 6235, band: '6GHz', widthMHz: 20 },
  { number: 61, centerFreqMHz: 6255, band: '6GHz', widthMHz: 20 },
  { number: 65, centerFreqMHz: 6275, band: '6GHz', widthMHz: 20 },
  { number: 69, centerFreqMHz: 6295, band: '6GHz', widthMHz: 20 },
  { number: 93, centerFreqMHz: 6415, band: '6GHz', widthMHz: 20 },
  { number: 117, centerFreqMHz: 6535, band: '6GHz', widthMHz: 20 },
  { number: 141, centerFreqMHz: 6655, band: '6GHz', widthMHz: 20 },
  { number: 165, centerFreqMHz: 6775, band: '6GHz', widthMHz: 20 },
  { number: 189, centerFreqMHz: 6895, band: '6GHz', widthMHz: 20 },
  { number: 213, centerFreqMHz: 7015, band: '6GHz', widthMHz: 20 },
  { number: 233, centerFreqMHz: 7115, band: '6GHz', widthMHz: 20 },
];

// ── Simulated Neighbor APs (for spectrum visualization) ──────
export const NEIGHBOR_APS_2_4: NeighborAP[] = [
  { ssid: 'HomeNet-5G', bssid: 'AA:BB:CC:DD:EE:01', channel: 1, band: '2.4GHz', rssi: -55, security: 'WPA3', widthMHz: 20 },
  { ssid: 'Neighbor-WiFi', bssid: 'AA:BB:CC:DD:EE:02', channel: 6, band: '2.4GHz', rssi: -62, security: 'WPA2', widthMHz: 40 },
  { ssid: 'CoffeeShop', bssid: 'AA:BB:CC:DD:EE:03', channel: 6, band: '2.4GHz', rssi: -74, security: 'Open', widthMHz: 20 },
  { ssid: 'Office-2F', bssid: 'AA:BB:CC:DD:EE:04', channel: 3, band: '2.4GHz', rssi: -68, security: 'WPA2', widthMHz: 40 },
  { ssid: 'ApartmentWiFi', bssid: 'AA:BB:CC:DD:EE:05', channel: 11, band: '2.4GHz', rssi: -71, security: 'WPA2', widthMHz: 20 },
  { ssid: 'IoT-Network', bssid: 'AA:BB:CC:DD:EE:06', channel: 6, band: '2.4GHz', rssi: -80, security: 'WPA2', widthMHz: 20 },
  { ssid: 'SmartHome', bssid: 'AA:BB:CC:DD:EE:07', channel: 4, band: '2.4GHz', rssi: -77, security: 'WPA3', widthMHz: 20 },
];

export const NEIGHBOR_APS_5: NeighborAP[] = [
  { ssid: 'HomeNet-5G', bssid: 'BB:CC:DD:EE:FF:01', channel: 36, band: '5GHz', rssi: -52, security: 'WPA3', widthMHz: 80 },
  { ssid: 'Neighbor-WiFi', bssid: 'BB:CC:DD:EE:FF:02', channel: 149, band: '5GHz', rssi: -70, security: 'WPA2', widthMHz: 80 },
  { ssid: 'Office-5G', bssid: 'BB:CC:DD:EE:FF:03', channel: 44, band: '5GHz', rssi: -76, security: 'WPA2', widthMHz: 40 },
];

export const NEIGHBOR_APS_6: NeighborAP[] = [
  { ssid: 'HomeNet-6E', bssid: 'CC:DD:EE:FF:00:01', channel: 37, band: '6GHz', rssi: -48, security: 'WPA3', widthMHz: 160 },
];

/**
 * Check if two 2.4 GHz channels overlap (within ±4 channel numbers = overlapping).
 */
export function channelsOverlap24(ch1: number, ch2: number): boolean {
  return Math.abs(ch1 - ch2) < 5;
}

/**
 * Count co-channel interference for a given channel in 2.4 GHz.
 */
export function countCoChannelAPs(channel: number, neighbors: NeighborAP[]): number {
  return neighbors.filter(
    (ap) => ap.band === '2.4GHz' && channelsOverlap24(ap.channel, channel)
  ).length;
}

/**
 * Calculate interference score for a channel (0-100, lower = cleaner).
 */
export function channelInterferenceScore(channel: number, neighbors: NeighborAP[]): number {
  const overlapping = neighbors.filter(
    (ap) => channelsOverlap24(ap.channel, channel)
  );
  if (overlapping.length === 0) return 0;

  // Score based on count + proximity of signals
  const signalPenalty = overlapping.reduce((sum, ap) => {
    const strength = Math.min(1, Math.max(0, (ap.rssi + 90) / 50));
    return sum + strength * 25;
  }, 0);

  return Math.min(100, Math.round(signalPenalty));
}

/**
 * Recommend the best channel for 2.4GHz (1, 6, or 11).
 */
export function recommendChannel24(neighbors: NeighborAP[]): number {
  const candidates = [1, 6, 11];
  let bestChannel = 1;
  let bestScore = Infinity;

  for (const ch of candidates) {
    const score = channelInterferenceScore(ch, neighbors);
    if (score < bestScore) {
      bestScore = score;
      bestChannel = ch;
    }
  }

  return bestChannel;
}

/**
 * Get complete spectrum data for a band.
 */
export function getSpectrumData(band: '2.4GHz' | '5GHz' | '6GHz'): SpectrumBandData {
  switch (band) {
    case '2.4GHz':
      return {
        band: '2.4GHz',
        channels: CHANNELS_2_4GHZ,
        neighborAPs: NEIGHBOR_APS_2_4,
        noiseFloor: -90,
        recommendedChannel: recommendChannel24(NEIGHBOR_APS_2_4),
        interferenceScore: channelInterferenceScore(6, NEIGHBOR_APS_2_4),
      };
    case '5GHz':
      return {
        band: '5GHz',
        channels: CHANNELS_5GHZ,
        neighborAPs: NEIGHBOR_APS_5,
        noiseFloor: -92,
        recommendedChannel: 36,
        interferenceScore: 15,
      };
    case '6GHz':
      return {
        band: '6GHz',
        channels: CHANNELS_6GHZ,
        neighborAPs: NEIGHBOR_APS_6,
        noiseFloor: -95,
        recommendedChannel: 37,
        interferenceScore: 5,
      };
  }
}
