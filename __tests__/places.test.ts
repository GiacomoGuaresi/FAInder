import { describe, expect, it } from '@jest/globals';
import {
  emptyUserState,
  isListKind,
  listCounts,
  placesForList,
  sortByTitle,
  statusOf,
  userPlacesReducer,
  UserPlacesState,
} from '@/lib/places';
import { FaiPoint } from '@/lib/types';

const point = (id: number, title: string): FaiPoint => ({ id, title, lat: 45, lng: 9, url: `https://fai/${id}` });

const points = [point(1, 'Villa Necchi'), point(2, 'Abbazia di San Fruttuoso'), point(3, 'Èremo'), point(4, 'Castello')];

const state = (overrides: Partial<UserPlacesState> = {}): UserPlacesState => ({ ...emptyUserState(), ...overrides });

describe('userPlacesReducer', () => {
  const now = new Date('2026-05-12T10:00:00.000Z');

  it('aggiunge e toglie una visita con la data', () => {
    const added = userPlacesReducer(emptyUserState(), { type: 'toggleVisited', id: 1, now });
    expect(added.visited.get(1)).toBe('2026-05-12T10:00:00.000Z');
    const removed = userPlacesReducer(added, { type: 'toggleVisited', id: 1, now });
    expect(removed.visited.has(1)).toBe(false);
  });

  it('cambia la data solo di un luogo già visitato', () => {
    const date = new Date('2025-01-01T00:00:00.000Z');
    const untouched = userPlacesReducer(emptyUserState(), { type: 'setVisitDate', id: 1, date });
    expect(untouched.visited.size).toBe(0);
    const visited = userPlacesReducer(emptyUserState(), { type: 'toggleVisited', id: 1, now });
    expect(userPlacesReducer(visited, { type: 'setVisitDate', id: 1, date }).visited.get(1)).toBe(date.toISOString());
  });

  it('annota il risparmio solo su un luogo visitato, e lo toglie con null o con la visita', () => {
    const untouched = userPlacesReducer(emptyUserState(), { type: 'setVisitSaving', id: 1, cents: 1200 });
    expect(untouched.savings.size).toBe(0);

    const visited = userPlacesReducer(emptyUserState(), { type: 'toggleVisited', id: 1, now });
    const saved = userPlacesReducer(visited, { type: 'setVisitSaving', id: 1, cents: 1200 });
    expect(saved.savings.get(1)).toBe(1200);
    expect(visited.savings.has(1)).toBe(false);

    expect(userPlacesReducer(saved, { type: 'setVisitSaving', id: 1, cents: null }).savings.has(1)).toBe(false);
    expect(userPlacesReducer(saved, { type: 'setVisitSaving', id: 1, cents: 0 }).savings.has(1)).toBe(false);

    const removed = userPlacesReducer(saved, { type: 'toggleVisited', id: 1, now });
    expect(removed.savings.has(1)).toBe(false);
    expect(saved.savings.get(1)).toBe(1200);
  });

  it('attiva e disattiva preferiti e non interessati senza mutare lo stato precedente', () => {
    const initial = emptyUserState();
    const fav = userPlacesReducer(initial, { type: 'toggleFavorite', id: 2 });
    expect(fav.favorites.has(2)).toBe(true);
    expect(initial.favorites.has(2)).toBe(false);
    expect(userPlacesReducer(fav, { type: 'toggleFavorite', id: 2 }).favorites.has(2)).toBe(false);
    const ni = userPlacesReducer(initial, { type: 'toggleNotInterested', id: 3 });
    expect(ni.notInterested.has(3)).toBe(true);
  });
});

describe('statusOf', () => {
  it('dà priorità a visitato, poi preferito, poi non interessato', () => {
    const s = state({ visited: new Map([[1, '']]), favorites: new Set([1, 2]), notInterested: new Set([1, 2, 3]) });
    expect(statusOf(s, 1)).toBe('visited');
    expect(statusOf(s, 2)).toBe('favorite');
    expect(statusOf(s, 3)).toBe('notInterested');
    expect(statusOf(s, 4)).toBe('none');
  });
});

describe('sortByTitle', () => {
  it('ordina in italiano ignorando accenti e maiuscole, senza mutare l\'input', () => {
    const sorted = sortByTitle(points);
    expect(sorted.map(p => p.id)).toEqual([2, 4, 3, 1]);
    expect(points[0].id).toBe(1);
  });
});

describe('placesForList', () => {
  const s = state({ visited: new Map([[1, '']]), favorites: new Set([2]), notInterested: new Set([3]) });

  it('restituisce le quattro liste', () => {
    expect(placesForList(points, s, 'visitati').map(p => p.id)).toEqual([1]);
    expect(placesForList(points, s, 'preferiti').map(p => p.id)).toEqual([2]);
    expect(placesForList(points, s, 'non-interessati').map(p => p.id)).toEqual([3]);
    expect(placesForList(points, s, 'altri').map(p => p.id)).toEqual([4]);
  });

  it('"altri" esclude anche chi è in più insiemi', () => {
    const multi = state({ favorites: new Set([1]), notInterested: new Set([1]) });
    expect(placesForList(points, multi, 'altri').map(p => p.id)).toEqual([2, 4, 3]);
  });

  it('conta gli elementi per il menu', () => {
    expect(listCounts(points, s)).toEqual({ visitati: 1, preferiti: 1, 'non-interessati': 1, altri: 1 });
  });
});

describe('isListKind', () => {
  it('riconosce solo i tipi di lista', () => {
    expect(isListKind('visitati')).toBe(true);
    expect(isListKind('tutti')).toBe(false);
    expect(isListKind(undefined)).toBe(false);
  });
});
