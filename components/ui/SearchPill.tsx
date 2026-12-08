import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, type StyleProp, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';

import { colors, fonts, radius, shadows, spacing } from '@/constants/theme';

export interface SearchPillProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  /** Tap sul bottone verde con la lente (default: invio). */
  onSearchPress?: () => void;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Campo di ricerca a pillola del sito: bianco, 42 px, "×" per cancellare e
 * bottone circolare verde con lente bianca a destra.
 */
export function SearchPill({ value, onChangeText, onClear, onSearchPress, loading, style, ...rest }: SearchPillProps) {
  return (
    <View style={[styles.pill, style]}>
      <TextInput
        {...rest}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        style={styles.input}
      />
      {value.length > 0 ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Cancella ricerca" hitSlop={8} onPress={onClear} style={styles.clear}>
          <Ionicons name="close" size={18} color={colors.ink} />
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cerca"
        onPress={onSearchPress}
        disabled={loading}
        style={({ pressed }) => [styles.searchButton, pressed && styles.searchButtonPressed]}
      >
        <Ionicons name={loading ? 'ellipsis-horizontal' : 'search'} size={18} color={colors.white} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingLeft: spacing.m,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    ...shadows.header,
  },
  input: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
  },
  clear: {
    padding: spacing.xs,
    marginRight: spacing.xs,
  },
  // Il cerchio riempie tutta l'altezza della pillola, senza bordo bianco attorno
  searchButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonPressed: {
    opacity: 0.85,
  },
});
