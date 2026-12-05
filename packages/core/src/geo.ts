import type { Coordinates } from './types';

export function haversineMeters(a: Coordinates, b: Coordinates): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    const km = Math.round(meters / 100) / 10;
    return `${km.toFixed(1)} km`;
  }
  return `${Math.max(0, Math.round(meters))}m`;
}

/**
 * Obfuscates coordinates within ~55%–100% of target radiusMeters for 3A Approximate mode.
 */
export function obfuscateCoordinates(origin: Coordinates, radiusMeters = 500): Coordinates {
  const angle = Math.random() * 2 * Math.PI;
  const dist = radiusMeters * (0.55 + Math.random() * 0.45);
  const dLat = (dist * Math.cos(angle)) / 111_320;
  const dLng = (dist * Math.sin(angle)) / (111_320 * Math.cos((origin.lat * Math.PI) / 180));
  return {
    lat: Number((origin.lat + dLat).toFixed(5)),
    lng: Number((origin.lng + dLng).toFixed(5)),
  };
}

export function isLocationStale(
  updatedAtIso: string | null | undefined,
  nowMs = Date.now(),
  thresholdMinutes = 30
): boolean {
  if (!updatedAtIso) return true;
  const updatedMs = Date.parse(updatedAtIso);
  if (Number.isNaN(updatedMs)) return true;
  return nowMs - updatedMs >= thresholdMinutes * 60 * 1000;
}

export function parseGoogleMapsCoords(url: string): Coordinates | null {
  if (!url) return null;
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    return { lat: Number(atMatch[1]), lng: Number(atMatch[2]) };
  }
  const qMatch = url.match(/[?&](?:q|query|ll)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (qMatch) {
    return { lat: Number(qMatch[1]), lng: Number(qMatch[2]) };
  }
  const bangMatch = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (bangMatch) {
    return { lat: Number(bangMatch[1]), lng: Number(bangMatch[2]) };
  }
  return null;
}

export function buildGoogleMapsDirectionsUrl(coords: Coordinates): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}`;
}
