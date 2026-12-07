import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  const lat = req.nextUrl.searchParams.get('lat')?.trim();
  const lng = req.nextUrl.searchParams.get('lng')?.trim();

  if (q.length < 2) {
    return NextResponse.json({ ok: true, results: [] });
  }

  try {
    const qs = new URLSearchParams({ q, limit: '5' });
    if (lat && lng) {
      qs.set('lat', lat);
      qs.set('lon', lng);
    }

    const res = await fetch(`https://photon.komoot.io/api/?${qs.toString()}`, {
      headers: { 'User-Agent': 'BNUS-App/1.0' },
    });
    if (!res.ok) {
      return NextResponse.json({ ok: true, results: [] });
    }

    const json = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          osm_id?: number;
          name?: string;
          street?: string;
          housenumber?: string;
          district?: string;
          county?: string;
          city?: string;
          state?: string;
        };
      }>;
    };

    const results = (json.features ?? [])
      .filter((f) => f.geometry?.coordinates && f.geometry.coordinates.length >= 2)
      .map((f, idx) => {
        const p = f.properties ?? {};
        const [lon, la] = f.geometry!.coordinates!;
        const title = p.name || [p.housenumber, p.street].filter(Boolean).join(' ') || q;
        const district = p.district || p.county || p.city || p.state || '';
        const address = [p.housenumber, p.street, district, p.city]
          .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
          .join(', ');
        return {
          id: String(p.osm_id ?? `${la}-${lon}-${idx}`),
          name: title,
          district,
          address,
          coords: { lat: Number(la), lng: Number(lon) },
        };
      });

    return NextResponse.json({ ok: true, results });
  } catch {
    return NextResponse.json({ ok: true, results: [] });
  }
}
