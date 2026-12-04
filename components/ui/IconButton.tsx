import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { Pressable, type PressableProps, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { colors, shadows, touchTarget } from '@/constants/theme';

export interface IconButtonProps extends Omit<PressableProps, 'style'> {
  icon: ComponentProps<typeof Ionicons>['name'];
  /** Obbligatoria: il bottone non ha testo. */
  accessibilityLabel: string;
  size?: number;
  color?: string;
  /** Cerchio bianco con ombra, per i controlli flottanti sulla mappa. */
  floating?: boolean;
  /** Variante per sfondi scuri o verdi. */
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Pulsante icona circolare da 44 px, come quelli dell'header del sito. */
export function IconButton({ icon, size = 24, color, floating, light, style, ...rest }: IconButtonProps) {
  const tint = color ?? (light ? colors.white : colors.ink);
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={8}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        floating && styles.floating,
        pressed && (floating ? styles.pressedFloating : styles.pressed),
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={tint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: touchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floating: {
    backgroundColor: colors.white,
    ...shadows.float,
  },
  pressed: {
    backgroundColor: colors.grey100,
  },
  pressedFloating: {
    backgroundColor: colors.grey100,
  },
});
