/**
 * Importi in euro, sempre tenuti come centesimi interi per evitare gli errori dei decimali.
 */

/** Tetto di sicurezza: oltre è quasi certamente un errore di battitura. */
export const MAX_CENTS = 9_999_99;

/**
 * Legge un importo scritto a mano ("12", "12,5", "12.50", "€ 12,50").
 * Restituisce i centesimi, oppure `null` se il testo è vuoto, non valido, zero o fuori scala.
 */
export const parseEuroInput = (text: string | null | undefined): number | null => {
  if (!text) return null;
  const cleaned = text.replace(/[€\s]/g, '').replace(',', '.');
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned) && !/^\.\d{1,2}$/.test(cleaned)) return null;
  const [whole = '', fraction = ''] = cleaned.split('.');
  const cents = Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0') || '0');
  return Number.isSafeInteger(cents) && cents > 0 && cents <= MAX_CENTS ? cents : null;
};

const groupThousands = (digits: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** "12 €", "12,50 €", "1.234 €", "−3,20 €": i decimali compaiono solo se servono. */
export const formatEuro = (cents: number): string => {
  const rounded = Math.round(cents);
  const abs = Math.abs(rounded);
  const whole = groupThousands(String(Math.floor(abs / 100)));
  const fraction = abs % 100;
  const sign = rounded < 0 ? '−' : '';
  return `${sign}${whole}${fraction ? `,${String(fraction).padStart(2, '0')}` : ''} €`;
};

/** Importo come testo da rimettere in un campo ("12" o "12,50"), vuoto se assente. */
export const euroInputValue = (cents: number | null | undefined): string => {
  if (!cents || cents <= 0) return '';
  const fraction = cents % 100;
  return `${Math.floor(cents / 100)}${fraction ? `,${String(fraction).padStart(2, '0')}` : ''}`;
};

/** Centesimi validi letti dallo storage: intero positivo entro il tetto, altrimenti `undefined`. */
export const validCents = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_CENTS ? value : undefined;
