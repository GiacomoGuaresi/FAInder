import { PlaceImage } from './types';

/** Larghezze richieste al servizio immagini del FAI: poche, così la cache le riusa. */
const WIDTH_STEP = 360;
const MAX_WIDTH = 1440;

/**
 * Wikimedia rifiuta le richieste con lo User-Agent generico della libreria di rete:
 * vuole sapere quale app sta chiedendo le immagini.
 */
export const WIKIMEDIA_USER_AGENT = 'FAInder (+https://github.com/GiacomoGuaresi/FAInder)';

export interface ImageSource {
  uri: string;
  headers?: Record<string, string>;
}

/**
 * Da dove scaricare la foto di un luogo per un riquadro largo `widthPx` pixel fisici.
 * Le foto FAI passano da imgix, che le ridimensiona e comprime; quelle di Wikimedia
 * sono già miniature della misura giusta.
 */
export const placeImageSource = (image: PlaceImage, widthPx: number): ImageSource => {
  if (image.source === 'wikimedia') {
    return { uri: image.url, headers: { 'User-Agent': WIKIMEDIA_USER_AGENT } };
  }
  const wanted = Number.isFinite(widthPx) && widthPx > 0 ? widthPx : WIDTH_STEP;
  const width = Math.min(MAX_WIDTH, Math.ceil(wanted / WIDTH_STEP) * WIDTH_STEP);
  const separator = image.url.includes('?') ? '&' : '?';
  return { uri: `${image.url}${separator}w=${width}&auto=format,compress` };
};
