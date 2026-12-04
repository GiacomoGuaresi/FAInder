import { Text, type TextProps } from 'react-native';

import { colors, typography } from '@/constants/theme';

type Variant = keyof typeof typography;

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
}

/** Testo con uno stile della scala tipografica (docs/DESIGN.md §3). */
export function AppText({ variant = 'body', color = colors.ink, style, ...rest }: AppTextProps) {
  return <Text {...rest} style={[typography[variant], { color }, style]} />;
}

/** Titolo serif: mai in maiuscolo. */
export function Title({ variant = 'h2', ...rest }: AppTextProps) {
  return <AppText variant={variant} {...rest} />;
}

/** Etichetta sans in maiuscolo 800 (categorie, stati, didascalie forti). */
export function Label({ variant = 'label', color = colors.muted, ...rest }: AppTextProps) {
  return <AppText variant={variant} color={color} {...rest} />;
}
