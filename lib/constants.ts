export const FAI_DATA_URL = 'https://raw.githubusercontent.com/GiacomoGuaresi/FAInder/main/data/beni-fai.json';

export const VISITED_STORAGE_KEY = 'fai_visited_places';
export const FAVORITES_STORAGE_KEY = 'fai_favorites_places';
export const NOT_INTERESTED_STORAGE_KEY = 'fai_not_interested_places';
export const CARD_STORAGE_KEY = 'fai_card_pdf';
/** Scadenza e costo della tessera, inseriti a mano (la vecchia chiave qui sopra era il PDF, ora rimosso). */
export const MEMBERSHIP_STORAGE_KEY = 'fai_membership';

export const FAI_WEBSITE_URL = 'https://www.fondoambiente.it/';
export const GITHUB_URL = 'https://github.com/GiacomoGuaresi/FAInder';
export const ISSUES_URL = 'https://github.com/GiacomoGuaresi/FAInder/issues';

/** Google Wallet, dove l'utente tiene la tessera FAI. */
export const GOOGLE_WALLET_PACKAGE = 'com.google.android.apps.walletnfcrel';
export const GOOGLE_WALLET_WEB_URL = 'https://wallet.google.com/';

/** Stile vettoriale OpenFreeMap (nessuna chiave); cambiare host o stile è una riga. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** Centro di default quando la posizione non è disponibile (Milano). */
export const DEFAULT_CENTER = { lat: 45.4642, lng: 9.19 };
