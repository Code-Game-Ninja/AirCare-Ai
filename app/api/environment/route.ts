import { NextRequest, NextResponse } from 'next/server';
import { orchestrateEnvironmentalData } from '@/lib/ai/api-orchestrator';
import { checkRateLimit } from '@/lib/security/ssrf';

export async function GET(req: NextRequest) {
  const clientIp = req.headers.get('x-forwarded-for') || 'local';
  const rate = checkRateLimit(`env-${clientIp}`, 120, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Please wait before refreshing.' },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const city = searchParams.get('city') || 'New Delhi';
  const refresh = searchParams.get('refresh') === '1';
  const allowDemoFallback = searchParams.get('demo') === '1';
  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');
  const lat = latParam !== null ? parseFloat(latParam) : undefined;
  const lon = lonParam !== null ? parseFloat(lonParam) : undefined;
  const hasValidCoords =
    lat !== undefined &&
    lon !== undefined &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180;

  try {
    const snapshot = await orchestrateEnvironmentalData(city, {
      forceRefresh: refresh,
      allowDemoFallback,
      lat: hasValidCoords ? lat : undefined,
      lon: hasValidCoords ? lon : undefined,
    });
    return NextResponse.json(snapshot);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load environmental telemetry' },
      { status: 500 }
    );
  }
}
