import { describe, expect, it } from '@jest/globals';
import {
  balanceSentence,
  daysToExpiry,
  expiryNotice,
  expiryText,
  membershipBalance,
  membershipPeriod,
  parseDay,
  parseMembership,
  serializeMembership,
  toDay,
  visitsInPeriod,
} from '@/lib/membership';
import { formatEuro } from '@/lib/money';
import { VisitedPlace } from '@/lib/types';

/** Mezzogiorno locale di un giorno, come ISO: lontano dai confini del periodo in ogni fuso. */
const at = (year: number, month: number, day: number): string => new Date(year, month - 1, day, 12).toISOString();

describe('parseDay / toDay', () => {
  it('converte un giorno di calendario senza spostarlo', () => {
    const day = parseDay('2027-03-31')!;
    expect([day.getFullYear(), day.getMonth(), day.getDate()]).toEqual([2027, 2, 31]);
    expect(toDay(day)).toBe('2027-03-31');
  });

  it('rifiuta date inesistenti o malformate', () => {
    expect(parseDay('2027-02-30')).toBeNull();
    expect(parseDay('31/03/2027')).toBeNull();
    expect(parseDay(undefined)).toBeNull();
  });
});

describe('parseMembership', () => {
  it('legge scadenza e costo e fa il giro completo', () => {
    const membership = { expiry: '2027-03-31', costCents: 3900 };
    expect(parseMembership(serializeMembership(membership))).toEqual(membership);
  });

  it('scarta i campi non validi e i dati corrotti', () => {
    expect(parseMembership('{"expiry":"domani","costCents":-1}')).toEqual({});
    expect(parseMembership('{"expiry":"2027-03-31","costCents":"39"}')).toEqual({ expiry: '2027-03-31' });
    expect(parseMembership('{non json')).toEqual({});
    expect(parseMembership('[1]')).toEqual({});
    expect(parseMembership(null)).toEqual({});
  });
});

describe('scadenza', () => {
  const now = new Date(2026, 11, 15, 18, 30);

  it('conta i giorni di calendario', () => {
    expect(daysToExpiry('2026-12-15', now)).toBe(0);
    expect(daysToExpiry('2026-12-16', now)).toBe(1);
    expect(daysToExpiry('2026-12-14', now)).toBe(-1);
    expect(daysToExpiry('2027-12-15', now)).toBe(365);
    expect(daysToExpiry(undefined, now)).toBeNull();
  });

  it('descrive la scadenza', () => {
    expect(expiryText('2026-12-15', now)).toBe('Scade oggi');
    expect(expiryText('2026-12-16', now)).toBe('Scade domani');
    expect(expiryText('2026-12-27', now)).toBe('Scade tra 12 giorni');
    expect(expiryText('2026-12-01', now)).toBe('Scaduta');
    expect(expiryText('boh', now)).toBeNull();
  });

  it('avvisa solo nell\'ultimo mese o a tessera scaduta', () => {
    expect(expiryNotice('2027-01-14', now)).toBe('Scade tra 30 giorni');
    expect(expiryNotice('2027-01-15', now)).toBeNull();
    expect(expiryNotice('2026-11-01', now)).toBe('Scaduta');
    expect(expiryNotice(undefined, now)).toBeNull();
  });
});

describe('periodo di validità', () => {
  const visits: VisitedPlace[] = [
    { id: 1, visitDate: at(2026, 3, 31), savedCents: 900 }, // giorno della scadenza precedente: fuori
    { id: 2, visitDate: at(2026, 4, 1), savedCents: 1200 }, // primo giorno: dentro
    { id: 3, visitDate: at(2027, 3, 31), savedCents: 1500 }, // giorno di scadenza: dentro
    { id: 4, visitDate: at(2027, 4, 1), savedCents: 700 }, // dopo: fuori
    { id: 5, visitDate: at(2026, 8, 10) }, // dentro, senza importo
    { id: 6, visitDate: '', savedCents: 500 }, // senza data: vale come oggi
    { id: 7, visitDate: 'non una data' },
  ];

  const inside = new Date(2026, 11, 15, 12);
  const outside = new Date(2027, 5, 1, 12);

  it('copre i 12 mesi che finiscono il giorno della scadenza', () => {
    const period = membershipPeriod('2027-03-31')!;
    expect(visitsInPeriod(visits, period, outside).map(visit => visit.id)).toEqual([2, 3, 5]);
    expect(membershipPeriod(undefined)).toBeNull();
  });

  it('conta le visite senza data come fatte oggi', () => {
    const period = membershipPeriod('2027-03-31')!;
    expect(visitsInPeriod(visits, period, inside).map(visit => visit.id)).toEqual([2, 3, 5, 6, 7]);
    expect(membershipBalance(visits, { expiry: '2027-03-31', costCents: 3900 }, inside)).toMatchObject({
      savedCents: 3200,
      balanceCents: -700,
      visitsCount: 5,
      visitsWithoutAmount: 2,
    });
  });

  it('calcola il bilancio rispetto al costo', () => {
    expect(membershipBalance(visits, { expiry: '2027-03-31', costCents: 3900 }, outside)).toEqual({
      savedCents: 2700,
      costCents: 3900,
      balanceCents: -1200,
      visitsCount: 3,
      visitsWithoutAmount: 1,
    });
  });

  it('senza costo dà solo il risparmio, senza scadenza niente', () => {
    expect(membershipBalance(visits, { expiry: '2027-03-31' }, outside)).toMatchObject({ savedCents: 2700, costCents: null, balanceCents: null });
    expect(membershipBalance(visits, { costCents: 3900 }, outside)).toBeNull();
  });
});

describe('balanceSentence', () => {
  const base = { savedCents: 0, costCents: 3900, visitsCount: 0, visitsWithoutAmount: 0 };

  it('dice quanto manca o di quanto si è avanti', () => {
    expect(balanceSentence({ ...base, balanceCents: -1200 }, formatEuro)).toBe('Mancano 12 € per ripagare la tessera.');
    expect(balanceSentence({ ...base, balanceCents: 550 }, formatEuro)).toBe('La tessera si è ripagata: sei avanti di 5,50 €.');
    expect(balanceSentence({ ...base, balanceCents: 0 }, formatEuro)).toContain('si è ripagata');
    expect(balanceSentence({ ...base, costCents: null, balanceCents: null }, formatEuro)).toContain('Inserisci il costo');
  });
});
