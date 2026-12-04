import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useRouter } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceSheet } from '@/components/PlaceSheet';
import { SheetBackdrop, sheetStyles } from '@/components/ui';
import { spacing } from '@/constants/theme';
import { usePlaces } from '@/contexts/PlacesContext';

interface OpenOptions {
  /** La scheda arriva da una lista: mostra "Mostra sulla mappa". */
  fromList?: boolean;
}

interface PlaceSheetContextType {
  openPlace: (id: number, options?: OpenOptions) => void;
  closePlace: () => void;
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

  const openPlace = useCallback((id: number, options?: OpenOptions) => {
    setCurrent({ id, fromList: !!options?.fromList });
    sheetRef.current?.present();
  }, []);

  const closePlace = useCallback(() => sheetRef.current?.dismiss(), []);

  const showOnMap = useCallback(() => {
    if (!current) return;
    sheetRef.current?.dismiss();
    router.navigate({ pathname: '/(tabs)', params: { focusId: String(current.id) } });
  }, [current, router]);

  const value = useMemo(() => ({ openPlace, closePlace }), [openPlace, closePlace]);
  const place = current ? placeById(current.id) : undefined;

  return (
    <PlaceSheetContext.Provider value={value}>
      {children}
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        maxDynamicContentSize={height * 0.88}
        enablePanDownToClose
        backdropComponent={SheetBackdrop}
        backgroundStyle={sheetStyles.background}
        handleIndicatorStyle={sheetStyles.handle}
        onDismiss={() => setCurrent(null)}
      >
        <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.l }}>
          {place ? <PlaceSheet place={place} onShowOnMap={current?.fromList ? showOnMap : undefined} /> : null}
        </BottomSheetScrollView>
      </BottomSheetModal>
    </PlaceSheetContext.Provider>
  );
}

export function usePlaceSheet(): PlaceSheetContextType {
  const context = useContext(PlaceSheetContext);
  if (context === undefined) {
    throw new Error('usePlaceSheet must be used within a PlaceSheetProvider');
  }
  return context;
}
