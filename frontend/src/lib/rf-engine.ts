// ============================================================
// Wi-Fi Band Analyzer — RF Calculation Engine (Service Layer)
// ============================================================
import type { SignalQuality, BarrierType } from './types';
import { BARRIER_ATTENUATION } from './types';

/**
 * Compute Signal-to-Noise Ratio (SNR)
 * SNR = RSSI - NoiseFloor
 */
export function computeSNR(rssiDbm: number, noiseFloorDbm: number): number {
  return rssiDbm - noiseFloorDbm;
}

/**
 * Classify RSSI into a human-readable quality tier.
 */
export function classifyRSSI(rssi: number): SignalQuality {
  if (rssi >= -50) return 'Excellent';
  if (rssi >= -60) return 'Good';
  if (rssi >= -70) return 'Fair';
  if (rssi >= -80) return 'Poor';
  return 'Critical';
}

/**
 * Classify SNR into a human-readable quality tier.
 */
export function classifySNR(snr: number): SignalQuality {
  if (snr >= 40) return 'Excellent';
  if (snr >= 25) return 'Good';
  if (snr >= 15) return 'Fair';
  if (snr >= 10) return 'Poor';
  return 'Critical';
}

/**
 * Free-Space Path Loss (FSPL) in dB.
 * FSPL(dB) = 20·log10(d_m) + 20·log10(f_MHz) − 27.55
 */
export function freeSpacePathLoss(distanceMeters: number, frequencyMHz: number): number {
  if (distanceMeters <= 0 || frequencyMHz <= 0) return 0;
  return 20 * Math.log10(distanceMeters) + 20 * Math.log10(frequencyMHz) - 27.55;
}

/**
 * Estimate distance in meters from RSSI, TX power, and frequency.
 * d = 10 ^ ((TxPower - RSSI - 27.55 - BarrierLoss) / (20·log10(f)) / 20)
 */
export function estimateDistance(
  rssi: number,
  txPowerDbm: number,
  frequencyMHz: number,
  barrierType: BarrierType = 'none',
  barrierCount: number = 0
): number {
  const barrierLoss = Math.abs(BARRIER_ATTENUATION[barrierType]) * barrierCount;
  const exponent = (txPowerDbm - rssi - barrierLoss - 27.55 - 20 * Math.log10(frequencyMHz)) / 20;
  // Prevent absurd numbers
  return Math.max(0.5, Math.round(Math.pow(10, exponent) * 10) / 10);
}

/**
 * Total barrier attenuation for a given type × count.
 */
export function barrierAttenuation(type: BarrierType, count: number): number {
  return BARRIER_ATTENUATION[type] * count;
}

/**
 * Theoretical max PHY rate based on standard, spatial streams, and channel width.
 * This is a simplified lookup (real calculation depends on MCS index and guard interval).
 */
export function theoreticalMaxPHY(
  standard: string,
  spatialStreams: number,
  channelWidthMHz: number
): number {
  // Base rates per stream per 20MHz for each standard (approximately)
  const basePer20MHz: Record<string, number> = {
    'Wi-Fi 4': 72,     // 802.11n, 64-QAM, 800ns GI
    'Wi-Fi 5': 87,     // 802.11ac, 256-QAM, 800ns GI
    'Wi-Fi 6': 143,    // 802.11ax, 1024-QAM, 800ns GI
    'Wi-Fi 6E': 143,   // same as ax
    'Wi-Fi 7': 180,    // 802.11be, 4096-QAM, 800ns GI
  };

  const base = basePer20MHz[standard] || 72;
  const widthMultiplier = channelWidthMHz / 20;
  return Math.round(base * spatialStreams * widthMultiplier);
}

/**
 * Compute a per-device health score (0–100) using weighted RF metrics.
 */
export function computeHealthScore(params: {
  rssi: number;
  snr: number;
  retryRate: number;     // percentage, e.g. 12.0
  packetLoss: number;    // percentage, e.g. 0.5
  linkEfficiency: number; // actual/theoretical ratio 0–1
}): number {
  const { rssi, snr, retryRate, packetLoss, linkEfficiency } = params;

  // Normalize RSSI (-30 best → 100, -90 worst → 0)
  const rssiNorm = Math.min(100, Math.max(0, ((rssi + 90) / 60) * 100));
  // Normalize SNR (50 best → 100, 0 worst → 0)
  const snrNorm = Math.min(100, Math.max(0, (snr / 50) * 100));
  // Retry penalty (0% → 100, 30%+ → 0)
  const retryNorm = Math.max(0, 100 - (retryRate / 30) * 100);
  // Packet loss penalty (0% → 100, 5%+ → 0)
  const plNorm = Math.max(0, 100 - (packetLoss / 5) * 100);
  // Link efficiency (0–1 → 0–100)
  const effNorm = linkEfficiency * 100;

  // Weighted average
  const score =
    rssiNorm * 0.25 +
    snrNorm * 0.20 +
    retryNorm * 0.20 +
    plNorm * 0.15 +
    effNorm * 0.20;

  return Math.round(Math.min(100, Math.max(0, score)));
}

/**
 * Compute the overall network health score from all device scores.
 */
export function computeNetworkHealthScore(deviceScores: number[]): number {
  if (deviceScores.length === 0) return 0;
  const avg = deviceScores.reduce((a, b) => a + b, 0) / deviceScores.length;
  // Penalize if any critical devices exist
  const criticalCount = deviceScores.filter((s) => s < 50).length;
  const penalty = criticalCount * 3;
  return Math.round(Math.min(100, Math.max(0, avg - penalty)));
}
