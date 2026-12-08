import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import Constants from 'expo-constants';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { ErrorBoundary } from '@/components/error-boundary';
import { CategoryFilterSheet, MapControls, PlacesMap, type PlacesMapHandle, SearchResults } from '@/components/map';
import { SideMenu } from '@/components/SideMenu';
import { SearchPill } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';
import { useCategoryContext } from '@/contexts/CategoryContext';
import { usePlaceSheet } from '@/contexts/PlaceSheetContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { DEFAULT_CENTER } from '@/lib/constants';
import { filterBySelectedCategories } from '@/lib/filters';
import { searchAddress } from '@/lib/nominatim';
import { searchPlaces } from '@/lib/search';
import { decodeHtmlEntities } from '@/lib/text';
import { FaiPoint } from '@/lib/types';

interface LatLng {
  lat: number;
  lng: number;
}

const PLACE_ZOOM = 15;

const getUserLocation = async (): Promise<LatLng | null> => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  const loc = await Location.getCurrentPositionAsync({});
  return { lat: loc.coords.latitude, lng: loc.coords.longitude };
};

export default function MapScreen() {
  const { places, user, statusOf, placeById, availableCategories } = usePlaces();
  const { selectedCategories, toggleCategory, clearCategories } = useCategoryContext();
  const { openPlace, closePlace } = usePlaceSheet();
  const router = useRouter();
  const { focusId } = useLocalSearchParams<{ focusId?: string }>();

  const [initialCenter, setInitialCenter] = useState<LatLng | null>(null);
  const userLocation = useRef<LatLng | null>(null);
  const mapRef = useRef<PlacesMapHandle>(null);

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [addressLoading, setAddressLoading] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const here = await getUserLocation();
        if (here) {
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

  // "Mostra sulla mappa" da una lista: centra il luogo, apri la scheda e consuma il parametro
  useEffect(() => {
    if (!focusId || !initialCenter) return;
    const place = placeById(Number(focusId));
    router.setParams({ focusId: undefined });
    if (!place) return;
    mapRef.current?.flyTo(place, PLACE_ZOOM);
    openPlace(place.id);
  }, [focusId, initialCenter, placeById, openPlace, router]);

  const filteredPoints = useMemo(() => filterBySelectedCategories(places, selectedCategories), [places, selectedCategories]);

  const deferredQuery = useDeferredValue(query);
  const results = useMemo(() => searchPlaces(places, deferredQuery), [places, deferredQuery]);
  const showResults = searchFocused && query.trim().length > 0;

  const dismissSearch = useCallback(() => {
    Keyboard.dismiss();
    setSearchFocused(false);
  }, []);

  const onMapPress = useCallback(() => {
    dismissSearch();
    closePlace();
  }, [dismissSearch, closePlace]);

  const goToPlace = (place: FaiPoint) => {
    setQuery(decodeHtmlEntities(place.title));
    dismissSearch();
    mapRef.current?.flyTo(place, PLACE_ZOOM);
    openPlace(place.id);
  };

  const goToAddress = async () => {
    if (!query.trim()) return;
    setAddressLoading(true);
    try {
      const result = await searchAddress(query, fetch, Constants.expoConfig?.version ?? '2.0');
      if (result) {
        setQuery(result.displayName);
        mapRef.current?.flyTo(result, PLACE_ZOOM);
      }
    } catch (error) {
      console.error('Error searching address:', error);
    } finally {
      setAddressLoading(false);
      dismissSearch();
    }
  };

  const onSubmit = () => {
    if (results.length > 0) goToPlace(results[0]);
    else goToAddress();
  };

  const goToUser = async () => {
    try {
      if (!userLocation.current) userLocation.current = await getUserLocation();
      if (userLocation.current) mapRef.current?.flyTo(userLocation.current, PLACE_ZOOM);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader onMenuPress={openMenu} />
      {initialCenter ? (
        <ErrorBoundary>
          <View style={styles.container}>
            <PlacesMap
              ref={mapRef}
              points={filteredPoints}
              statusOf={statusOf}
              statusVersion={user}
              initialCenter={initialCenter}
              bottomInset={insets.bottom}
              onPlacePress={openPlace}
              onMapPress={onMapPress}
            />

            <View style={styles.searchContainer} pointerEvents="box-none">
              <SearchPill
                placeholder="Cerca un luogo FAI o un indirizzo"
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onClear={() => {
                  setQuery('');
                  dismissSearch();
                }}
                onSearchPress={onSubmit}
                onSubmitEditing={onSubmit}
                loading={addressLoading}
                accessibilityLabel="Cerca un luogo FAI o un indirizzo"
              />
              {showResults ? (
                <SearchResults query={query.trim()} places={results} addressLoading={addressLoading} onPlacePress={goToPlace} onAddressPress={goToAddress} />
              ) : null}
            </View>

            <MapControls bottomInset={insets.bottom} activeFilters={selectedCategories.size} onFilterPress={() => setIsFilterOpen(true)} onLocatePress={goToUser} />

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
      ) : (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.orange} />
          <Text style={styles.loadingText}>Ottenendo la posizione...</Text>
        </View>
      )}
      <SideMenu open={menuOpen} onClose={closeMenu} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.page },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.l, backgroundColor: colors.page },
  loadingText: { ...typography.bodyMedium, marginTop: spacing.m, color: colors.ink, textAlign: 'center' },
  searchContainer: { position: 'absolute', top: spacing.m, left: spacing.m, right: spacing.m },
});
