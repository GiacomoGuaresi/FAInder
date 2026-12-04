import { Pressable, type PressableProps, StyleSheet, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';

interface CardProps extends ViewProps {
  /** Se presente la card diventa toccabile. */
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Card bianca, raggio 4, bordo sottile: nessuna ombra (docs/DESIGN.md §5). */
export function Card({ onPress, accessibilityLabel, padded = true, style, children, ...rest }: CardProps) {
  const content = [styles.card, padded && styles.padded, style];
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [content, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={content}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.lineSoft,
  },
  padded: {
    padding: spacing.m,
  },
  pressed: {
    backgroundColor: colors.grey100,
  },
});
