import { FAI_DATA_URL } from './constants';
import { FaiPoint, PlaceImage } from './types';

type Fetch = typeof fetch;

/** Un punto è usabile se ha id, titolo e coordinate numeriche finite. */
export const isValidPoint = (value: unknown): value is FaiPoint => {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.id === 'number' &&
    typeof point.title === 'string' &&
    typeof point.lat === 'number' &&
    Number.isFinite(point.lat) &&
    typeof point.lng === 'number' &&
    Number.isFinite(point.lng) &&
    typeof point.url === 'string'
  );
};

const isHttps = (value: unknown): value is string => typeof value === 'string' && value.startsWith('https://');

/** La foto è facoltativa: se è malformata si scarta lei, non il luogo. */
export const sanitizeImage = (value: unknown): PlaceImage | undefined => {
  if (!value || typeof value !== 'object') return undefined;
  const image = value as Record<string, unknown>;
  if (!isHttps(image.url) || (image.source !== 'fai' && image.source !== 'wikimedia')) return undefined;
  return {
    url: image.url,
    source: image.source,
    ...(typeof image.credit === 'string' && image.credit.trim() ? { credit: image.credit.trim() } : {}),
    ...(isHttps(image.page) ? { page: image.page } : {}),
  };
};

export const sanitizePoints = (data: unknown): FaiPoint[] => {
  if (!Array.isArray(data)) return [];
  return data.filter(isValidPoint).map(point => {
    if (point.image === undefined) return point;
    const { image: rawImage, ...rest } = point;
    const image = sanitizeImage(rawImage);
    return image ? { ...rest, image } : rest;
  });
};

/**
 * Scarica la copia aggiornata dei luoghi. Restituisce `null` se la rete o il
 * contenuto non sono validi: chi chiama tiene la copia inclusa nell'app.
 */
export const fetchRemotePlaces = async (
  fetchImpl: Fetch = fetch,
  url: string = FAI_DATA_URL,
  timeoutMs: number = 10000
): Promise<FaiPoint[] | null> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      return null;
    }
    const points = sanitizePoints(await response.json());
    return points.length > 0 ? points : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
