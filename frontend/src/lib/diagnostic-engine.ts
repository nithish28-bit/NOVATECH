// ============================================================
// Wi-Fi Band Analyzer — Diagnostic Rules Engine (Service Layer)
// ============================================================
import type { Device, DiagnosticResult, Severity } from './types';

/**
 * Rule 1 — Band Mismatch
 * Device supports 5GHz/6GHz but is on 2.4GHz, and RSSI indicates
 * it could reach 5GHz with acceptable signal.
 */
export function evaluateBandMismatch(device: Device): DiagnosticResult {
  const supports5or6 =
    device.supportedBands.includes('5') || device.supportedBands.includes('6');
  const onBad = device.activeBand === '2.4GHz';
  const couldReach = device.rssiValue >= -72; // could get fair 5GHz

  const triggered = supports5or6 && onBad && couldReach;

  return {
    ruleId: 'band-mismatch',
    ruleName: 'Band Mismatch',
    severity: 'warning' as Severity,
    deviceId: device.id,
    deviceName: device.name,
    triggered,
    description: triggered
      ? `${device.name} supports 5 GHz / 6 GHz but is connected to the congested 2.4 GHz band. RSSI (${device.rssi}) suggests 5 GHz is reachable.`
      : `${device.name} is correctly associated on the optimal band.`,
    recommendation: triggered
      ? 'Enable 802.11k/v Band Steering on the AP, or force client reconnection to a 5 GHz / 6 GHz SSID.'
      : 'No action required.',
    impact: triggered
      ? `Link rate capped at ${device.linkRate} instead of potential ${device.maxTheoreticalRate}.`
      : 'Performing within expected parameters.',
    actionCommand: triggered ? 'steer-5ghz' : undefined,
  };
}

/**
 * Rule 2 — Legacy Client Drag
 * Wi-Fi 4 or older device on a mixed SSID consuming excessive airtime.
 */
export function evaluateLegacyDrag(device: Device): DiagnosticResult {
  const isLegacy =
    device.wifiStandard === 'Wi-Fi 4';
  const highAirtime = (device.airtimeUtilization ?? 0) > 25;
  const triggered = isLegacy && highAirtime;

  return {
    ruleId: 'legacy-drag',
    ruleName: 'Legacy Client Drag',
    severity: 'warning' as Severity,
    deviceId: device.id,
    deviceName: device.name,
    triggered,
    description: triggered
      ? `${device.name} (${device.wifiStandard}) is consuming ${device.airtimeUtilization}% airtime with slow modulation, degrading other clients.`
      : `${device.name} airtime usage is within acceptable limits.`,
    recommendation: triggered
      ? 'Move legacy IoT devices to a dedicated 2.4 GHz IoT SSID with Airtime Fairness enabled.'
      : 'No action required.',
    impact: triggered
      ? 'Other clients on the same SSID experience reduced throughput due to shared airtime.'
      : 'No impact.',
    actionCommand: triggered ? 'isolate-iot' : undefined,
  };
}

/**
 * Rule 3 — Weak Signal / Dead Zone
 * RSSI ≤ -75 dBm AND SNR ≤ 15 dB with retry rate > 15%.
 */
export function evaluateWeakSignal(device: Device): DiagnosticResult {
  const weakRSSI = device.rssiValue <= -75;
  const lowSNR = device.snrValue <= 15;
  const retryVal = parseFloat(device.retryRate?.replace('%', '') ?? '0');
  const highRetry = retryVal > 15;
  const triggered = weakRSSI && lowSNR && highRetry;

  return {
    ruleId: 'weak-signal',
    ruleName: 'Weak Signal / Dead Zone',
    severity: 'critical' as Severity,
    deviceId: device.id,
    deviceName: device.name,
    triggered,
    description: triggered
      ? `${device.name} has weak signal (${device.rssi}), low SNR (${device.snr}), and high retry rate (${device.retryRate}). Likely too far from AP or behind heavy barriers.`
      : `${device.name} signal strength is adequate.`,
    recommendation: triggered
      ? 'Relocate the Access Point closer, deploy a mesh node, or adjust transmit power.'
      : 'No action required.',
    impact: triggered
      ? `Packet loss at ${device.packetLoss} with ${device.retryRate} retries causing severe degradation.`
      : 'No impact.',
    actionCommand: triggered ? 'deploy-mesh' : undefined,
  };
}

/**
 * Rule 4 — Channel Congestion
 * Airtime utilization > 70% and the device is showing performance degradation.
 */
export function evaluateChannelCongestion(device: Device): DiagnosticResult {
  const highAirtime = (device.airtimeUtilization ?? 0) > 65;
  const retryVal = parseFloat(device.retryRate?.replace('%', '') ?? '0');
  const highRetry = retryVal > 7;
  const triggered = highAirtime && highRetry;

  return {
    ruleId: 'channel-congestion',
    ruleName: 'Channel Congestion',
    severity: 'warning' as Severity,
    deviceId: device.id,
    deviceName: device.name,
    triggered,
    description: triggered
      ? `Channel ${device.channelNumber ?? 'N/A'} used by ${device.name} has ${device.airtimeUtilization}% airtime utilization with ${device.retryRate} retry rate.`
      : `${device.name} channel utilization is within normal range.`,
    recommendation: triggered
      ? 'Switch AP channel to the cleanest available (for 2.4 GHz: Ch 1, 6, or 11). Consider migrating traffic to 5 GHz / 6 GHz.'
      : 'No action required.',
    impact: triggered
      ? `Link rate degraded to ${device.linkRate} (theoretical max: ${device.maxTheoreticalRate}).`
      : 'No impact.',
    actionCommand: triggered ? 'optimize-channel' : undefined,
  };
}

/**
 * Rule 5 — Channel Width Mismatch
 * AP is configured for narrow width (20MHz) on 5GHz/6GHz while environment is clean.
 */
export function evaluateChannelWidthMismatch(device: Device): DiagnosticResult {
  const on5or6 = device.activeBand === '5GHz' || device.activeBand === '6GHz';
  const narrowWidth = device.channelWidth === '20 MHz' || device.channelWidth === '40 MHz';
  const goodSignal = device.rssiValue >= -65;
  const triggered = on5or6 && narrowWidth && goodSignal;

  return {
    ruleId: 'width-mismatch',
    ruleName: 'Channel Width Mismatch',
    severity: 'info' as Severity,
    deviceId: device.id,
    deviceName: device.name,
    triggered,
    description: triggered
      ? `${device.name} is on ${device.activeBand} with only ${device.channelWidth} width despite strong signal (${device.rssi}). Wider channel could unlock higher throughput.`
      : `${device.name} channel width is appropriate for its environment.`,
    recommendation: triggered
      ? 'Increase AP channel width to 80 MHz (or 160 MHz) on clean UNII-1 / UNII-3 bands.'
      : 'No action required.',
    impact: triggered
      ? `Current link rate ${device.linkRate} could increase 2-4x with wider channel.`
      : 'No impact.',
    actionCommand: triggered ? 'widen-channel' : undefined,
  };
}

/**
 * Run all 5 diagnostic rules against a single device.
 */
export function runAllDiagnostics(device: Device): DiagnosticResult[] {
  return [
    evaluateBandMismatch(device),
    evaluateLegacyDrag(device),
    evaluateWeakSignal(device),
    evaluateChannelCongestion(device),
    evaluateChannelWidthMismatch(device),
  ];
}

/**
 * Run all diagnostics across an array of devices.
 * Returns only triggered results sorted by severity.
 */
export function runNetworkDiagnostics(devices: Device[]): DiagnosticResult[] {
  const severityOrder: Record<Severity, number> = {
    critical: 0,
    warning: 1,
    info: 2,
  };

  const all = devices.flatMap((d) => runAllDiagnostics(d));
  return all
    .filter((r) => r.triggered)
    .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
}
