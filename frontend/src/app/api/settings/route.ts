// ============================================================
// API: GET/POST /api/settings — App Settings CRUD
// ============================================================
import { NextRequest, NextResponse } from 'next/server';
import { DEFAULT_SETTINGS } from '@/lib/types';
import type { AppSettings } from '@/lib/types';

// In-memory store (persists during server lifetime)
let currentSettings: AppSettings = { ...DEFAULT_SETTINGS };

export async function GET() {
  return NextResponse.json(currentSettings);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  currentSettings = {
    ...currentSettings,
    ...body,
  };

  return NextResponse.json({
    success: true,
    settings: currentSettings,
  });
}
