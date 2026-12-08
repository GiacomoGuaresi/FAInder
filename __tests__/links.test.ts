import { describe, expect, it } from '@jest/globals';

import { directionsUrl } from '@/lib/links';

describe('directionsUrl', () => {
  it('uses the Apple Maps scheme on iOS', () => {
    expect(directionsUrl(45.5, 9.2, 'Villa Necchi', 'ios')).toBe('maps:?q=Villa%20Necchi&ll=45.5,9.2');
  });

  it('uses the geo: scheme with a label on Android', () => {
    expect(directionsUrl(45.5, 9.2, 'Villa Necchi', 'android')).toBe('geo:45.5,9.2?q=45.5,9.2(Villa%20Necchi)');
  });

  it('falls back to Google Maps on the web', () => {
    expect(directionsUrl(45.5, 9.2, 'x', 'web')).toBe('https://www.google.com/maps/search/?api=1&query=45.5,9.2');
  });
});
