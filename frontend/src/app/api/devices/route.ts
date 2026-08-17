// ============================================================
// API: GET /api/devices — List, Search, Filter, Sort Devices
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { SAMPLE_DEVICES } from '@/lib/data';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const search = searchParams.get('search')?.toLowerCase() ?? '';
  const band = searchParams.get('band') ?? 'ALL';
  const status = searchParams.get('status') ?? 'ALL';
  const sort = searchParams.get('sort') ?? 'health';
  const type = searchParams.get('type') ?? 'ALL';

  let devices = [...SAMPLE_DEVICES];

  // Search filter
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

  // Band filter
  if (band !== 'ALL') {
    devices = devices.filter((d) => d.activeBand.includes(band));
  }

  // Status filter
  if (status !== 'ALL') {
    devices = devices.filter((d) => d.status === status);
  }

  // Type filter
  if (type !== 'ALL') {
    devices = devices.filter((d) => d.type === type);
  }

  // Sort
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
  });
}
