import { describe, expect, it, jest } from '@jest/globals';

import { searchAddress } from '@/lib/nominatim';

const response = (body: string, ok = true, status = 200) =>
  ({ ok, status, text: async () => body }) as unknown as Response;

describe('searchAddress', () => {
  it('parses the first result', async () => {
    const fetchImpl = jest.fn(async () => response(JSON.stringify([{ display_name: 'Milano, Lombardia', lat: '45.46', lon: '9.19' }])));
    const result = await searchAddress('Milano', fetchImpl as unknown as typeof fetch, '2.0.0');
    expect(result).toEqual({ displayName: 'Milano, Lombardia', lat: 45.46, lng: 9.19 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('q=Milano');
    expect(url).toContain('countrycodes=it');
    expect(url).toContain('viewbox=5.6,47.6,19.1,34.9');
    expect(url).toContain('bounded=1');
    expect((init.headers as Record<string, string>)['User-Agent']).toMatch(/^FAInder\/2\.0\.0 \(\+https:\/\//);
  });

  it('returns null for empty queries, empty bodies and empty arrays', async () => {
    const empty = jest.fn(async () => response(''));
    expect(await searchAddress('   ', empty as unknown as typeof fetch)).toBeNull();
    expect(empty).not.toHaveBeenCalled();
    expect(await searchAddress('x', empty as unknown as typeof fetch)).toBeNull();
    const none = jest.fn(async () => response('[]'));
    expect(await searchAddress('x', none as unknown as typeof fetch)).toBeNull();
  });

  it('throws on HTTP errors', async () => {
    const failing = jest.fn(async () => response('', false, 503));
    await expect(searchAddress('x', failing as unknown as typeof fetch)).rejects.toThrow('503');
  });
});
