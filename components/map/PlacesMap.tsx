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

import { colors } from '@/constants/theme';
import { MAP_STYLE_URL } from '@/lib/constants';
import { clusterIdOf, placeIdOf, toFeatureCollection } from '@/lib/geojson';
import { ITALY_MAX_BOUNDS, MAP_MIN_ZOOM } from '@/lib/italy';
import { FaiPoint, PlaceStatus } from '@/lib/types';

export interface PlacesMapProps {
  points: FaiPoint[];
  statusOf: (id: number) => PlaceStatus;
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
const STATUS_EXPR: ExpressionSpecification = ['get', 'status'];

/** Un'immagine già composta per stato (scripts/make_map_pin.py): due marker vicini si sovrappongono puliti. */
const PIN_IMAGES = {
  'pin-none': require('@/assets/images/map/pin-none.png'),
  'pin-visited': require('@/assets/images/map/pin-visited.png'),
  'pin-favorite': require('@/assets/images/map/pin-favorite.png'),
  'pin-notInterested': require('@/assets/images/map/pin-notInterested.png'),
};

/**
 * Mappa nativa dei luoghi FAI: cluster arancio e, per i singoli luoghi, il
 * marchio FAI nel colore dello stato. Lo stato sta nelle proprietà della
 * source: un check-in aggiorna i dati, ma non tocca la camera.
 */
export function PlacesMap({ points, statusOf, initialCenter, initialZoom = 12, onPlacePress, onMapPress, bottomInset = 0, ref }: PlacesMapProps) {
  const cameraRef = useRef<CameraRef>(null);
  const sourceRef = useRef<GeoJSONSourceRef>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // statusOf cambia a ogni modifica dello stato utente: le proprietà si ricalcolano
  const data = useMemo(() => toFeatureCollection(points, statusOf), [points, statusOf]);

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
      <Camera ref={cameraRef} initialViewState={{ center: [initialCenter.lng, initialCenter.lat], zoom: initialZoom }}
        // Solo Italia: il centro resta nel riquadro attorno al paese, isole comprese
        maxBounds={ITALY_MAX_BOUNDS}
        minZoom={MAP_MIN_ZOOM}
        maxZoom={18}
      />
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
        <Layer
          id="points"
          type="symbol"
          filter={['!', ['has', 'point_count']]}
          layout={{
            'icon-image': ['concat', 'pin-', STATUS_EXPR],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
            // I luoghi già visitati o scartati restano sotto quelli da scoprire
            'symbol-sort-key': ['match', STATUS_EXPR, 'notInterested', 0, 'visited', 1, 2],
          }}
          paint={{ 'icon-opacity': ['match', STATUS_EXPR, 'notInterested', 0.6, 1] }}
        />
      </GeoJSONSource>
    </MapLibreMap>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
});
