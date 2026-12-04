export type CardKind = 'image' | 'pdf';

/** Record della tessera salvato in AsyncStorage: nome del file in `Paths.document`, non un URI assoluto. */
export interface CardRecord {
  fileName: string;
  mimeType: string;
  kind: CardKind;
}

/** Vecchio formato (v1): URI assoluto nella cache, che Android può cancellare. */
export interface LegacyCardRecord {
  legacyUri: string;
  mimeType: string;
}

export const CARD_ASPECT: [number, number] = [86, 54];

export const kindOf = (mimeType: string): CardKind => (mimeType.startsWith('image/') ? 'image' : 'pdf');

export const extensionFor = (mimeType: string): string => {
  switch (mimeType) {
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'application/pdf':
      return 'pdf';
    default:
      return 'jpg';
  }
};

/** Nome file univoco: cambia a ogni salvataggio così la cache immagini non mostra la versione vecchia. */
export const cardFileName = (mimeType: string, now: number = Date.now()): string => `tessera-${now}.${extensionFor(mimeType)}`;

/**
 * Legge il record salvato. Restituisce il record attuale, uno legacy da migrare
 * (`legacyUri`) oppure `null` se mancante o corrotto.
 */
export const parseCardRecord = (stored: string | null | undefined): CardRecord | LegacyCardRecord | null => {
  if (!stored) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  const mimeType = typeof record.mimeType === 'string' ? record.mimeType : 'application/pdf';
  if (typeof record.fileName === 'string' && record.fileName) {
    return { fileName: record.fileName, mimeType, kind: kindOf(mimeType) };
  }
  if (typeof record.uri === 'string' && record.uri) {
    return { legacyUri: record.uri, mimeType };
  }
  return null;
};

export const isLegacyRecord = (record: CardRecord | LegacyCardRecord): record is LegacyCardRecord => 'legacyUri' in record;

export interface CropTransform {
  /** Fattore di zoom applicato dall'utente sopra la scala base (≥ 1). */
  scale: number;
  /** Spostamento dell'immagine rispetto al centro della cornice, in px schermo. */
  translateX: number;
  translateY: number;
}

export interface CropRect {
  originX: number;
  originY: number;
  width: number;
  height: number;
}

/**
 * Rettangolo di ritaglio in pixel immagine, data una cornice che l'immagine copre
 * (scala base = cover) e la trasformazione pinch/pan dell'utente.
 */
export const cropRectFor = (
  image: { width: number; height: number },
  frame: { width: number; height: number },
  { scale, translateX, translateY }: CropTransform
): CropRect => {
  const base = Math.max(frame.width / image.width, frame.height / image.height);
  const factor = base * scale;
  const shownWidth = image.width * factor;
  const shownHeight = image.height * factor;
  const width = Math.min(image.width, frame.width / factor);
  const height = Math.min(image.height, frame.height / factor);
  const originX = ((shownWidth - frame.width) / 2 - translateX) / factor;
  const originY = ((shownHeight - frame.height) / 2 - translateY) / factor;
  const clamp = (value: number, max: number) => Math.min(Math.max(0, value), Math.max(0, max));
  return {
    originX: Math.round(clamp(originX, image.width - width)),
    originY: Math.round(clamp(originY, image.height - height)),
    width: Math.round(width),
    height: Math.round(height),
  };
};
