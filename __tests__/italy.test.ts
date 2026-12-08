import { describe, expect, it } from '@jest/globals';

import { isInItaly, ITALY_MAX_BOUNDS, ITALY_OVERVIEW, START_ZOOM, startView } from '@/lib/italy';

const MILANO = { lat: 45.4642, lng: 9.19 };

describe('isInItaly', () => {
  it.each([
    ['Milano', MILANO],
    ['Lampedusa', { lat: 35.5, lng: 12.6 }],
    ['Pantelleria', { lat: 36.83, lng: 11.94 }],
    ['Cagliari', { lat: 39.22, lng: 9.12 }],
    ['Otranto', { lat: 40.15, lng: 18.49 }],
    ['Vetta d’Italia', { lat: 47.09, lng: 12.18 }],
  ])('%s is in Italy', (_name: string, point: { lat: number; lng: number }) => {
    expect(isInItaly(point)).toBe(true);
  });

  it.each([
    ['Parigi', { lat: 48.86, lng: 2.35 }],
    ['Vienna', { lat: 48.21, lng: 16.37 }],
    ['Belgrado', { lat: 44.79, lng: 20.45 }],
    ['New York', { lat: 40.71, lng: -74.0 }],
  ])('%s is not', (_name: string, point: { lat: number; lng: number }) => {
    expect(isInItaly(point)).toBe(false);
  });
});

describe('ITALY_MAX_BOUNDS', () => {
  it('keeps every island inside the camera box', () => {
    const [west, south, east, north] = ITALY_MAX_BOUNDS;
    for (const p of [
      { lat: 35.49, lng: 12.6 }, // Lampedusa
      { lat: 36.83, lng: 11.94 }, // Pantelleria
      { lat: 38.9, lng: 8.4 }, // Sardegna sud-ovest
      { lat: 40.15, lng: 18.52 }, // Otranto
      { lat: 47.09, lng: 12.18 }, // Vetta d'Italia
    ]) {
      expect(p.lng).toBeGreaterThan(west);
      expect(p.lng).toBeLessThan(east);
      expect(p.lat).toBeGreaterThan(south);
      expect(p.lat).toBeLessThan(north);
    }
  });
});

describe('startView', () => {
  it('centres on the user when in Italy', () => {
    expect(startView(MILANO, MILANO)).toEqual({ center: MILANO, zoom: START_ZOOM });
  });

  it('shows the whole of Italy when the user is abroad', () => {
    expect(startView({ lat: 48.86, lng: 2.35 }, MILANO)).toEqual(ITALY_OVERVIEW);
  });

  it('falls back to the default centre without a location', () => {
    expect(startView(null, MILANO)).toEqual({ center: MILANO, zoom: START_ZOOM });
  });
});
