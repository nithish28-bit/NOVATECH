// ============================================================
// API: GET /api/devices — Proxies to live backend telemetry
// Falls back to sample data if backend is unreachable
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { SAMPLE_DEVICES } from '@/lib/data';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const search = searchParams.get('search')?.toLowerCase() ?? '';
  const band = searchParams.get('band') ?? 'ALL';
  const status = searchParams.get('status') ?? 'ALL';
  const sort = searchParams.get('sort') ?? 'health';
  const type = searchParams.get('type') ?? 'ALL';

  // Try fetching live data from backend
  try {
    const res = await fetch(`${BACKEND_URL}/api/telemetry/live`, {
      next: { revalidate: 0 },
    });

    if (res.ok) {
      const telemetry = await res.json();
      if (telemetry.clients && telemetry.clients.length > 0) {
        return NextResponse.json({
          devices: telemetry.clients,
          total: telemetry.clients.length,
          source: 'live',
        });
      }
    }
  } catch {
    // Fall through to sample data
  }

  // Fallback: use sample data
  let devices = [...SAMPLE_DEVICES];

  if (search) {
    devices = devices.filter(
      (d) =>
        d.name.toLowerCase().includes(search) ||
        d.mac.toLowerCase().includes(search) ||
        d.ip.toLowerCase().includes(search) ||
        d.type.toLowerCase().includes(search) ||
        (d.manufacturer?.toLowerCase().includes(search) ?? false) ||
        d.ap.toLowerCase().includes(search)
    );
  }

  if (band !== 'ALL') {
    devices = devices.filter((d) => d.activeBand.includes(band));
  }

  if (status !== 'ALL') {
    devices = devices.filter((d) => d.status === status);
  }

  if (type !== 'ALL') {
    devices = devices.filter((d) => d.type === type);
  }

  switch (sort) {
    case 'health':
      devices.sort((a, b) => a.healthScore - b.healthScore);
      break;
    case 'health-desc':
      devices.sort((a, b) => b.healthScore - a.healthScore);
      break;
    case 'rssi':
      devices.sort((a, b) => a.rssiValue - b.rssiValue);
      break;
    case 'linkRate':
      devices.sort((a, b) => b.linkRateValue - a.linkRateValue);
      break;
    case 'name':
      devices.sort((a, b) => a.name.localeCompare(b.name));
      break;
  }

  return NextResponse.json({
    devices,
    total: devices.length,
    source: 'sample',
  });
}
