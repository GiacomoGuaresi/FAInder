import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { cleanupLegacyCard } from '@/lib/cardStorage';
import { FAVORITES_STORAGE_KEY, NOT_INTERESTED_STORAGE_KEY, VISITED_STORAGE_KEY } from '@/lib/constants';
import { fetchRemotePlaces, sanitizePoints } from '@/lib/data';
import { extractCategories } from '@/lib/filters';
import {
  emptyUserState,
  listCounts,
  ListKind,
  placesForList,
  statusOf,
  userPlacesReducer,
  UserPlacesState,
} from '@/lib/places';
import { Category, FaiPoint, PlaceStatus, VisitedPlace } from '@/lib/types';
import { parseVisited, serializeVisited } from '@/lib/visited';

interface PlacesContextType {
  /** Tutti i luoghi: prima la copia inclusa nell'app, poi quella scaricata. */
  places: FaiPoint[];
  /** True finché lo stato utente non è stato letto da AsyncStorage. */
  hydrating: boolean;
  /** True mentre si scarica la copia aggiornata dei dati. */
  refreshing: boolean;
  availableCategories: Category[];
  user: UserPlacesState;
  visitedPlaces: VisitedPlace[];
  counts: Record<ListKind, number>;
  placeById: (id: number) => FaiPoint | undefined;
  statusOf: (id: number) => PlaceStatus;
  listFor: (kind: ListKind) => FaiPoint[];
  toggleVisited: (id: number) => void;
  setVisitDate: (id: number, date: Date) => void;
  /** Risparmio della visita in centesimi; `null` lo toglie. */
  setVisitSaving: (id: number, cents: number | null) => void;
  toggleFavorite: (id: number) => void;
  toggleNotInterested: (id: number) => void;
}

const PlacesContext = createContext<PlacesContextType | undefined>(undefined);

const bundledPlaces: FaiPoint[] = sanitizePoints(require('../data/beni-fai.json'));

const parseIdList = (stored: string | null): Set<number> => {
  if (!stored) return new Set();
  try {
    const parsed: unknown = JSON.parse(stored);
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : []);
  } catch {
    return new Set();
  }
};

const loadUserState = async (): Promise<UserPlacesState> => {
  const [visitedStored, favoritesStored, notInterestedStored] = await Promise.all([
    AsyncStorage.getItem(VISITED_STORAGE_KEY),
    AsyncStorage.getItem(FAVORITES_STORAGE_KEY),
    AsyncStorage.getItem(NOT_INTERESTED_STORAGE_KEY),
  ]);
  const visited = parseVisited(visitedStored);
  return {
    visited: new Map(visited.map(place => [place.id, place.visitDate])),
    savings: new Map(visited.flatMap(place => (place.savedCents ? [[place.id, place.savedCents] as const] : []))),
    favorites: parseIdList(favoritesStored),
    notInterested: parseIdList(notInterestedStored),
  };
};

const persistUserState = async (state: UserPlacesState): Promise<void> => {
  await Promise.all([
    AsyncStorage.setItem(VISITED_STORAGE_KEY, serializeVisited(state.visited.keys(), state.visited, state.savings)),
    AsyncStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(Array.from(state.favorites))),
    AsyncStorage.setItem(NOT_INTERESTED_STORAGE_KEY, JSON.stringify(Array.from(state.notInterested))),
  ]);
};

/**
 * Unico store dei luoghi e dello stato utente: carica i dati una volta sola,
 * legge AsyncStorage all'avvio e salva a ogni modifica.
 */
export function PlacesProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<FaiPoint[]>(bundledPlaces);
  const [refreshing, setRefreshing] = useState(true);
  const [hydrating, setHydrating] = useState(true);
  const [user, dispatch] = useReducer(userPlacesReducer, undefined, emptyUserState);
  const hydrated = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remote = await fetchRemotePlaces();
      if (!cancelled) {
        if (remote) setPlaces(remote);
        setRefreshing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const state = await loadUserState();
        if (!cancelled) {
          dispatch({ type: 'hydrate', state });
        }
      } catch (error) {
        console.error('Error loading user places:', error);
      } finally {
        if (!cancelled) {
          hydrated.current = true;
          setHydrating(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // La tessera ora sta in Google Wallet: via la copia salvata dalle versioni precedenti
  useEffect(() => {
    cleanupLegacyCard().catch(error => console.warn('Error cleaning up legacy card:', error));
  }, []);

  // Persistenza: solo dopo l'idratazione, altrimenti sovrascriveremmo i dati con lo stato vuoto
  useEffect(() => {
    if (!hydrated.current) return;
    persistUserState(user).catch(error => console.error('Error saving user places:', error));
  }, [user]);

  const availableCategories = useMemo(() => extractCategories(places), [places]);
  const byId = useMemo(() => new Map(places.map(point => [point.id, point])), [places]);
  const counts = useMemo(() => listCounts(places, user), [places, user]);
  const visitedPlaces = useMemo(
    () =>
      Array.from(user.visited.entries()).map(([id, visitDate]) => {
        const savedCents = user.savings.get(id);
        return savedCents ? { id, visitDate, savedCents } : { id, visitDate };
      }),
    [user.visited, user.savings]
  );

  const placeById = useCallback((id: number) => byId.get(id), [byId]);
  const status = useCallback((id: number) => statusOf(user, id), [user]);
  const listFor = useCallback((kind: ListKind) => placesForList(places, user, kind), [places, user]);

  const toggleVisited = useCallback((id: number) => dispatch({ type: 'toggleVisited', id, now: new Date() }), []);
  const setVisitDate = useCallback((id: number, date: Date) => dispatch({ type: 'setVisitDate', id, date }), []);
  const setVisitSaving = useCallback((id: number, cents: number | null) => dispatch({ type: 'setVisitSaving', id, cents }), []);
  const toggleFavorite = useCallback((id: number) => dispatch({ type: 'toggleFavorite', id }), []);
  const toggleNotInterested = useCallback((id: number) => dispatch({ type: 'toggleNotInterested', id }), []);

  const value = useMemo<PlacesContextType>(
    () => ({
      places,
      hydrating,
      refreshing,
      availableCategories,
      user,
      visitedPlaces,
      counts,
      placeById,
      statusOf: status,
      listFor,
      toggleVisited,
      setVisitDate,
      setVisitSaving,
      toggleFavorite,
      toggleNotInterested,
    }),
    [places, hydrating, refreshing, availableCategories, user, visitedPlaces, counts, placeById, status, listFor, toggleVisited, setVisitDate, setVisitSaving, toggleFavorite, toggleNotInterested]
  );

  return <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>;
}

export function usePlaces(): PlacesContextType {
  const context = useContext(PlacesContext);
  if (context === undefined) {
    throw new Error('usePlaces must be used within a PlacesProvider');
  }
  return context;
}
