/**
 * La mappa copre solo l'Italia: tutti i luoghi FAI sono lì.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

/**
 * Riquadro in cui può stare il centro della camera, [ovest, sud, est, nord].
 * È il territorio italiano con circa mezzo grado di margine: a sud arriva
 * sotto Lampedusa (35,49° N), a ovest oltre la Sardegna e le Alpi
 * occidentali, a est oltre il Salento, a nord oltre la Vetta d'Italia.
 */
export const ITALY_MAX_BOUNDS: [number, number, number, number] = [5.6, 34.9, 19.1, 47.6];

/** Territorio italiano, isole comprese: serve a capire se la posizione è in Italia. */
const ITALY_AREA = { west: 6.6, south: 35.4, east: 18.6, north: 47.1 };

/** Sotto questo zoom l'Italia è già tutta sullo schermo. */
export const MAP_MIN_ZOOM = 5;

/** Vista d'insieme: tutta la penisola con le isole. */
export const ITALY_OVERVIEW = { center: { lat: 41.9, lng: 12.6 }, zoom: 5.3 };

/** Zoom della vista iniziale sulla posizione dell'utente. */
export const START_ZOOM = 12;

/**
 * Vero se il punto cade nel riquadro del territorio italiano. È un rettangolo:
 * comprende anche zone vicine (Canton Ticino, Slovenia occidentale, Corsica,
 * Malta, la costa nord della Tunisia), dove centrare la mappa sull'utente resta
 * comunque sensato: sono dentro il riquadro della camera.
 */
export const isInItaly = ({ lat, lng }: LatLng): boolean =>
  lat >= ITALY_AREA.south && lat <= ITALY_AREA.north && lng >= ITALY_AREA.west && lng <= ITALY_AREA.east;

/**
 * Vista con cui aprire la mappa: sulla posizione dell'utente se è in Italia,
 * altrimenti sull'Italia intera (invece di schiacciarsi contro il confine).
 * Senza posizione si usa il centro di default.
 */
export const startView = (location: LatLng | null, fallback: LatLng): { center: LatLng; zoom: number } => {
  if (!location) return { center: fallback, zoom: START_ZOOM };
  return isInItaly(location) ? { center: location, zoom: START_ZOOM } : ITALY_OVERVIEW;
};
