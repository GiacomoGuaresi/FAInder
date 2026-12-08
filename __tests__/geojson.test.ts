import { describe, expect, it } from '@jest/globals';

import { clusterIdOf, placeIdOf, toFeatureCollection } from '@/lib/geojson';
import { FaiPoint } from '@/lib/types';

const points: FaiPoint[] = [
  { id: 1, title: 'Villa', lat: 45.5, lng: 9.2, url: 'https://example.org/1' },
  { id: 2, title: 'Castello', lat: Number.NaN, lng: 9.2, url: 'https://example.org/2' },
  { id: 3, title: 'Abbazia', lat: 44.1, lng: 200, url: 'https://example.org/3' },
];

describe('toFeatureCollection', () => {
  it('produces one feature per valid point with a top-level id', () => {
    const fc = toFeatureCollection(points);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0]).toEqual({
      type: 'Feature',
      id: 1,
      geometry: { type: 'Point', coordinates: [9.2, 45.5] },
      properties: { id: 1, title: 'Villa', status: 'none' },
    });
  });

  it('carries each place status for the marker image', () => {
    const fc = toFeatureCollection(points, id => (id === 1 ? 'visited' : 'none'));
    expect(fc.features[0].properties.status).toBe('visited');
  });

  it('returns an empty collection for no points', () => {
    expect(toFeatureCollection([]).features).toEqual([]);
  });
});

describe('placeIdOf / clusterIdOf', () => {
  const place: GeoJSON.Feature = {
    type: 'Feature',
    id: 7,
    geometry: { type: 'Point', coordinates: [0, 0] },
    properties: { id: 7, title: 'x' },
  };
  const cluster: GeoJSON.Feature = {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [0, 0] },
    properties: { cluster: true, cluster_id: 12, point_count: 3 },
  };

  it('distinguishes places from clusters', () => {
    expect(placeIdOf(place)).toBe(7);
    expect(clusterIdOf(place)).toBeNull();
    expect(placeIdOf(cluster)).toBeNull();
    expect(clusterIdOf(cluster)).toBe(12);
    expect(placeIdOf(undefined)).toBeNull();
  });
});
