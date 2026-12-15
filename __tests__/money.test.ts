import { describe, expect, it } from '@jest/globals';
import { euroInputValue, formatEuro, parseEuroInput, validCents } from '@/lib/money';

describe('parseEuroInput', () => {
  it('legge interi e decimali con virgola o punto', () => {
    expect(parseEuroInput('12')).toBe(1200);
    expect(parseEuroInput('12,5')).toBe(1250);
    expect(parseEuroInput('12.50')).toBe(1250);
    expect(parseEuroInput('0,05')).toBe(5);
    expect(parseEuroInput(',5')).toBe(50);
    expect(parseEuroInput(' € 7,00 ')).toBe(700);
    expect(parseEuroInput('12,')).toBe(1200);
  });

  it('rifiuta testo vuoto, zero, negativi e formati strani', () => {
    expect(parseEuroInput('')).toBeNull();
    expect(parseEuroInput(null)).toBeNull();
    expect(parseEuroInput('0')).toBeNull();
    expect(parseEuroInput('-3')).toBeNull();
    expect(parseEuroInput('abc')).toBeNull();
    expect(parseEuroInput('1,234')).toBeNull();
    expect(parseEuroInput('1.2.3')).toBeNull();
    expect(parseEuroInput('99999999')).toBeNull();
  });
});

describe('formatEuro', () => {
  it('mostra i decimali solo quando servono', () => {
    expect(formatEuro(1200)).toBe('12 €');
    expect(formatEuro(1250)).toBe('12,50 €');
    expect(formatEuro(5)).toBe('0,05 €');
    expect(formatEuro(0)).toBe('0 €');
  });

  it('separa le migliaia e segna i negativi', () => {
    expect(formatEuro(123456)).toBe('1.234,56 €');
    expect(formatEuro(-320)).toBe('−3,20 €');
  });
});

describe('euroInputValue', () => {
  it('è leggibile da parseEuroInput', () => {
    expect(euroInputValue(1250)).toBe('12,50');
    expect(euroInputValue(1200)).toBe('12');
    expect(euroInputValue(undefined)).toBe('');
    expect(parseEuroInput(euroInputValue(905))).toBe(905);
  });
});

describe('validCents', () => {
  it('accetta solo interi positivi', () => {
    expect(validCents(1200)).toBe(1200);
    expect(validCents(0)).toBeUndefined();
    expect(validCents(-5)).toBeUndefined();
    expect(validCents(12.5)).toBeUndefined();
    expect(validCents('1200')).toBeUndefined();
    expect(validCents(null)).toBeUndefined();
  });
});
