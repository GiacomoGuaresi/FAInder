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

describe('foto del luogo', () => {
  const image = { url: 'https://fai/foto.jpg', source: 'fai', credit: ' Ph. Anna Bianchi ' };

  it('conserva una foto valida, ripulita', () => {
    expect(sanitizePoints([{ ...good, image }])).toEqual([
      { ...good, image: { url: 'https://fai/foto.jpg', source: 'fai', credit: 'Ph. Anna Bianchi' } },
    ]);
    const wiki = { url: 'https://w/foto.jpg', source: 'wikimedia', page: 'https://commons/File:Foto.jpg', extra: 1 };
    expect(sanitizePoints([{ ...good, image: wiki }])[0].image).toEqual({
      url: 'https://w/foto.jpg',
      source: 'wikimedia',
      page: 'https://commons/File:Foto.jpg',
    });
  });

  it('scarta una foto non valida senza scartare il luogo', () => {
    const broken = [
      { url: 'http://insicuro/foto.jpg', source: 'fai' },
      { url: 'https://fai/foto.jpg', source: 'altro' },
      { source: 'fai' },
      'foto.jpg',
      null,
    ];
    for (const value of broken) {
      expect(sanitizePoints([{ ...good, image: value }])).toEqual([good]);
    }
    expect(sanitizePoints([{ ...good, image: { ...image, page: 'javascript:alert(1)', credit: '  ' } }])[0].image).toEqual({
      url: 'https://fai/foto.jpg',
      source: 'fai',
    });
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
