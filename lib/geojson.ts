import { FaiPoint } from './types';

/** Proprietà di ogni feature dei luoghi; lo stato (visitato, preferito…) vive nel feature-state, non qui. */
export interface PlaceFeatureProperties {
  id: number;
  title: string;
}

export type PlaceFeature = GeoJSON.Feature<GeoJSON.Point, PlaceFeatureProperties>;
export type PlaceFeatureCollection = GeoJSON.FeatureCollection<GeoJSON.Point, PlaceFeatureProperties>;

const isFiniteCoordinate = (lat: number, lng: number): boolean =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * Converte i luoghi in una FeatureCollection per MapLibre.
 * L'`id` top-level è obbligatorio per `setFeatureState`; le coordinate non
 * valide vengono scartate perché un GeoJSON malformato fa crashare iOS.
 */
export const toFeatureCollection = (points: FaiPoint[]): PlaceFeatureCollection => ({
  type: 'FeatureCollection',
  features: points.filter(point => isFiniteCoordinate(point.lat, point.lng)).map(point => ({
    type: 'Feature',
    id: point.id,
    geometry: { type: 'Point', coordinates: [point.lng, point.lat] },
    properties: { id: point.id, title: point.title },
  })),
});

/** Id del luogo da una feature toccata sulla mappa; `null` per cluster o feature estranee. */
export const placeIdOf = (feature: GeoJSON.Feature | undefined): number | null => {
  if (!feature || feature.properties?.cluster) return null;
  const id = feature.properties?.id ?? feature.id;
  return typeof id === 'number' ? id : null;
};

/** Id del cluster toccato, oppure `null` se la feature è un singolo luogo. */
export const clusterIdOf = (feature: GeoJSON.Feature | undefined): number | null => {
  const id = feature?.properties?.cluster_id;
  return feature?.properties?.cluster && typeof id === 'number' ? id : null;
};
