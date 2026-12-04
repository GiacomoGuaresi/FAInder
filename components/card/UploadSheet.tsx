import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { type ComponentProps, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, SheetBackdrop, sheetStyles, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

export type UploadSource = 'camera' | 'library' | 'pdf';

interface UploadSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: UploadSource) => void;
}

const OPTIONS: { source: UploadSource; icon: ComponentProps<typeof Ionicons>['name']; label: string; hint: string }[] = [
  { source: 'camera', icon: 'camera-outline', label: 'Scatta una foto', hint: 'Poi la ritagli sulla tessera' },
  { source: 'library', icon: 'images-outline', label: 'Dalla galleria', hint: 'Una foto o uno screenshot' },
  { source: 'pdf', icon: 'document-outline', label: 'File PDF', hint: 'La tessera digitale ricevuta dal FAI' },
];

/** Scelta della sorgente per caricare la tessera. */
export function UploadSheet({ visible, onClose, onSelect }: UploadSheetProps) {
  const sheetRef = useRef<BottomSheetModal>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [visible]);

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      backdropComponent={SheetBackdrop}
      backgroundStyle={sheetStyles.background}
      handleIndicatorStyle={sheetStyles.handle}
      onDismiss={onClose}
    >
      <BottomSheetView style={[styles.content, { paddingBottom: insets.bottom + spacing.l }]}>
        <Title variant="h2" accessibilityRole="header">
          Carica la tessera
        </Title>
        {OPTIONS.map(option => (
          <Pressable
            key={option.source}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityHint={option.hint}
            onPress={() => {
              sheetRef.current?.dismiss();
              onSelect(option.source);
            }}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.iconCircle}>
              <Ionicons name={option.icon} size={22} color={colors.white} />
            </View>
            <View style={styles.rowText}>
              <AppText variant="bodyMedium">{option.label}</AppText>
              <AppText variant="caption" color={colors.muted}>
                {option.hint}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        ))}
      </BottomSheetView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.l, paddingTop: spacing.s, gap: spacing.s },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 64,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  pressed: { backgroundColor: colors.grey100 },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1, gap: 2 },
});
