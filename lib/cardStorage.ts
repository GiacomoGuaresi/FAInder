import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

import { CARD_STORAGE_KEY } from './constants';

/**
 * File della vecchia tessera da cancellare, letti dal record salvato:
 * `{ fileName }` (revamp 2.0 in sviluppo) oppure `{ uri }` (versione 1.x, in cache).
 */
export const legacyCardTargets = (stored: string | null | undefined): { fileName?: string; uri?: string } | null => {
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object') return {};
    const record = parsed as Record<string, unknown>;
    return {
      fileName: typeof record.fileName === 'string' && record.fileName ? record.fileName : undefined,
      uri: typeof record.uri === 'string' && record.uri ? record.uri : undefined,
    };
  } catch {
    return {};
  }
};

const deleteQuietly = (file: File) => {
  try {
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('Could not delete legacy card file:', error);
  }
};

/** La tessera ora sta in Google Wallet: rimuove una volta per tutte file e chiave della vecchia tessera. */
export const cleanupLegacyCard = async (): Promise<void> => {
  const targets = legacyCardTargets(await AsyncStorage.getItem(CARD_STORAGE_KEY));
  if (!targets) return;
  if (targets.fileName) deleteQuietly(new File(Paths.document, targets.fileName));
  if (targets.uri) deleteQuietly(new File(targets.uri));
  await AsyncStorage.removeItem(CARD_STORAGE_KEY);
};
