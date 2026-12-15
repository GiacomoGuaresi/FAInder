import { validCents } from './money';
import { VisitedPlace } from './types';

/** Dati della tessera FAI inseriti a mano: la tessera vera sta in Google Wallet. */
export interface Membership {
  /** Giorno di scadenza, `YYYY-MM-DD` (giorno di calendario, senza fuso). */
  expiry?: string;
  /** Costo annuale dell'iscrizione, in centesimi. */
  costCents?: number;
}

/** Giorni prima della scadenza in cui compare l'avviso nel menu. */
export const EXPIRY_NOTICE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Mezzanotte locale del giorno `YYYY-MM-DD`; `null` se il testo non è una data reale. */
export const parseDay = (iso: string | undefined): Date | null => {
  const match = iso ? ISO_DAY.exec(iso) : null;
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
};

/** Giorno di calendario locale di una data, come `YYYY-MM-DD`. */
export const toDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const parseMembership = (stored: string | null | undefined): Membership => {
  if (!stored) return {};
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return {};
    const record = parsed as Record<string, unknown>;
    const expiry = typeof record.expiry === 'string' && parseDay(record.expiry) ? record.expiry : undefined;
    const costCents = validCents(record.costCents);
    return { ...(expiry ? { expiry } : {}), ...(costCents ? { costCents } : {}) };
  } catch {
    return {};
  }
};

export const serializeMembership = (membership: Membership): string => JSON.stringify(membership);

export interface MembershipPeriod {
  /** Primo istante fuori dal periodo, verso il passato: le visite valgono se successive. */
  start: Date;
  /** Ultimo istante del giorno di scadenza. */
  end: Date;
}

/** I 12 mesi di validità che finiscono il giorno della scadenza (compreso). */
export const membershipPeriod = (expiry: string | undefined): MembershipPeriod | null => {
  const day = parseDay(expiry);
  if (!day) return null;
  const end = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999);
  const start = new Date(day.getFullYear() - 1, day.getMonth(), day.getDate(), 23, 59, 59, 999);
  return { start, end };
};

/** Giorni di calendario che mancano alla scadenza: 0 = scade oggi, negativo = scaduta. */
export const daysToExpiry = (expiry: string | undefined, now: Date): number | null => {
  const day = parseDay(expiry);
  if (!day) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((day.getTime() - today.getTime()) / DAY_MS);
};

/** Testo sulla scadenza, sempre disponibile se la data c'è ("Scade tra 12 giorni", "Scaduta"...). */
export const expiryText = (expiry: string | undefined, now: Date): string | null => {
  const days = daysToExpiry(expiry, now);
  if (days === null) return null;
  if (days < 0) return 'Scaduta';
  if (days === 0) return 'Scade oggi';
  if (days === 1) return 'Scade domani';
  return `Scade tra ${days} giorni`;
};

/** Avviso per il menu: solo nell'ultimo mese o a tessera scaduta, altrimenti `null`. */
export const expiryNotice = (expiry: string | undefined, now: Date): string | null => {
  const days = daysToExpiry(expiry, now);
  return days !== null && days <= EXPIRY_NOTICE_DAYS ? expiryText(expiry, now) : null;
};

/**
 * Visite che cadono nel periodo di validità. Come nelle statistiche, una visita
 * senza data (o con data illeggibile) vale come fatta oggi.
 */
export const visitsInPeriod = (visits: VisitedPlace[], period: MembershipPeriod, now: Date): VisitedPlace[] =>
  visits.filter(visit => {
    const parsed = visit.visitDate ? new Date(visit.visitDate).getTime() : NaN;
    const time = Number.isNaN(parsed) ? now.getTime() : parsed;
    return time > period.start.getTime() && time <= period.end.getTime();
  });

export interface MembershipBalance {
  savedCents: number;
  /** `null` se il costo non è stato inserito. */
  costCents: number | null;
  /** Risparmio meno costo; `null` senza costo. Positivo = la tessera si è ripagata. */
  balanceCents: number | null;
  visitsCount: number;
  visitsWithoutAmount: number;
}

/** Prospetto del periodo di validità: quanto si è risparmiato rispetto al costo della tessera. */
export const membershipBalance = (visits: VisitedPlace[], membership: Membership, now: Date): MembershipBalance | null => {
  const period = membershipPeriod(membership.expiry);
  if (!period) return null;
  const inPeriod = visitsInPeriod(visits, period, now);
  const savedCents = inPeriod.reduce((sum, visit) => sum + (visit.savedCents ?? 0), 0);
  const costCents = membership.costCents ?? null;
  return {
    savedCents,
    costCents,
    balanceCents: costCents === null ? null : savedCents - costCents,
    visitsCount: inPeriod.length,
    visitsWithoutAmount: inPeriod.filter(visit => !visit.savedCents).length,
  };
};

/** Frase di sintesi del prospetto. */
export const balanceSentence = (balance: MembershipBalance, format: (cents: number) => string): string => {
  if (balance.balanceCents === null) return 'Inserisci il costo della tessera per vedere se si è ripagata.';
  if (balance.balanceCents > 0) return `La tessera si è ripagata: sei avanti di ${format(balance.balanceCents)}.`;
  if (balance.balanceCents === 0) return 'La tessera si è ripagata, al centesimo.';
  return `Mancano ${format(-balance.balanceCents)} per ripagare la tessera.`;
};
