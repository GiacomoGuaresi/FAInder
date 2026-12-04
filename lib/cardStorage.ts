import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';

import { CardRecord, cardFileName, isLegacyRecord, kindOf, parseCardRecord } from './card';
import { CARD_STORAGE_KEY } from './constants';

/** Copia il file nella cartella documenti dell'app (persistente) e salva il record. */
export const saveCard = async (sourceUri: string, mimeType: string): Promise<CardRecord> => {
  const previous = await loadCard().catch(() => null);
  const fileName = cardFileName(mimeType);
  const destination = new File(Paths.document, fileName);
  await new File(sourceUri).copy(destination, { overwrite: true });
  const record: CardRecord = { fileName, mimeType, kind: kindOf(mimeType) };
  await AsyncStorage.setItem(CARD_STORAGE_KEY, JSON.stringify(record));
  if (previous && previous.fileName !== fileName) deleteFile(previous.fileName);
  return record;
};

/** Legge il record; migra al volo il formato v1 se il file in cache esiste ancora. */
export const loadCard = async (): Promise<CardRecord | null> => {
  const record = parseCardRecord(await AsyncStorage.getItem(CARD_STORAGE_KEY));
  if (!record) return null;
  if (!isLegacyRecord(record)) {
    return new File(Paths.document, record.fileName).exists ? record : null;
  }
  try {
    if (new File(record.legacyUri).exists) {
      return await saveCard(record.legacyUri, record.mimeType);
    }
  } catch (error) {
    console.error('Error migrating card:', error);
  }
  await AsyncStorage.removeItem(CARD_STORAGE_KEY);
  return null;
};

export const removeCard = async (record: CardRecord | null): Promise<void> => {
  await AsyncStorage.removeItem(CARD_STORAGE_KEY);
  if (record) deleteFile(record.fileName);
};

export const cardUri = (record: CardRecord): string => new File(Paths.document, record.fileName).uri;

const deleteFile = (fileName: string) => {
  try {
    const file = new File(Paths.document, fileName);
    if (file.exists) file.delete();
  } catch (error) {
    console.error('Error deleting card file:', error);
  }
};
