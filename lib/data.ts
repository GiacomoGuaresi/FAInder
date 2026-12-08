import { FAI_DATA_URL } from './constants';
import { FaiPoint } from './types';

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

export const sanitizePoints = (data: unknown): FaiPoint[] => (Array.isArray(data) ? data.filter(isValidPoint) : []);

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
