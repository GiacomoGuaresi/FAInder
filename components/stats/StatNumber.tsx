import { StyleSheet, View } from 'react-native';

import { AppText, Label } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

interface StatNumberProps {
  value: string | number;
  label: string;
}

/** Numero grande in serif 800 bianco con etichetta, per la fascia verde delle statistiche. */
export function StatNumber({ value, label }: StatNumberProps) {
  return (
    <View style={styles.container} accessibilityLabel={`${label}: ${value}`}>
      <AppText variant="number" color={colors.white}>
        {value}
      </AppText>
      <Label variant="labelSmall" color={colors.mutedDark}>
        {label}
      </Label>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.xs, minWidth: 90 },
});
