import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { Pressable, type PressableProps, StyleSheet, type StyleProp, Text, type ViewStyle } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';

export interface ChipProps extends Omit<PressableProps, 'style'> {
  label: string;
  selected?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Colore di testo e bordo quando selezionato (default arancio). */
  tint?: string;
  style?: StyleProp<ViewStyle>;
}

/** Chip con bordo 1 px e testo maiuscolo 500; selezionato = bordo e testo arancio. */
export function Chip({ label, selected, icon, tint = colors.orange, style, onPress, ...rest }: ChipProps) {
  const color = selected ? tint : colors.ink2;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      {...rest}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: selected ? tint : colors.line, backgroundColor: selected ? `${tint}14` : colors.white },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={14} color={color} /> : null}
      <Text style={[typography.chip, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: spacing.s,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  pressed: {
    opacity: 0.7,
  },
});
