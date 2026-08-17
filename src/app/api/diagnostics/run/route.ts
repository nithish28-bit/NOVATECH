// ============================================================
// API: POST /api/diagnostics/run — Execute Network Diagnostics
// ============================================================
import { NextResponse } from 'next/server';
import { SAMPLE_DEVICES } from '@/lib/data';
import { runNetworkDiagnostics } from '@/lib/diagnostic-engine';

export async function POST() {
  const results = runNetworkDiagnostics(SAMPLE_DEVICES);

  return NextResponse.json({
    timestamp: new Date().toISOString(),
    devicesScanned: SAMPLE_DEVICES.length,
    totalIssues: results.length,
    critical: results.filter((r) => r.severity === 'critical').length,
    warning: results.filter((r) => r.severity === 'warning').length,
    info: results.filter((r) => r.severity === 'info').length,
    results,
  });
}
