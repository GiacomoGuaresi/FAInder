import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceSheet } from '@/components/PlaceSheet';
import { SheetBackdrop, sheetStyles, useBackToClose } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { usePlaces } from '@/contexts/PlacesContext';

interface OpenOptions {
  /** La scheda arriva da una lista: mostra "Mostra sulla mappa". */
  fromList?: boolean;
}

/** Richiesta di centrare la mappa su un luogo ("Mostra sulla mappa" da una lista). */
export interface FocusRequest {
  id: number;
  /** Cambia a ogni richiesta, così due richieste sullo stesso luogo non si confondono. */
  nonce: number;
}

interface PlaceSheetContextType {
  openPlace: (id: number, options?: OpenOptions) => void;
  closePlace: () => void;
  focusRequest: FocusRequest | null;
  clearFocusRequest: () => void;
}

const PlaceSheetContext = createContext<PlaceSheetContextType | undefined>(undefined);

/**
 * Un'unica bottom sheet per la scheda luogo, montata nel layout radice così
 * resta sopra a qualunque schermata (mappa, liste, statistiche).
 */
export function PlaceSheetProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { placeById } = usePlaces();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetRef = useRef<BottomSheetModal>(null);
  const [current, setCurrent] = useState<{ id: number; fromList: boolean } | null>(null);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const clearFocusRequest = useCallback(() => setFocusRequest(null), []);

  // dismiss() su una sheet già chiusa blocca il present() successivo: si chiude solo se aperta
  const isOpen = useRef(false);

  const openPlace = useCallback((id: number, options?: OpenOptions) => {
    isOpen.current = true;
    setCurrent({ id, fromList: !!options?.fromList });
    sheetRef.current?.present();
  }, []);

  const closePlace = useCallback(() => {
    if (isOpen.current) sheetRef.current?.dismiss();
  }, []);
  useBackToClose(current !== null, closePlace);

  // Torna alla mappa già montata (niente nuova istanza) e chiedile di centrare il luogo
  const showOnMap = useCallback(() => {
    if (!current) return;
    if (isOpen.current) sheetRef.current?.dismiss();
    setFocusRequest({ id: current.id, nonce: Date.now() });
    if (router.canDismiss()) router.dismissAll();
  }, [current, router]);

  const value = useMemo(
    () => ({ openPlace, closePlace, focusRequest, clearFocusRequest }),
    [openPlace, closePlace, focusRequest, clearFocusRequest]
  );
  const place = current ? placeById(current.id) : undefined;

  return (
    <PlaceSheetContext.Provider value={value}>
      {children}
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        maxDynamicContentSize={height * 0.88}
        enablePanDownToClose
        // Il campo del risparmio non deve finire sotto la tastiera
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={SheetBackdrop}
        backgroundStyle={sheetStyles.background}
        handleIndicatorStyle={sheetStyles.handle}
        // La maniglia galleggia sul contenuto: la foto del luogo arriva fino al bordo alto
        handleStyle={styles.handle}
        onDismiss={() => {
          isOpen.current = false;
          setCurrent(null);
        }}
      >
        <BottomSheetScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + spacing.l }}>
          {place ? <PlaceSheet key={place.id} place={place} onShowOnMap={current?.fromList ? showOnMap : undefined} /> : null}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </PlaceSheetContext.Provider>
  );
}

const styles = StyleSheet.create({
  handle: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
  },
});

export function usePlaceSheet(): PlaceSheetContextType {
  const context = useContext(PlaceSheetContext);
  if (context === undefined) {
    throw new Error('usePlaceSheet must be used within a PlaceSheetProvider');
  }
  return context;
}
