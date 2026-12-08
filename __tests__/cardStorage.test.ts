import { describe, expect, it, jest } from '@jest/globals';

import { legacyCardTargets } from '@/lib/cardStorage';

// babel-jest porta i mock prima degli import
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), removeItem: jest.fn() }));
jest.mock('expo-file-system', () => ({ File: jest.fn(), Paths: {} }));

describe('legacyCardTargets', () => {
  it('returns null when nothing is stored', () => {
    expect(legacyCardTargets(null)).toBeNull();
    expect(legacyCardTargets('')).toBeNull();
  });

  it('reads the 1.x record with a cache uri', () => {
    expect(legacyCardTargets(JSON.stringify({ uri: 'file:///cache/x.pdf', mimeType: 'application/pdf' }))).toEqual({
      fileName: undefined,
      uri: 'file:///cache/x.pdf',
    });
  });

  it('reads the record with a document file name', () => {
    expect(legacyCardTargets(JSON.stringify({ fileName: 'tessera-1.jpg', mimeType: 'image/jpeg' }))).toEqual({
      fileName: 'tessera-1.jpg',
      uri: undefined,
    });
  });

  it('still asks to clear the key for corrupt data', () => {
    expect(legacyCardTargets('{nope')).toEqual({});
    expect(legacyCardTargets('42')).toEqual({});
  });
});
