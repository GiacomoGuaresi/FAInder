import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/** Finché `open` è vero, il tasto indietro di Android chiama `close` invece di navigare. */
export function useBackToClose(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [open, close]);
}
