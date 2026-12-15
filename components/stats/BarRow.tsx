import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';

interface BarRowProps {
  label: string;
  value: number;
  /** Valore che corrisponde alla barra piena. */
  max: number;
  /** Unità al singolare e al plurale. */
  units?: [string, string];
  /** Testo del valore già pronto (es. un importo): sostituisce "N unità". */
  valueLabel?: string;
  icon?: ComponentProps<typeof Ionicons>['name'];
}

/** Riga con etichetta, valore e barra arancio da 4 px su grigio. */
export function BarRow({ label, value, max, units = ['visita', 'visite'], valueLabel, icon }: BarRowProps) {
  const text = valueLabel ?? `${value} ${value === 1 ? units[0] : units[1]}`;
  const ratio = max > 0 ? Math.min(value / max, 1) : 0;
  return (
    <View style={styles.row} accessibilityLabel={`${label}: ${text}`}>
      <View style={styles.header}>
        {icon ? <Ionicons name={icon} size={18} color={colors.ink2} /> : null}
        <AppText variant="bodyMedium" style={styles.label} numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="caption" color={colors.muted}>
          {text}
        </AppText>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${ratio * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.s },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  label: { flex: 1 },
  track: { height: 4, backgroundColor: colors.grey200, borderRadius: 2, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.orange },
});
