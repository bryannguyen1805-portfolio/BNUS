import { NextResponse } from 'next/server';
import { parseGoogleMapsCoords } from '@bnus/core';
import { searchPlacesFast } from '@/lib/places/geocoder';

const GOOGLE_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'google.com',
  'www.google.com',
  'maps.google.com',
]);

const TIKTOK_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'vt.tiktok.com',
  'vm.tiktok.com',
  'm.tiktok.com',
]);

function extractDistrictFromText(text: string): string {
  const match = text.match(
    /\b(Quận\s*\d+|Q\.?\s*\d+|Quận\s+[^\s,;]+(?:\s+[^\s,;]+)?|Bình Thạnh|Phú Nhuận|Gò Vấp|Tân Bình|Tân Phú|Bình Tân|Thủ Đức|District\s*\d+)\b/i
  );
  if (!match) return '';
  return match[1].replace(/^Q\.?\s*/i, 'Quận ').trim();
}

function extractPlaceNameFromGoogleUrl(urlStr: string): string {
  const match = urlStr.match(/\/maps\/place\/([^/@?]+)/i);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1].replace(/\+/g, ' ')).trim();
  } catch {
    return match[1].replace(/\+/g, ' ').trim();
  }
}

function extractMetaContent(html: string, prop: string): string {
  const regex = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
    'i'
  );
  const altRegex = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
    'i'
  );
  const m = html.match(regex) || html.match(altRegex);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim() : '';
}

async function searchPhotonSingle(query: string): Promise<{
  name: string;
  district: string;
  coords: { lat: number; lng: number };
} | null> {
  if (!query || query.length < 3) return null;
  const results = await searchPlacesFast(query, { limit: 1 });
  const first = results[0];
  if (!first) return null;
  return {
    name: first.name,
    district: first.district,
    coords: first.coords,
  };
}

async function resolveRedirectUrlFast(startUrl: string): Promise<string> {
  let current = startUrl;
  for (let hop = 0; hop < 5; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BNUS/1.0)' },
        signal: controller.signal,
      });
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        current = new URL(loc, current).toString();
        continue;
      }
      return res.url || current;
    } catch {
      return current;
    } finally {
      clearTimeout(timer);
    }
  }
  return current;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawInput = (body.url ?? '').trim();
    const rawUrl = rawInput.match(/https:\/\/\S+?(?=https:\/\/|$)/i)?.[0]?.trim() || rawInput;
    if (!rawUrl) {
      return NextResponse.json({ ok: false, error: 'Missing url' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return NextResponse.json({ ok: false, error: 'Invalid URL' }, { status: 400 });
    }

    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'https:') {
      return NextResponse.json({ ok: false, error: 'Only HTTPS links are allowed' }, { status: 400 });
    }

    // 1. TikTok Link Resolution via oEmbed
    if (TIKTOK_HOSTS.has(host)) {
      const res = await fetch(rawUrl, { method: 'GET', redirect: 'follow' });
      const finalUrl = res.url || rawUrl;
      let caption = '';
      try {
        const oembedRes = await fetch(
          `https://www.tiktok.com/oembed?url=${encodeURIComponent(finalUrl)}`
        );
        if (oembedRes.ok) {
          const oembed = (await oembedRes.json()) as { title?: string };
          caption = (oembed.title ?? '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
        }
      } catch {
        // ignore oEmbed fallback failure
      }

      const district = extractDistrictFromText(caption);
      const candidateQuery = caption.split(/[|\n•]/)[0]?.trim().slice(0, 70) || '';
      const found = candidateQuery ? await searchPhotonSingle(candidateQuery) : null;

      return NextResponse.json({
        ok: true,
        source: 'tiktok',
        resolvedUrl: finalUrl,
        caption,
        placeName: found?.name || candidateQuery.slice(0, 48),
        district: district || found?.district || '',
        coords: found?.coords ?? null,
      });
    }

    // 2. Google Maps Link Resolution
    if (!GOOGLE_HOSTS.has(host)) {
      return NextResponse.json(
        { ok: false, error: 'Only Google Maps or TikTok HTTPS links are allowed' },
        { status: 400 }
      );
    }

    const directCoords = parseGoogleMapsCoords(rawUrl);
    const directName = extractPlaceNameFromGoogleUrl(rawUrl);
    if (directCoords && directName) {
      return NextResponse.json({
        ok: true,
        source: 'google_maps',
        coords: directCoords,
        placeName: directName,
        district: extractDistrictFromText(directName),
        resolvedUrl: rawUrl,
      });
    }

    const finalUrl = await resolveRedirectUrlFast(rawUrl);
    let coords = parseGoogleMapsCoords(finalUrl) || directCoords;
    let ogTitle = '';
    let ogDesc = '';
    const urlName = extractPlaceNameFromGoogleUrl(finalUrl);
    let qParam = '';
    try {
      qParam = new URL(finalUrl).searchParams.get('q')?.trim() || '';
    } catch {
      qParam = '';
    }

    // Only download HTML if neither coordinates nor ?q= address were found in finalUrl
    if (!coords && !qParam && !urlName) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(finalUrl, {
          method: 'GET',
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; BNUS/1.0)' },
          signal: controller.signal,
        });
        clearTimeout(timer);
        const html = await res.text();
        coords = parseGoogleMapsCoords(html) || coords;
        ogTitle = extractMetaContent(html, 'og:title')
          .replace(/\s*[-·|]\s*Google Maps$/i, '')
          .trim();
        ogDesc = extractMetaContent(html, 'og:description');
      } catch {
        // ignore HTML fallback timeout
      }
    }
    const qParts = qParam
      .split(',')
      .map((s) => s.replace(/\b\d{5,6}\b/g, '').trim())
      .filter(Boolean);
    const qName = qParts[0] || '';
    const placeName =
      (ogTitle && ogTitle !== 'Google Maps' ? ogTitle : '') || urlName || directName || qName;
    let district = extractDistrictFromText(`${ogTitle} ${ogDesc} ${finalUrl} ${qParam}`);

    if (!coords) {
      const candidates = [
        qParam.replace(/\b\d{5,6}\b/g, '').trim(),
        qParts.length > 1 ? qParts.slice(1).join(', ') : '',
        qParts.length > 2 ? `${qParts[1]}, ${qParts[qParts.length - 1]}` : '',
        placeName,
      ].filter((q, idx, arr) => q.length >= 3 && arr.indexOf(q) === idx);

      for (const candidate of candidates) {
        const found = await searchPhotonSingle(candidate);
        if (found?.coords) {
          coords = found.coords;
          if (!district && found.district) {
            district = found.district;
          }
          break;
        }
      }
    }

    if (!coords) {
      return NextResponse.json({ ok: false, error: 'Could not extract coordinates from link' }, { status: 422 });
    }

    return NextResponse.json({
      ok: true,
      source: 'google_maps',
      coords,
      placeName,
      district,
      resolvedUrl: finalUrl,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Failed to resolve link' }, { status: 500 });
  }
}
