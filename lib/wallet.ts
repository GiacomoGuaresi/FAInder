import * as IntentLauncher from 'expo-intent-launcher';
import { Linking, Platform } from 'react-native';

import { GOOGLE_WALLET_PACKAGE, GOOGLE_WALLET_WEB_URL } from './constants';

const PLAY_STORE_APP = `market://details?id=${GOOGLE_WALLET_PACKAGE}`;
const PLAY_STORE_WEB = `https://play.google.com/store/apps/details?id=${GOOGLE_WALLET_PACKAGE}`;

/**
 * Apre Google Wallet, dove sta la tessera FAI. Su Android lancia l'app;
 * se non è installata apre il Play Store. Altrove apre il sito di Wallet.
 */
export const openGoogleWallet = async (): Promise<void> => {
  if (Platform.OS !== 'android') {
    await Linking.openURL(GOOGLE_WALLET_WEB_URL);
    return;
  }
  try {
    IntentLauncher.openApplication(GOOGLE_WALLET_PACKAGE);
    return;
  } catch {
    // Wallet non installato: proviamo il Play Store
  }
  try {
    await Linking.openURL(PLAY_STORE_APP);
  } catch {
    await Linking.openURL(PLAY_STORE_WEB);
  }
};
