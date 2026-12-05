import { NextResponse } from 'next/server';
import { parseGoogleMapsCoords } from '@bnus/core';

const ALLOWED_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'google.com',
  'www.google.com',
  'maps.google.com',
]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = (body.url ?? '').trim();
    if (!rawUrl) {
      return NextResponse.json({ ok: false, error: 'Missing url' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid URL' }, { status: 400 });
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
      return NextResponse.json({ ok: false, error: 'Only Google Maps HTTPS links are allowed' }, { status: 400 });
    }

    const directCoords = parseGoogleMapsCoords(rawUrl);
    if (directCoords) {
      return NextResponse.json({ ok: true, coords: directCoords, resolvedUrl: rawUrl });
    }

    const res = await fetch(rawUrl, { method: 'GET', redirect: 'follow' });
    const finalUrl = res.url || rawUrl;
    const coords = parseGoogleMapsCoords(finalUrl);
    if (!coords) {
      return NextResponse.json({ ok: false, error: 'Could not extract coordinates from link' }, { status: 422 });
    }
    return NextResponse.json({ ok: true, coords, resolvedUrl: finalUrl });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to resolve Google Maps link' }, { status: 500 });
  }
}
