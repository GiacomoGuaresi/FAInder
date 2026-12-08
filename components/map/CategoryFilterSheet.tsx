import { BottomSheetFooter, type BottomSheetFooterProps, BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, SheetBackdrop, sheetStyles, Title, useBackToClose } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { Category, CategoryId } from '@/lib/types';

interface CategoryFilterSheetProps {
  visible: boolean;
  categories: Category[];
  selected: Set<CategoryId>;
  onToggle: (id: CategoryId) => void;
  onClear: () => void;
  onClose: () => void;
}

/** Filtro per categoria della mappa, come bottom sheet: chip in griglia, "Azzera" e "Applica". */
export function CategoryFilterSheet({ visible, categories, selected, onToggle, onClear, onClose }: CategoryFilterSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();

  // Stato reale della sheet, aggiornato da onChange/onDismiss. Serve a non chiamare
  // dismiss() su una sheet già chiusa (per esempio trascinata giù): quella seconda
  // chiamata lascia il modal in uno stato in cui il present() successivo non apre più
  const shown = useRef(false);
  const [isShown, setIsShown] = useState(false);
  const setShown = useCallback((value: boolean) => {
    shown.current = value;
    setIsShown(value);
  }, []);

  useEffect(() => {
    if (visible && !shown.current) sheetRef.current?.present();
    else if (!visible && shown.current) sheetRef.current?.dismiss();
  }, [visible]);

  const handleDismiss = useCallback(() => {
    setShown(false);
    onClose();
  }, [setShown, onClose]);

  // Indietro chiude la sheet finché è aperta, anche se lo stato del genitore si fosse disallineato
  const close = useCallback(() => {
    if (shown.current) sheetRef.current?.dismiss();
    else onClose();
  }, [onClose]);
  useBackToClose(visible || isShown, close);

  // Footer agganciato al fondo visibile della sheet: con la sheet al 60% resta a vista
  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props}>
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.m }]}>
          <Button label="Azzera" variant="link" disabled={selected.size === 0} onPress={onClear} />
          <Button label="Applica" onPress={() => sheetRef.current?.dismiss()} />
        </View>
      </BottomSheetFooter>
    ),
    [insets.bottom, selected.size, onClear]
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={['60%', '90%']}
      // Con snapPoints fissi il dimensionamento dinamico (default in v5) aggiunge un punto alto ~0 e la sheet non si vede
      enableDynamicSizing={false}
      enablePanDownToClose
      backdropComponent={SheetBackdrop}
      backgroundStyle={sheetStyles.background}
      handleIndicatorStyle={sheetStyles.handle}
      onChange={index => setShown(index >= 0)}
      footerComponent={renderFooter}
      onDismiss={handleDismiss}
    >
      <View style={styles.header}>
        <Title variant="h2" accessibilityRole="header">
          Filtra per categoria
        </Title>
      </View>
      <BottomSheetScrollView contentContainerStyle={styles.chips}>
        {categories.map(category => (
          <Chip key={String(category.id)} label={category.name} selected={selected.has(category.id)} onPress={() => onToggle(category.id)} />
        ))}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.l, paddingTop: spacing.s, paddingBottom: spacing.m },
  // Spazio in fondo per non finire sotto il footer
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, paddingHorizontal: spacing.l, paddingBottom: 120 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    backgroundColor: colors.page,
  },
});
