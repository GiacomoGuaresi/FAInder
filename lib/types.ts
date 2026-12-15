/** Nei dati la categoria fissa "Bene FAI" ha id `null`. */
export type CategoryId = number | null;

export interface Category {
  id: CategoryId;
  name: string;
}

export interface FaiPoint {
  id: number;
  title: string;
  lat: number;
  lng: number;
  url: string;
  description?: string;
  categories?: Category[];
}

export interface VisitedPlace {
  id: number;
  /** ISO date string; empty when the visit was recorded without a date. */
  visitDate: string;
  /** Quanto si è risparmiato con la tessera in questa visita, in centesimi; assente se non annotato. */
  savedCents?: number;
}

/** Stato di un luogo per l'utente; `none` = ancora da visitare. */
export type PlaceStatus = 'none' | 'visited' | 'favorite' | 'notInterested';
