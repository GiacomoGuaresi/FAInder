import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  type GeoJSONSourceRef,
  Images,
  Layer,
  Map as MapLibreMap,
  type PressEventWithFeatures,
  UserLocation,
} from '@maplibre/maplibre-react-native';
import { type Ref, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { ExpressionSpecification } from '@maplibre/maplibre-gl-style-spec';
import { type NativeSyntheticEvent, StyleSheet } from 'react-native';

import { colors, statusColors } from '@/constants/theme';
import { MAP_STYLE_URL } from '@/lib/constants';
import { clusterIdOf, placeIdOf, toFeatureCollection } from '@/lib/geojson';
import { FaiPoint, PlaceStatus } from '@/lib/types';

export interface PlacesMapProps {
  points: FaiPoint[];
  statusOf: (id: number) => PlaceStatus;
  /** Chiave che cambia a ogni modifica dello stato utente: aggiorna i feature-state senza riserializzare i punti. */
  statusVersion: unknown;
  initialCenter: { lat: number; lng: number };
  initialZoom?: number;
  onPlacePress: (id: number) => void;
  onMapPress?: () => void;
  /** Spazio occupato dalla barra di navigazione di sistema. */
  bottomInset?: number;
  ref?: Ref<PlacesMapHandle>;
}

export interface PlacesMapHandle {
  flyTo: (center: { lat: number; lng: number }, zoom?: number) => void;
}

const SOURCE_ID = 'places';
const PIN_IMAGES = {
  'fai-pin': { source: require('@/assets/images/map/fai-pin.png'), sdf: true },
  'fai-pin-bg': require('@/assets/images/map/fai-pin-bg.png'),
};
const STATUS_EXPR: ExpressionSpecification = ['coalesce', ['feature-state', 'status'], 'none'];

/**
 * Mappa nativa dei luoghi FAI: cluster arancio, punti colorati per stato.
 * Lo stato di un luogo cambia via `setFeatureState`, quindi un check-in non
 * tocca né la camera né i dati della source.
 */
export function PlacesMap({ points, statusOf, statusVersion, initialCenter, initialZoom = 12, onPlacePress, onMapPress, bottomInset = 0, ref }: PlacesMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const sourceRef = useRef<GeoJSONSourceRef>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  // Stato già applicato via feature-state a ogni luogo (assente = 'none'); il feature-state
  // sopravvive ai cambi di `data`, quindi la mappa resta valida anche cambiando filtro.
  const appliedStatus = useRef(new Map<number, PlaceStatus>());

  // I dati dipendono solo dai punti filtrati: lo stato dei luoghi vive nel feature-state
  const data = useMemo(() => toFeatureCollection(points), [points]);

  // A ogni cambio di stato utente (o di dati) aggiorna solo le feature il cui stato è cambiato
  useEffect(() => {
    const source = sourceRef.current;
    if (!mapLoaded || !source) return;
    const applied = appliedStatus.current;
    data.features.forEach(feature => {
      const id = feature.properties.id;
      const next = statusOf(id);
      if ((applied.get(id) ?? 'none') === next) return;
      source
        .setFeatureState({ id }, { status: next })
        .then(() => applied.set(id, next))
        .catch(error => console.error('Error updating place state:', error));
    });
  }, [mapLoaded, statusOf, statusVersion, data]);

  const handleSourcePress = useCallback(
    async (event: NativeSyntheticEvent<PressEventWithFeatures>) => {
      const { features, lngLat } = event.nativeEvent;
      const feature = features[0];
      const clusterId = clusterIdOf(feature);
      if (clusterId !== null) {
        event.stopPropagation();
        try {
          const zoom = await sourceRef.current?.getClusterExpansionZoom(clusterId);
          const geometry = feature?.geometry;
          const center = geometry?.type === 'Point' ? (geometry.coordinates as [number, number]) : lngLat;
          cameraRef.current?.easeTo({ center, zoom: (zoom ?? 10) + 0.5, duration: 400 });
        } catch (error) {
          console.error('Error expanding cluster:', error);
        }
        return;
      }
      const placeId = placeIdOf(feature);
      if (placeId !== null) {
        event.stopPropagation();
        onPlacePress(placeId);
      }
    },
    [onPlacePress]
  );

  // Un volo chiesto prima che la mappa sia pronta verrebbe ignorato: lo teniamo da parte
  const pendingFly = useRef<{ center: [number, number]; zoom: number } | null>(null);

  useImperativeHandle(ref, () => ({
    flyTo: (center, zoom = 15) => {
      const target = { center: [center.lng, center.lat] as [number, number], zoom };
      if (!mapLoaded || !cameraRef.current) {
        pendingFly.current = target;
        return;
      }
      cameraRef.current.flyTo({ ...target, duration: 800 });
    },
  }));

  useEffect(() => {
    if (!mapLoaded || !pendingFly.current) return;
    cameraRef.current?.flyTo({ ...pendingFly.current, duration: 800 });
    pendingFly.current = null;
  }, [mapLoaded]);

  return (
    <MapLibreMap
      style={styles.map}
      mapStyle={MAP_STYLE_URL}
      attribution
      attributionPosition={{ bottom: 8 + bottomInset, left: 8 }}
      logo={false}
      compass={false}
      touchPitch={false}
      onPress={onMapPress}
      onDidFinishLoadingMap={() => setMapLoaded(true)}
    >
      <Camera ref={cameraRef} initialViewState={{ center: [initialCenter.lng, initialCenter.lat], zoom: initialZoom }} maxZoom={18} />
      <UserLocation />
      <Images images={PIN_IMAGES} />
      <GeoJSONSource
        ref={sourceRef}
        id={SOURCE_ID}
        data={data}
        cluster
        clusterRadius={50}
        clusterMaxZoom={14}
        hitbox={{ top: 22, right: 22, bottom: 22, left: 22 }}
        onPress={handleSourcePress}
      >
        <Layer
          id="clusters"
          type="circle"
          filter={['has', 'point_count']}
          paint={{
            'circle-color': colors.orange,
            'circle-radius': ['step', ['get', 'point_count'], 16, 25, 20, 100, 24, 500, 28],
            'circle-stroke-width': 2,
            'circle-stroke-color': colors.white,
          }}
        />
        <Layer
          id="cluster-count"
          type="symbol"
          filter={['has', 'point_count']}
          layout={{
            'text-field': ['get', 'point_count_abbreviated'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 12,
            'text-allow-overlap': true,
          }}
          paint={{ 'text-color': colors.white }}
        />
        {/* Marchio FAI: sagoma bianca sotto, marchio SDF colorato per stato sopra */}
        <Layer
          id="points-bg"
          type="symbol"
          filter={['!', ['has', 'point_count']]}
          layout={{ 'icon-image': 'fai-pin-bg', 'icon-allow-overlap': true, 'icon-ignore-placement': true }}
          paint={{ 'icon-opacity': ['match', STATUS_EXPR, 'notInterested', 0.6, 1] }}
        />
        <Layer
          id="points"
          type="symbol"
          filter={['!', ['has', 'point_count']]}
          layout={{ 'icon-image': 'fai-pin', 'icon-allow-overlap': true, 'icon-ignore-placement': true }}
          paint={{
            'icon-color': ['match', STATUS_EXPR, 'visited', statusColors.visited, 'notInterested', statusColors.notInterested, statusColors.none],
            'icon-opacity': ['match', STATUS_EXPR, 'notInterested', 0.6, 1],
          }}
        />
        <Layer
          id="favorite-star"
          type="symbol"
          filter={['!', ['has', 'point_count']]}
          layout={{
            'text-field': '★',
            'text-font': ['Noto Sans Bold'],
            'text-size': 13,
            'text-offset': [0.85, -0.85],
            'text-allow-overlap': true,
            'text-ignore-placement': true,
          }}
          paint={{
            'text-color': colors.orange,
            'text-halo-color': colors.white,
            'text-halo-width': 2,
            'text-opacity': ['match', STATUS_EXPR, 'favorite', 1, 0],
          }}
        />
      </GeoJSONSource>
    </MapLibreMap>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
