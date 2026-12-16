import { describe, expect, it } from '@jest/globals';
import { placeImageSource, WIKIMEDIA_USER_AGENT } from '@/lib/images';

const fai = { url: 'https://fai-platform.imgix.net/media/foto.jpg', source: 'fai' as const };

describe('placeImageSource', () => {
  it('chiede a imgix una larghezza a scatti, compressa', () => {
    expect(placeImageSource(fai, 1080)).toEqual({ uri: `${fai.url}?w=1080&auto=format,compress` });
    expect(placeImageSource(fai, 1000).uri).toBe(`${fai.url}?w=1080&auto=format,compress`);
    expect(placeImageSource(fai, 300).uri).toBe(`${fai.url}?w=360&auto=format,compress`);
  });

  it('non supera la larghezza massima e regge valori non validi', () => {
    expect(placeImageSource(fai, 5000).uri).toBe(`${fai.url}?w=1440&auto=format,compress`);
    expect(placeImageSource(fai, NaN).uri).toBe(`${fai.url}?w=360&auto=format,compress`);
    expect(placeImageSource(fai, 0).uri).toBe(`${fai.url}?w=360&auto=format,compress`);
  });

  it('accoda i parametri a un indirizzo che ne ha già', () => {
    expect(placeImageSource({ ...fai, url: `${fai.url}?rect=1,2,3,4` }, 720).uri).toBe(`${fai.url}?rect=1,2,3,4&w=720&auto=format,compress`);
  });

  it('lascia intatta la miniatura di Wikimedia e si presenta con il nome dell\'app', () => {
    const url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Foto.jpg/960px-Foto.jpg';
    expect(placeImageSource({ url, source: 'wikimedia' }, 1080)).toEqual({ uri: url, headers: { 'User-Agent': WIKIMEDIA_USER_AGENT } });
  });
});
