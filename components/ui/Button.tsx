import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { ActivityIndicator, Pressable, type PressableProps, StyleSheet, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { colors, radius, spacing, touchTarget, typography } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'outline' | 'outlineLight' | 'link';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  icon?: ComponentProps<typeof Ionicons>['name'];
  loading?: boolean;
  /** Occupa tutta la larghezza disponibile. */
  block?: boolean;
  /** `small`: la CTA compatta dell'header del sito (testo 12 px, larghezza minima 160). */
  size?: 'default' | 'small';
  style?: StyleProp<ViewStyle>;
}

/**
 * Pulsante del sito FAI: 44 px, raggio 4, bordo 2 px, testo maiuscolo 800.
 * `primary` è la sola CTA piena ammessa per vista; le altre azioni usano `outline`.
 */
export function Button({ label, variant = 'primary', icon, loading, block, size = 'default', disabled, style, ...rest }: ButtonProps) {
  const palette = PALETTE[variant];
  const isLink = variant === 'link';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      hitSlop={isLink ? 8 : 0}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        isLink ? styles.link : styles.box,
        size === 'small' && !isLink && styles.small,
        { backgroundColor: pressed ? palette.pressedBackground : palette.background, borderColor: palette.border },
        block && styles.block,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {({ pressed }) => {
        const color = pressed ? palette.pressedText : palette.text;
        return loading ? (
          <ActivityIndicator color={color} />
        ) : (
          <View style={styles.content}>
            {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
            <Text style={[typography.button, size === 'small' && styles.smallText, { color }]}>{label}</Text>
            {isLink ? <Ionicons name="chevron-forward" size={14} color={color} /> : null}
          </View>
        );
      }}
    </Pressable>
  );
}

const PALETTE: Record<ButtonVariant, { background: string; border: string; text: string; pressedBackground: string; pressedText: string }> = {
  primary: {
    background: colors.orange,
    border: colors.orange,
    text: colors.white,
    pressedBackground: colors.white,
    pressedText: colors.orange,
  },
  outline: {
    background: 'transparent',
    border: colors.orange,
    text: colors.orange,
    pressedBackground: colors.orange,
    pressedText: colors.white,
  },
  outlineLight: {
    background: 'transparent',
    border: colors.white,
    text: colors.white,
    pressedBackground: colors.white,
    pressedText: colors.orange,
  },
  link: {
    background: 'transparent',
    border: 'transparent',
    text: colors.orange,
    pressedBackground: 'transparent',
    pressedText: colors.orangeSoft,
  },
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  box: {
    minHeight: touchTarget,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderWidth: 2,
    borderRadius: radius.sm,
  },
  link: {
    minHeight: touchTarget,
    paddingVertical: spacing.s,
  },
  block: {
    alignSelf: 'stretch',
  },
  small: {
    minWidth: 160,
    paddingHorizontal: 17.6,
  },
  smallText: {
    fontSize: 12,
    lineHeight: 14,
    letterSpacing: 0.48,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  disabled: {
    opacity: 0.5,
  },
});
