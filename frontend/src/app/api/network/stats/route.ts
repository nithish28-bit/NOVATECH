// ============================================================
// API: GET /api/network/stats — Network Health & Band Metrics
// ============================================================
import { NextResponse } from 'next/server';
import { INITIAL_NETWORK_STATS, SAMPLE_DEVICES } from '@/lib/data';
import { runNetworkDiagnostics } from '@/lib/diagnostic-engine';

export async function GET() {
  const diagnostics = runNetworkDiagnostics(SAMPLE_DEVICES);

  return NextResponse.json({
    stats: INITIAL_NETWORK_STATS,
    diagnosticsSummary: {
      totalTriggered: diagnostics.length,
      critical: diagnostics.filter((d) => d.severity === 'critical').length,
      warning: diagnostics.filter((d) => d.severity === 'warning').length,
      info: diagnostics.filter((d) => d.severity === 'info').length,
    },
    diagnostics,
  });
}
