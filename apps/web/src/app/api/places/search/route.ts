import { NextRequest, NextResponse } from 'next/server';
import { searchPlacesFast } from '@/lib/places/geocoder';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  const lat = req.nextUrl.searchParams.get('lat')?.trim();
  const lng = req.nextUrl.searchParams.get('lng')?.trim();

  if (q.length < 2) {
    return NextResponse.json({ ok: true, results: [] });
  }

  try {
    const results = await searchPlacesFast(q, { lat, lng, limit: 5 });
    return NextResponse.json({ ok: true, results });
  } catch {
    return NextResponse.json({ ok: true, results: [] });
  }
}
