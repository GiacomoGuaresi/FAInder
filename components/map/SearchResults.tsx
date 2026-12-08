import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Label, Title } from '@/components/ui';
import { colors, radius, shadows, spacing } from '@/constants/theme';
import { decodeHtmlEntities } from '@/lib/text';
import { FaiPoint } from '@/lib/types';

interface SearchResultsProps {
  query: string;
  places: FaiPoint[];
  addressLoading?: boolean;
  onPlacePress: (place: FaiPoint) => void;
  onAddressPress: () => void;
}

/** Pannello bianco sotto la pillola: luoghi trovati per nome e, in fondo, la ricerca come indirizzo. */
export function SearchResults({ query, places, addressLoading, onPlacePress, onAddressPress }: SearchResultsProps) {
  return (
    <View style={styles.panel}>
      {places.map(place => (
        <Pressable
          key={place.id}
          accessibilityRole="button"
          accessibilityLabel={decodeHtmlEntities(place.title)}
          onPress={() => onPlacePress(place)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.rowText}>
            <Title variant="h3" numberOfLines={1}>
              {decodeHtmlEntities(place.title)}
            </Title>
            {place.categories?.[0] ? <Label variant="labelSmall">{place.categories[0].name}</Label> : null}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ))}
      {places.length === 0 ? (
        <View style={styles.row}>
          <AppText color={colors.muted}>Nessun luogo FAI con questo nome</AppText>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cerca ${query} come indirizzo`}
        onPress={onAddressPress}
        disabled={addressLoading}
        style={({ pressed }) => [styles.row, styles.addressRow, pressed && styles.pressed]}
      >
        <Ionicons name={addressLoading ? 'ellipsis-horizontal' : 'navigate-outline'} size={18} color={colors.orange} />
        <Label variant="labelSmall" color={colors.orange} numberOfLines={1} style={styles.addressLabel}>
          Cerca «{query}» come indirizzo
        </Label>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    marginTop: spacing.s,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    overflow: 'hidden',
    ...shadows.float,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
    minHeight: 56,
    paddingHorizontal: spacing.m,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.lineSoft,
  },
  rowText: { flex: 1, gap: 2 },
  pressed: { backgroundColor: colors.grey100 },
  addressRow: { borderBottomWidth: 0, backgroundColor: colors.grey100 },
  addressLabel: { flex: 1 },
});
