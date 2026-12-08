import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Title } from '@/components/ui';
import { spacing } from '@/constants/theme';

interface SectionProps {
  title: string;
  children: ReactNode;
}

/** Sezione editoriale: titolo serif centrato e contenuto sotto. */
export function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <Title variant="h2" accessibilityRole="header" style={styles.title}>
        {title}
      </Title>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.m },
  title: { textAlign: 'center' },
  body: { gap: spacing.m },
});
