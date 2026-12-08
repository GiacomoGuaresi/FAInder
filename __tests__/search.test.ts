import { describe, expect, it } from '@jest/globals';

import { normalize, searchPlaces } from '@/lib/search';
import { FaiPoint } from '@/lib/types';

const point = (id: number, title: string): FaiPoint => ({ id, title, lat: 0, lng: 0, url: '' });

const points = [
  point(1, 'Villa Necchi Campiglio'),
  point(2, 'Abbazia di San Fruttuoso'),
  point(3, 'Villa dei Vescovi'),
  point(4, 'Castello di Masino'),
  point(5, 'Sant&#39;Anna di Stazzema'),
  point(6, 'Baia di Ieranto'),
];

describe('normalize', () => {
  it('lowercases, strips accents, apostrophes and html entities', () => {
    expect(normalize('Sant&#39;Anna  à Città')).toBe('santanna a citta');
  });
});

describe('searchPlaces', () => {
  it('returns nothing for an empty query', () => {
    expect(searchPlaces(points, '   ')).toEqual([]);
  });

  it('ranks prefix matches first, then word starts, then substrings', () => {
    // prefisso (3) batte inizio parola (2); a parità, ordine alfabetico
    expect(searchPlaces(points, 'san').map(p => p.id)).toEqual([5, 2]);
    expect(searchPlaces(points, 'vi').map(p => p.id)).toEqual([3, 1]);
    // sottostringa (1) viene dopo l'inizio di parola (2)
    expect(searchPlaces(points, 'ma').map(p => p.id)).toEqual([4, 5]);
  });

  it('requires every token to match', () => {
    expect(searchPlaces(points, 'villa vescovi').map(p => p.id)).toEqual([3]);
    expect(searchPlaces(points, 'villa fruttuoso')).toEqual([]);
  });

  it('ignores accents and apostrophes in the query', () => {
    expect(searchPlaces(points, "sant'anna").map(p => p.id)).toEqual([5]);
    expect(searchPlaces(points, 'santanna').map(p => p.id)).toEqual([5]);
    expect(searchPlaces(points, 'Abbazía').map(p => p.id)).toEqual([2]);
  });

  it('respects the limit', () => {
    expect(searchPlaces(points, 'di', 2)).toHaveLength(2);
  });
});
