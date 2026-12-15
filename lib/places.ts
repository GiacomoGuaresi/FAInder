import { FaiPoint, PlaceStatus } from './types';

/**
 * Stato dell'utente sui luoghi, senza React: lo store (contexts/PlacesContext)
 * lo tiene in memoria e lo persiste con le funzioni di lib/visited.ts.
 */
export interface UserPlacesState {
  /** id → data ISO della visita ('' se non nota) */
  visited: Map<number, string>;
  /** id → risparmio della visita in centesimi; solo per luoghi visitati */
  savings: Map<number, number>;
  favorites: Set<number>;
  notInterested: Set<number>;
}

export const emptyUserState = (): UserPlacesState => ({
  visited: new Map(),
  savings: new Map(),
  favorites: new Set(),
  notInterested: new Set(),
});

export type UserPlacesAction =
  | { type: 'hydrate'; state: UserPlacesState }
  | { type: 'toggleVisited'; id: number; now: Date }
  | { type: 'setVisitDate'; id: number; date: Date }
  | { type: 'setVisitSaving'; id: number; cents: number | null }
  | { type: 'toggleFavorite'; id: number }
  | { type: 'toggleNotInterested'; id: number };

export const userPlacesReducer = (state: UserPlacesState, action: UserPlacesAction): UserPlacesState => {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'toggleVisited': {
      const visited = new Map(state.visited);
      if (visited.has(action.id)) {
        visited.delete(action.id);
        // Tolta la visita, il suo risparmio non ha più senso
        if (state.savings.has(action.id)) {
          const savings = new Map(state.savings);
          savings.delete(action.id);
          return { ...state, visited, savings };
        }
      } else {
        visited.set(action.id, action.now.toISOString());
      }
      return { ...state, visited };
    }
    case 'setVisitDate': {
      if (!state.visited.has(action.id)) {
        return state;
      }
      const visited = new Map(state.visited);
      visited.set(action.id, action.date.toISOString());
      return { ...state, visited };
    }
    case 'setVisitSaving': {
      if (!state.visited.has(action.id)) {
        return state;
      }
      const savings = new Map(state.savings);
      if (action.cents && action.cents > 0) {
        savings.set(action.id, action.cents);
      } else {
        savings.delete(action.id);
      }
      return { ...state, savings };
    }
    case 'toggleFavorite':
      return { ...state, favorites: toggleInSet(state.favorites, action.id) };
    case 'toggleNotInterested':
      return { ...state, notInterested: toggleInSet(state.notInterested, action.id) };
  }
};

const toggleInSet = (set: Set<number>, id: number): Set<number> => {
  const next = new Set(set);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
};

/** Priorità come i colori dei marker: visitato > preferito > non interessato. */
export const statusOf = (state: UserPlacesState, id: number): PlaceStatus => {
  if (state.visited.has(id)) return 'visited';
  if (state.favorites.has(id)) return 'favorite';
  if (state.notInterested.has(id)) return 'notInterested';
  return 'none';
};

export const sortByTitle = (points: FaiPoint[]): FaiPoint[] =>
  [...points].sort((a, b) => a.title.localeCompare(b.title, 'it', { sensitivity: 'base' }));

export type ListKind = 'visitati' | 'preferiti' | 'non-interessati' | 'altri';

export const LIST_KINDS: ListKind[] = ['visitati', 'preferiti', 'non-interessati', 'altri'];

export const isListKind = (value: unknown): value is ListKind =>
  typeof value === 'string' && (LIST_KINDS as string[]).includes(value);

/** Luoghi di una lista, in ordine alfabetico. "altri" = non in nessuno degli altri insiemi. */
export const placesForList = (points: FaiPoint[], state: UserPlacesState, kind: ListKind): FaiPoint[] => {
  const belongs = (point: FaiPoint): boolean => {
    switch (kind) {
      case 'visitati':
        return state.visited.has(point.id);
      case 'preferiti':
        return state.favorites.has(point.id);
      case 'non-interessati':
        return state.notInterested.has(point.id);
      case 'altri':
        return !state.visited.has(point.id) && !state.favorites.has(point.id) && !state.notInterested.has(point.id);
    }
  };
  return sortByTitle(points.filter(belongs));
};

/** Conteggi per il menu laterale. */
export const listCounts = (points: FaiPoint[], state: UserPlacesState): Record<ListKind, number> => {
  const counts: Record<ListKind, number> = { visitati: 0, preferiti: 0, 'non-interessati': 0, altri: 0 };
  points.forEach(point => {
    if (state.visited.has(point.id)) counts.visitati++;
    if (state.favorites.has(point.id)) counts.preferiti++;
    if (state.notInterested.has(point.id)) counts['non-interessati']++;
    if (!state.visited.has(point.id) && !state.favorites.has(point.id) && !state.notInterested.has(point.id)) {
      counts.altri++;
    }
  });
  return counts;
};
