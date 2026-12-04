import { GITHUB_URL } from './constants';

export interface AddressResult {
  displayName: string;
  lat: number;
  lng: number;
}

type Fetch = typeof fetch;

const ENDPOINT = 'https://nominatim.openstreetmap.org/search';

/**
 * Geocodifica un indirizzo con Nominatim (solo Italia, un risultato).
 * Rispetta la policy d'uso: User-Agent identificativo, una richiesta per invio esplicito.
 */
export const searchAddress = async (
  query: string,
  fetchImpl: Fetch = fetch,
  appVersion: string = '2.0'
): Promise<AddressResult | null> => {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const url = `${ENDPOINT}?format=json&limit=1&countrycodes=it&q=${encodeURIComponent(trimmed)}`;
  const response = await fetchImpl(url, {
    headers: { 'User-Agent': `FAInder/${appVersion} (+${GITHUB_URL})`, Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Nominatim HTTP ${response.status}`);
  const text = await response.text();
  if (!text.trim()) return null;
  const data: unknown = JSON.parse(text);
  if (!Array.isArray(data) || data.length === 0) return null;
  const first = data[0];
  const lat = parseFloat(first?.lat);
  const lng = parseFloat(first?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { displayName: typeof first.display_name === 'string' ? first.display_name : trimmed, lat, lng };
};
