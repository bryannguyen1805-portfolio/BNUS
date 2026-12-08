export interface FastPlaceCandidate {
  id: string;
  name: string;
  district: string;
  address: string;
  coords: { lat: number; lng: number };
}

async function fetchJsonWithTimeout<T>(url: string, init: RequestInit, timeoutMs: number): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function searchArcGis(
  query: string,
  opts: { lat?: string; lng?: string; limit?: number }
): Promise<FastPlaceCandidate[]> {
  const qs = new URLSearchParams({
    SingleLine: query,
    f: 'json',
    outFields: 'PlaceName,Place_addr,District,City',
    maxLocations: String(opts.limit ?? 5),
  });
  if (opts.lat && opts.lng) {
    qs.set('location', `${opts.lng},${opts.lat}`);
  }

  const data = await fetchJsonWithTimeout<{
    candidates?: Array<{
      address?: string;
      location?: { x?: number; y?: number };
      attributes?: {
        PlaceName?: string;
        Place_addr?: string;
        District?: string;
        City?: string;
      };
    }>;
  }>(
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${qs.toString()}`,
    { headers: { 'User-Agent': 'BNUS-App/1.0' } },
    2800
  );

  return (data?.candidates ?? [])
    .filter((c) => typeof c.location?.y === 'number' && typeof c.location?.x === 'number')
    .map((c, idx) => {
      const attr = c.attributes ?? {};
      const title = attr.PlaceName || c.address || query;
      const district = attr.District || attr.City || '';
      const address = attr.Place_addr || c.address || '';
      return {
        id: `arcgis-${c.location!.y}-${c.location!.x}-${idx}`,
        name: title,
        district,
        address,
        coords: { lat: Number(c.location!.y), lng: Number(c.location!.x) },
      };
    });
}

async function searchNominatim(query: string, limit = 5): Promise<FastPlaceCandidate[]> {
  const qs = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    addressdetails: '1',
    limit: String(limit),
  });
  const data = await fetchJsonWithTimeout<
    Array<{
      place_id?: number;
      name?: string;
      display_name?: string;
      lat?: string;
      lon?: string;
      address?: {
        suburb?: string;
        city_district?: string;
        district?: string;
        county?: string;
        city?: string;
      };
    }>
  >(
    `https://nominatim.openstreetmap.org/search?${qs.toString()}`,
    { headers: { 'User-Agent': 'BNUS-App/1.0 (https://bnus.bryanportfolio.io.vn)' } },
    2800
  );

  return (data ?? [])
    .filter((r) => r.lat && r.lon)
    .map((r, idx) => {
      const addr = r.address ?? {};
      const district = addr.city_district || addr.suburb || addr.district || addr.county || addr.city || '';
      return {
        id: `nom-${r.place_id ?? idx}`,
        name: r.name || r.display_name?.split(',')[0]?.trim() || query,
        district,
        address: r.display_name || '',
        coords: { lat: Number(r.lat), lng: Number(r.lon) },
      };
    });
}

export async function searchPlacesFast(
  query: string,
  opts: { lat?: string; lng?: string; limit?: number } = {}
): Promise<FastPlaceCandidate[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const arcgis = await searchArcGis(clean, opts);
  if (arcgis.length > 0) return arcgis;

  return searchNominatim(clean, opts.limit ?? 5);
}
