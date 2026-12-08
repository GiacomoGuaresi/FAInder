import { StyleSheet, Text, View } from 'react-native';

import { IconButton } from '@/components/ui';
import { colors, spacing, typography } from '@/constants/theme';

interface MapControlsProps {
  activeFilters: number;
  onFilterPress: () => void;
  onLocatePress: () => void;
  /** Spazio occupato dalla barra di navigazione di sistema. */
  bottomInset?: number;
}

/** Controlli flottanti della mappa: filtri (con badge) e posizione. */
export function MapControls({ activeFilters, onFilterPress, onLocatePress, bottomInset = 0 }: MapControlsProps) {
  return (
    <View style={[styles.controls, { bottom: spacing.l + bottomInset }]} pointerEvents="box-none">
      <View>
        <IconButton
          icon="options-outline"
          accessibilityLabel={activeFilters > 0 ? `Filtra per categoria, ${activeFilters} attivi` : 'Filtra per categoria'}
          floating
          color={activeFilters > 0 ? colors.orange : colors.ink}
          onPress={onFilterPress}
        />
        {activeFilters > 0 && (
          <View style={styles.badge} pointerEvents="none">
            <Text style={styles.badgeText}>{activeFilters}</Text>
          </View>
        )}
      </View>
      <IconButton icon="locate" accessibilityLabel="Vai alla mia posizione" floating onPress={onLocatePress} />
    </View>
  );
}

const styles = StyleSheet.create({
  controls: { position: 'absolute', bottom: spacing.l, right: spacing.m, gap: spacing.s + 4, alignItems: 'center' },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...typography.labelSmall, fontSize: 10, lineHeight: 12, color: colors.white },
});
