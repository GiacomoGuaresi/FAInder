import * as Location from 'expo-location';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ErrorBoundary } from '@/components/error-boundary';
import { CategoryFilterSheet, MapControls, PlacesMap, type PlacesMapHandle } from '@/components/map';
import { Button, IconButton, SearchPill } from '@/components/ui';
import { colors, radius, spacing, statusColors, typography } from '@/constants/theme';
import { useCategoryContext } from '@/contexts/CategoryContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { DEFAULT_CENTER } from '@/lib/constants';
import { filterBySelectedCategories } from '@/lib/filters';
import { decodeHtmlEntities, truncateText } from '@/lib/text';
import { PlaceStatus } from '@/lib/types';

interface SearchResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface LatLng {
  lat: number;
  lng: number;
}

const STATUS_BADGES: Record<Exclude<PlaceStatus, 'none'>, { label: string; color: string }> = {
  visited: { label: 'Visitato', color: statusColors.visited },
  favorite: { label: 'Preferito', color: statusColors.favorite },
  notInterested: { label: 'Non mi interessa', color: statusColors.notInterested },
};

export default function MapScreen() {
  const { places, user, statusOf, toggleVisited, toggleFavorite, toggleNotInterested, availableCategories } = usePlaces();
  const { selectedCategories, toggleCategory, clearCategories } = useCategoryContext();
  const [initialCenter, setInitialCenter] = useState<LatLng | null>(null);
  const userLocation = useRef<LatLng | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const mapRef = useRef<PlacesMapHandle>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({});
          const here = { lat: loc.coords.latitude, lng: loc.coords.longitude };
          userLocation.current = here;
          if (!cancelled) setInitialCenter(here);
          return;
        }
      } catch (error) {
        console.error('Error getting location:', error);
      }
      if (!cancelled) setInitialCenter(DEFAULT_CENTER);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredPoints = useMemo(() => filterBySelectedCategories(places, selectedCategories), [places, selectedCategories]);

  const openPlace = useCallback((id: number) => setSelectedId(id), []);
  const closePlace = useCallback(() => setSelectedId(null), []);

  const goToUser = async () => {
    if (userLocation.current) {
      mapRef.current?.flyTo(userLocation.current, 15);
      return;
    }
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const loc = await Location.getCurrentPositionAsync({});
      userLocation.current = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      mapRef.current?.flyTo(userLocation.current, 15);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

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
        mapRef.current?.flyTo({ lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) }, 15);
        setSearchQuery(data[0].display_name);
      }
    } catch (error) {
      console.error('Error searching location:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  if (!initialCenter) {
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
        <PlacesMap
          ref={mapRef}
          points={filteredPoints}
          statusOf={statusOf}
          statusVersion={user}
          initialCenter={initialCenter}
          onPlacePress={openPlace}
          onMapPress={closePlace}
        />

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

        <MapControls activeFilters={selectedCategories.size} onFilterPress={() => setIsFilterOpen(true)} onLocatePress={goToUser} />

        <Modal visible={selectedPoint !== null} transparent animationType="fade" onRequestClose={closePlace}>
          <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={closePlace}>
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
                <IconButton icon="close" accessibilityLabel="Chiudi" onPress={closePlace} />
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
                <Text style={[styles.badgeText, { color: STATUS_BADGES[selectedStatus].color }]}>{STATUS_BADGES[selectedStatus].label}</Text>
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

        <CategoryFilterSheet
          visible={isFilterOpen}
          categories={availableCategories}
          selected={selectedCategories}
          onToggle={toggleCategory}
          onClear={clearCategories}
          onClose={() => setIsFilterOpen(false)}
        />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.l, backgroundColor: colors.page },
  loadingText: { ...typography.bodyMedium, marginTop: spacing.m, color: colors.ink, textAlign: 'center' },
  searchContainer: { position: 'absolute', top: spacing.m, left: spacing.m, right: spacing.m },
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
  modalDescription: { ...typography.body, color: colors.ink2 },
  modalDescriptionPlaceholder: { ...typography.caption, color: colors.muted, fontStyle: 'italic' },
  badgeText: { ...typography.labelSmall },
  modalActions: { gap: spacing.s, marginTop: spacing.s },
  modalLinks: { flexDirection: 'row', justifyContent: 'space-between' },
});
