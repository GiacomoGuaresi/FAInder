import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { ErrorBoundary } from '@/components/error-boundary';
import { Button, Chip, IconButton, SearchPill } from '@/components/ui';
import { colors, radius, spacing, statusColors, typography } from '@/constants/theme';
import { useCategoryContext } from '@/contexts/CategoryContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { DEFAULT_CENTER } from '@/lib/constants';
import { filterBySelectedCategories } from '@/lib/filters';
import { decodeHtmlEntities, truncateText } from '@/lib/text';
import { FaiPoint, PlaceStatus } from '@/lib/types';

interface SearchResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface MarkerStyle {
  color: string;
  opacity: number;
  size: number;
}

const MARKER_STYLES: Record<PlaceStatus, MarkerStyle> = {
  none: { color: statusColors.none, opacity: 1, size: 24 },
  visited: { color: statusColors.visited, opacity: 1, size: 16 },
  favorite: { color: statusColors.favorite, opacity: 1, size: 28 },
  notInterested: { color: statusColors.notInterested, opacity: 0.5, size: 16 },
};

/**
 * HTML della mappa. Non contiene lo stato dei luoghi: quello arriva via
 * postMessage, così un check-in non ricrea la WebView (e non perde la posizione).
 */
const generateMapHTML = (points: FaiPoint[], center: { lat: number; lng: number }) => `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; }
    .leaflet-control-zoom { display: none !important; }
    .leaflet-control-attribution { font-size: 10px; background: rgba(255,255,255,0.7); }
    .fai-marker div { border-radius: 50% 50% 50% 0; transform: rotate(-45deg); border: 2px solid white; box-shadow: 0 3px 6px rgba(0,0,0,0.4); }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var styles = ${JSON.stringify(MARKER_STYLES)};
    var map = L.map('map', { center: [${center.lat}, ${center.lng}], zoom: 13, zoomControl: false });
    var userLocation = [${center.lat}, ${center.lng}];
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
    L.marker(userLocation, { icon: L.divIcon({
      html: '<div style="background:#007AFF;width:8px;height:8px;border-radius:50%;border:2px solid white;box-shadow:0 2px 4px rgba(0,0,0,0.3);"></div>',
      iconSize: [8, 8], iconAnchor: [4, 4], className: 'user-location-marker'
    }) }).addTo(map);

    var markersData = ${JSON.stringify(points.map(p => ({ id: p.id, lat: p.lat, lng: p.lng })))};
    var markers = {};
    var states = {};

    function iconFor(id) {
      var s = styles[states[id] || 'none'];
      return L.divIcon({
        html: '<div style="background-color:' + s.color + ';opacity:' + s.opacity + ';width:' + s.size + 'px;height:' + s.size + 'px;"></div>',
        iconSize: [s.size, s.size], iconAnchor: [s.size / 2, s.size], className: 'fai-marker'
      });
    }

    var currentIndex = 0;
    function addBatch() {
      var end = Math.min(currentIndex + 100, markersData.length);
      for (var i = currentIndex; i < end; i++) {
        (function (p) {
          var m = L.marker([p.lat, p.lng], { icon: iconFor(p.id) }).addTo(map);
          m.on('click', function () {
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'markerPress', id: p.id }));
          });
          markers[p.id] = m;
        })(markersData[i]);
      }
      currentIndex = end;
      if (currentIndex < markersData.length) setTimeout(addBatch, 10);
    }

    function handle(data) {
      if (data.type === 'setCenter') {
        map.setView([data.lat, data.lng], data.zoom || 15);
      } else if (data.type === 'goToUser') {
        map.setView(userLocation, 15);
      } else if (data.type === 'setStates') {
        states = data.states;
        Object.keys(markers).forEach(function (id) { markers[id].setIcon(iconFor(Number(id))); });
      } else if (data.type === 'updateMarker') {
        states[data.id] = data.status;
        if (markers[data.id]) markers[data.id].setIcon(iconFor(data.id));
      }
    }
    function onMessage(event) { try { handle(JSON.parse(event.data)); } catch (e) { console.error(e); } }
    document.addEventListener('message', onMessage);
    window.addEventListener('message', onMessage);

    addBatch();
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
  </script>
</body>
</html>`;

const STATUS_BADGES: Record<Exclude<PlaceStatus, 'none'>, { icon: 'checkmark' | 'star' | 'eye-off'; label: string; color: string }> = {
  visited: { icon: 'checkmark', label: 'Visitato', color: statusColors.visited },
  favorite: { icon: 'star', label: 'Preferito', color: statusColors.favorite },
  notInterested: { icon: 'eye-off', label: 'Non mi interessa', color: statusColors.notInterested },
};

export default function MapScreen() {
  const { places, user, statusOf, toggleVisited, toggleFavorite, toggleNotInterested, availableCategories } = usePlaces();
  const { selectedCategories, toggleCategory, clearCategories } = useCategoryContext();
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const mapRef = useRef<WebView<object>>(null);
  const mapReady = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({});
          if (!cancelled) setCenter({ lat: loc.coords.latitude, lng: loc.coords.longitude });
          return;
        }
      } catch (error) {
        console.error('Error getting location:', error);
      }
      if (!cancelled) setCenter(DEFAULT_CENTER);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredPoints = useMemo(() => filterBySelectedCategories(places, selectedCategories), [places, selectedCategories]);

  // L'HTML cambia solo con i punti filtrati e il centro iniziale: mai con lo stato dei luoghi
  const html = useMemo(() => (center ? generateMapHTML(filteredPoints, center) : ''), [filteredPoints, center]);

  const statesPayload = useMemo(() => {
    const states: Record<number, PlaceStatus> = {};
    user.visited.forEach((_, id) => (states[id] = 'visited'));
    user.favorites.forEach(id => {
      if (!states[id]) states[id] = 'favorite';
    });
    user.notInterested.forEach(id => {
      if (!states[id]) states[id] = 'notInterested';
    });
    return states;
  }, [user]);

  const post = useCallback((message: object) => {
    mapRef.current?.postMessage(JSON.stringify(message));
  }, []);

  const sendStates = useCallback(() => {
    post({ type: 'setStates', states: statesPayload });
  }, [post, statesPayload]);

  const handleWebViewMessage = (event: { nativeEvent: { data: string } }) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'ready') {
        mapReady.current = true;
        sendStates();
      } else if (data.type === 'markerPress') {
        setSelectedId(data.id);
      }
    } catch (error) {
      console.error('Error parsing WebView message:', error);
    }
  };

  // Dopo ogni cambio di stato aggiorna i marker senza ricaricare la mappa
  useEffect(() => {
    if (mapReady.current) sendStates();
  }, [sendStates]);

  const selectedPoint = selectedId === null ? null : (places.find(p => p.id === selectedId) ?? null);
  const selectedStatus = selectedPoint ? statusOf(selectedPoint.id) : 'none';

  const searchLocation = async (query: string) => {
    if (!query.trim()) return;
    setSearchLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=it`,
        { headers: { 'User-Agent': 'FAInder (+https://github.com/GiacomoGuaresi/FAInder)' } }
      );
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const text = await response.text();
      const data: SearchResult[] = text.trim() ? JSON.parse(text) : [];
      if (data.length > 0) {
        post({ type: 'setCenter', lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon), zoom: 15 });
        setSearchQuery(data[0].display_name);
      }
    } catch (error) {
      console.error('Error searching location:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  if (!center) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.orange} />
        <Text style={styles.loadingText}>Ottenendo la posizione...</Text>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View style={styles.container}>
        <View style={styles.searchContainer}>
          <SearchPill
            placeholder="Cerca un indirizzo"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            onSearchPress={() => searchLocation(searchQuery)}
            onSubmitEditing={() => searchLocation(searchQuery)}
            loading={searchLoading}
          />
        </View>

        <View style={styles.mapContainer}>
          <WebView<object>
            ref={mapRef}
            style={styles.map}
            source={{ html }}
            onMessage={handleWebViewMessage}
            onLoadStart={() => {
              mapReady.current = false;
            }}
            javaScriptEnabled
            domStorageEnabled
            applicationNameForUserAgent="FAInder/1.0 (+https://github.com/GiacomoGuaresi/FAInder)"
            startInLoadingState
            renderLoading={() => (
              <View style={styles.center}>
                <ActivityIndicator size="large" color={colors.orange} />
                <Text style={styles.loadingText}>Caricamento mappa...</Text>
              </View>
            )}
          />

          <View style={styles.controls}>
            <View>
              <IconButton
                icon="options-outline"
                accessibilityLabel="Filtra per categoria"
                floating
                color={selectedCategories.size > 0 ? colors.orange : colors.ink}
                onPress={() => setIsFilterModalOpen(true)}
              />
              {selectedCategories.size > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{selectedCategories.size}</Text>
                </View>
              )}
            </View>
            <IconButton icon="locate" accessibilityLabel="Vai alla mia posizione" floating onPress={() => post({ type: 'goToUser' })} />
          </View>
        </View>

        <Modal visible={selectedPoint !== null} transparent animationType="fade" onRequestClose={() => setSelectedId(null)}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSelectedId(null)}>
            <TouchableOpacity style={styles.modalContent} activeOpacity={1} onPress={e => e.stopPropagation()}>
              <View style={styles.modalTopRow}>
                <View style={styles.modalTopActions}>
                  <IconButton
                    icon={selectedPoint && user.favorites.has(selectedPoint.id) ? 'star' : 'star-outline'}
                    accessibilityLabel="Preferito"
                    color={statusColors.favorite}
                    onPress={() => selectedPoint && toggleFavorite(selectedPoint.id)}
                  />
                  <IconButton
                    icon={selectedPoint && user.notInterested.has(selectedPoint.id) ? 'eye-off' : 'eye-off-outline'}
                    accessibilityLabel="Non mi interessa"
                    onPress={() => selectedPoint && toggleNotInterested(selectedPoint.id)}
                  />
                </View>
                <IconButton icon="close" accessibilityLabel="Chiudi" onPress={() => setSelectedId(null)} />
              </View>

              {selectedPoint?.categories && selectedPoint.categories.length > 0 && (
                <Text style={styles.modalCategory}>{selectedPoint.categories.map(c => c.name).join(' · ')}</Text>
              )}
              <Text style={styles.modalTitle}>{selectedPoint ? decodeHtmlEntities(selectedPoint.title) : ''}</Text>
              {selectedPoint?.description ? (
                <Text style={styles.modalDescription}>{truncateText(decodeHtmlEntities(selectedPoint.description))}</Text>
              ) : (
                <Text style={styles.modalDescriptionPlaceholder}>Nessuna descrizione disponibile</Text>
              )}

              {selectedStatus !== 'none' && (
                <View style={styles.badge}>
                  <Ionicons name={STATUS_BADGES[selectedStatus].icon} size={12} color={STATUS_BADGES[selectedStatus].color} />
                  <Text style={[styles.badgeText, { color: STATUS_BADGES[selectedStatus].color }]}>{STATUS_BADGES[selectedStatus].label}</Text>
                </View>
              )}

              <View style={styles.modalActions}>
                <Button
                  label={selectedStatus === 'visited' ? 'Visitato' : 'Segna come visitato'}
                  icon={selectedStatus === 'visited' ? 'checkmark-circle' : 'checkmark-circle-outline'}
                  variant={selectedStatus === 'visited' ? 'outline' : 'primary'}
                  block
                  onPress={() => selectedPoint && toggleVisited(selectedPoint.id)}
                />
                <View style={styles.modalLinks}>
                  <Button label="Pagina FAI" variant="link" onPress={() => selectedPoint && WebBrowser.openBrowserAsync(selectedPoint.url)} />
                  <Button
                    label="Indicazioni"
                    variant="link"
                    onPress={() =>
                      selectedPoint &&
                      WebBrowser.openBrowserAsync(`https://www.google.com/maps/search/?api=1&query=${selectedPoint.lat},${selectedPoint.lng}`)
                    }
                  />
                </View>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        <Modal visible={isFilterModalOpen} transparent animationType="fade" onRequestClose={() => setIsFilterModalOpen(false)}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setIsFilterModalOpen(false)}>
            <TouchableOpacity style={styles.modalContent} activeOpacity={1} onPress={e => e.stopPropagation()}>
              <View style={styles.modalTopRow}>
                <Text style={styles.modalTitleLeft}>Filtra per categoria</Text>
                <IconButton icon="close" accessibilityLabel="Chiudi" onPress={() => setIsFilterModalOpen(false)} />
              </View>
              <ScrollView style={styles.filterList} contentContainerStyle={styles.chips} showsVerticalScrollIndicator={false}>
                {availableCategories.map(category => (
                  <Chip
                    key={String(category.id)}
                    label={category.name}
                    selected={selectedCategories.has(category.id)}
                    onPress={() => toggleCategory(category.id)}
                  />
                ))}
              </ScrollView>
              <View style={styles.filterFooter}>
                <Button label="Azzera" variant="link" disabled={selectedCategories.size === 0} onPress={clearCategories} />
                <Button label="Applica" onPress={() => setIsFilterModalOpen(false)} />
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  mapContainer: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.l, backgroundColor: colors.page },
  loadingText: { ...typography.bodyMedium, marginTop: spacing.m, color: colors.ink, textAlign: 'center' },
  searchContainer: { position: 'absolute', top: spacing.m, left: spacing.m, right: spacing.m, zIndex: 1 },
  controls: { position: 'absolute', bottom: spacing.l, right: spacing.m, gap: spacing.s + 4, alignItems: 'center' },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { ...typography.labelSmall, fontSize: 10, lineHeight: 12, color: colors.white },
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: spacing.l },
  modalContent: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    padding: spacing.l,
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
    gap: spacing.s,
  },
  modalTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginLeft: -spacing.s, marginRight: -spacing.s },
  modalTopActions: { flexDirection: 'row' },
  modalCategory: { ...typography.labelSmall, color: colors.orange },
  modalTitle: { ...typography.h2, color: colors.ink },
  modalTitleLeft: { ...typography.h3, color: colors.ink, paddingLeft: spacing.s },
  modalDescription: { ...typography.body, color: colors.ink2 },
  modalDescriptionPlaceholder: { ...typography.caption, color: colors.muted, fontStyle: 'italic' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  badgeText: { ...typography.labelSmall },
  modalActions: { gap: spacing.s, marginTop: spacing.s },
  modalLinks: { flexDirection: 'row', justifyContent: 'space-between' },
  filterList: { maxHeight: 360 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, paddingVertical: spacing.s },
  filterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.s,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
