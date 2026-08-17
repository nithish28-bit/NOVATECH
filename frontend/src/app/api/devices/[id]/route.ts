// ============================================================
// API: GET/POST /api/devices/[id] — Device Detail & Actions
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { SAMPLE_DEVICES } from '@/lib/data';
import { runAllDiagnostics } from '@/lib/diagnostic-engine';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const device = SAMPLE_DEVICES.find((d) => d.id === id);

  if (!device) {
    return NextResponse.json({ error: 'Device not found' }, { status: 404 });
  }

  const diagnostics = runAllDiagnostics(device);

  return NextResponse.json({
    device,
    diagnostics,
    triggeredRules: diagnostics.filter((d) => d.triggered),
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const action = body.action as string;
  const device = SAMPLE_DEVICES.find((d) => d.id === id);

  if (!device) {
    return NextResponse.json({ error: 'Device not found' }, { status: 404 });
  }

  // Simulate action execution
  const actionMessages: Record<string, string> = {
    'steer-5ghz': `Band steering signal sent for ${device.name}. Reassociating to 5 GHz.`,
    'isolate-iot': `${device.name} queued for IoT VLAN isolation.`,
    'deploy-mesh': `Mesh node deployment recommended near ${device.name} location.`,
    'optimize-channel': `Channel optimization initiated for AP ${device.ap}.`,
    'widen-channel': `Channel width expansion requested for ${device.ap}.`,
    'reassociate': `Disconnect & reassociate signal sent to ${device.name}.`,
  };

  return NextResponse.json({
    success: true,
    message: actionMessages[action] || `Action "${action}" executed for ${device.name}.`,
    deviceId: id,
    action,
  });
}
