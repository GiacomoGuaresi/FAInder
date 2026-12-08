import { StyleSheet, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import { Title } from './Typography';

interface SectionGreenProps extends ViewProps {
  title?: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
}

/** Fascia istituzionale verde a tutta larghezza con titolo serif bianco centrato. */
export function SectionGreen({ title, subtitle, style, children, ...rest }: SectionGreenProps) {
  return (
    <View {...rest} style={[styles.section, style]}>
      {title ? (
        <Title variant="h1" color={colors.white} style={styles.title}>
          {title}
        </Title>
      ) : null}
      {subtitle ? (
        <Title variant="h3" color={colors.white} style={[styles.title, styles.subtitle]}>
          {subtitle}
        </Title>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: colors.green,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.l,
    alignItems: 'center',
    gap: spacing.m,
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    opacity: 0.85,
    marginTop: -spacing.s,
  },
});
