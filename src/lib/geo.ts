export const POLAND_BOUNDS = { latMin: 48.9, latMax: 55.0, lngMin: 13.9, lngMax: 24.3 };
export const ROUNDS_PER_GAME = 5;
export const TIME_LIMIT_SEC = 60;
export const FULL_POINTS_SEC = 20;
export const GRACE_SEC = 5;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export function calcScore(distanceKm: number): number {
  return Math.round(5000 * Math.exp(-distanceKm / 150));
}

/** Mnoznik czasu: 1.0 do 20 s, liniowo do 0.5 przy 60 s, 0 po przekroczeniu limitu + tolerancji. */
export function timeFactor(elapsedSec: number): number {
  if (elapsedSec > TIME_LIMIT_SEC + GRACE_SEC) return 0;
  if (elapsedSec <= FULL_POINTS_SEC) return 1;
  const t = Math.min(1, (elapsedSec - FULL_POINTS_SEC) / (TIME_LIMIT_SEC - FULL_POINTS_SEC));
  return 1 - 0.5 * t;
}

export function inPoland(lat: number, lng: number): boolean {
  const b = POLAND_BOUNDS;
  return (
    Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= b.latMin && lat <= b.latMax && lng >= b.lngMin && lng <= b.lngMax
  );
}
