import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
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

  const wasVisible = useRef(false);

  useEffect(() => {
    if (visible) sheetRef.current?.present();
    else if (wasVisible.current) sheetRef.current?.dismiss();
    wasVisible.current = visible;
  }, [visible]);

  // Il tasto indietro segue lo stato reale della sheet (onChange), non solo la prop:
  // se le due cose si disallineano, indietro chiude comunque la sheet invece di uscire dall'app
  const [shown, setShown] = useState(false);
  const close = useCallback(() => {
    // Di norma chiude lo stato del genitore e l'effetto qui sopra chiude la sheet;
    // se la sheet è aperta ma lo stato dice già "chiusa", la chiude direttamente
    if (visible) onClose();
    else sheetRef.current?.dismiss();
  }, [visible, onClose]);
  const handleDismiss = useCallback(() => {
    setShown(false);
    onClose();
  }, [onClose]);

  useBackToClose(visible || shown, close);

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
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.m }]}>
        <Button label="Azzera" variant="link" disabled={selected.size === 0} onPress={onClear} />
        <Button label="Applica" onPress={() => sheetRef.current?.dismiss()} />
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.l, paddingTop: spacing.s, paddingBottom: spacing.m },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, paddingHorizontal: spacing.l, paddingBottom: spacing.m },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.l,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
