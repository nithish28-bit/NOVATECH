// ============================================================
// API: GET /api/rf/spectrum — RF Spectrum Data
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { getSpectrumData } from '@/lib/spectrum-data';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const band = (searchParams.get('band') ?? '2.4GHz') as '2.4GHz' | '5GHz' | '6GHz';

  const data = getSpectrumData(band);

  return NextResponse.json(data);
}
