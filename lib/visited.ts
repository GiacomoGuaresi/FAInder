import { validCents } from './money';
import { VisitedPlace } from './types';

/**
 * Legge i luoghi visitati salvati in AsyncStorage.
 * Accetta entrambi i formati usati dall'app: array di id (`[1, 2]`)
 * e array di oggetti (`[{ id, visitDate, savedCents? }]`). Tutto il resto dà una lista vuota.
 */
export const parseVisited = (stored: string | null | undefined): VisitedPlace[] => {
  if (!stored) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) {
    return [];
  }

  const seen = new Set<number>();
  const places: VisitedPlace[] = [];
  parsed.forEach(item => {
    let place: VisitedPlace | null = null;
    if (typeof item === 'number') {
      place = { id: item, visitDate: '' };
    } else if (item && typeof item === 'object' && typeof item.id === 'number') {
      place = { id: item.id, visitDate: typeof item.visitDate === 'string' ? item.visitDate : '' };
      const savedCents = validCents(item.savedCents);
      if (savedCents) place.savedCents = savedCents;
    }
    if (place && !seen.has(place.id)) {
      seen.add(place.id);
      places.push(place);
    }
  });
  return places;
};

/** Serializza i luoghi visitati mantenendo le date note e, dove c'è, il risparmio. */
export const serializeVisited = (
  ids: Iterable<number>,
  visitDates: Map<number, string>,
  savings?: Map<number, number>
): string =>
  JSON.stringify(
    Array.from(ids).map(id => {
      const savedCents = savings?.get(id);
      return { id, visitDate: visitDates.get(id) ?? '', ...(savedCents ? { savedCents } : {}) };
    })
  );
