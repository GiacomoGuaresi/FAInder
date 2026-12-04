import { describe, expect, it } from '@jest/globals';

import { cardFileName, cropRectFor, isLegacyRecord, kindOf, parseCardRecord } from '@/lib/card';

describe('parseCardRecord', () => {
  it('reads the current format', () => {
    expect(parseCardRecord(JSON.stringify({ fileName: 'tessera-1.jpg', mimeType: 'image/jpeg' }))).toEqual({
      fileName: 'tessera-1.jpg',
      mimeType: 'image/jpeg',
      kind: 'image',
    });
  });

  it('recognises the legacy format with an absolute uri', () => {
    const record = parseCardRecord(JSON.stringify({ uri: 'file:///cache/x.pdf', mimeType: 'application/pdf' }));
    expect(record && isLegacyRecord(record)).toBe(true);
    expect(record).toEqual({ legacyUri: 'file:///cache/x.pdf', mimeType: 'application/pdf' });
  });

  it('returns null for missing, corrupt or unknown data', () => {
    expect(parseCardRecord(null)).toBeNull();
    expect(parseCardRecord('{nope')).toBeNull();
    expect(parseCardRecord('42')).toBeNull();
    expect(parseCardRecord('{}')).toBeNull();
  });
});

describe('kindOf / cardFileName', () => {
  it('maps mime types to kinds and extensions', () => {
    expect(kindOf('image/png')).toBe('image');
    expect(kindOf('application/pdf')).toBe('pdf');
    expect(cardFileName('image/png', 7)).toBe('tessera-7.png');
    expect(cardFileName('application/pdf', 7)).toBe('tessera-7.pdf');
    expect(cardFileName('image/heic', 7)).toBe('tessera-7.jpg');
  });
});

describe('cropRectFor', () => {
  const frame = { width: 344, height: 216 }; // 86:54

  it('crops the centre at scale 1 for a wider image', () => {
    const rect = cropRectFor({ width: 2000, height: 1000 }, frame, { scale: 1, translateX: 0, translateY: 0 });
    // base = max(344/2000, 216/1000) = 0.216 → visible width = 344/0.216 ≈ 1593, full height
    expect(rect.height).toBe(1000);
    expect(rect.width).toBe(1593);
    expect(rect.originY).toBe(0);
    expect(rect.originX).toBe(Math.round((2000 - 1593) / 2));
  });

  it('follows pan and zoom and stays inside the image', () => {
    const image = { width: 1000, height: 1000 };
    const zoomed = cropRectFor(image, frame, { scale: 2, translateX: 0, translateY: 0 });
    expect(zoomed.width).toBe(500);
    expect(zoomed.height).toBe(Math.round(216 / (0.344 * 2)));
    const panned = cropRectFor(image, frame, { scale: 2, translateX: 10_000, translateY: -10_000 });
    expect(panned.originX).toBe(0);
    expect(panned.originY).toBe(1000 - panned.height);
  });
});
