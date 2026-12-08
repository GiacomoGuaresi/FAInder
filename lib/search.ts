import { decodeHtmlEntities } from './text';
import { FaiPoint } from './types';

/** Minuscole, senza accenti né apostrofi: "Sant'Anna" e "santanna" si equivalgono. */
export const normalize = (text: string): string =>
  decodeHtmlEntities(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’`´]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Punteggio di un titolo normalizzato: -1 se un token manca, altrimenti la somma delle migliori occorrenze. */
const scoreOf = (title: string, tokens: string[]): number => {
  let score = 0;
  for (const token of tokens) {
    if (title.startsWith(token)) score += 3;
    else if (title.includes(` ${token}`)) score += 2;
    else if (title.includes(token)) score += 1;
    else return -1;
  }
  return score;
};

/**
 * Cerca i luoghi per nome: ogni parola della query deve comparire nel titolo.
 * Ordina per pertinenza (prefisso > inizio parola > sottostringa), poi per titolo.
 */
export const searchPlaces = (points: FaiPoint[], query: string, limit: number = 8): FaiPoint[] => {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return [];
  return points
    .map(point => ({ point, score: scoreOf(normalize(point.title), tokens) }))
    .filter(entry => entry.score >= 0)
    .sort((a, b) => b.score - a.score || a.point.title.localeCompare(b.point.title, 'it'))
    .slice(0, limit)
    .map(entry => entry.point);
};
