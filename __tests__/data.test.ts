import { describe, expect, it } from '@jest/globals';
import { fetchRemotePlaces, isValidPoint, sanitizePoints } from '@/lib/data';

const good = { id: 1, title: 'Villa', lat: 45.1, lng: 9.2, url: 'https://fai/villa' };

const fakeFetch = (body: unknown, ok = true) =>
  (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

describe('isValidPoint', () => {
  it('accetta solo punti con id, titolo, coordinate finite e url', () => {
    expect(isValidPoint(good)).toBe(true);
    expect(isValidPoint({ ...good, lat: 'x' })).toBe(false);
    expect(isValidPoint({ ...good, lng: NaN })).toBe(false);
    expect(isValidPoint({ ...good, url: undefined })).toBe(false);
    expect(isValidPoint(null)).toBe(false);
  });

  it('scarta gli elementi non validi dall\'elenco', () => {
    expect(sanitizePoints([good, { id: 2 }, 'x'])).toEqual([good]);
    expect(sanitizePoints({ not: 'array' })).toEqual([]);
  });
});

describe('fetchRemotePlaces', () => {
  it('restituisce i punti quando la risposta è valida', async () => {
    expect(await fetchRemotePlaces(fakeFetch([good]))).toEqual([good]);
  });

  it('restituisce null con risposta non ok, vuota o errore di rete', async () => {
    expect(await fetchRemotePlaces(fakeFetch([good], false))).toBeNull();
    expect(await fetchRemotePlaces(fakeFetch([]))).toBeNull();
    const failing = (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch;
    expect(await fetchRemotePlaces(failing)).toBeNull();
  });
});
