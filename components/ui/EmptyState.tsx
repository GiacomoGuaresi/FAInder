import { Ionicons } from '@expo/vector-icons';
import { type ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import { Button, type ButtonProps } from './Button';
import { AppText, Title } from './Typography';

interface EmptyStateProps {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle?: string;
  action?: Pick<ButtonProps, 'label' | 'onPress' | 'variant' | 'icon'>;
}

/** Stato vuoto editoriale: icona lineare, titolo serif, testo e una sola azione. */
export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={32} color={colors.white} />
      </View>
      <Title variant="h2" style={styles.center}>
        {title}
      </Title>
      {subtitle ? (
        <AppText color={colors.muted} style={styles.center}>
          {subtitle}
        </AppText>
      ) : null}
      {action ? <Button variant="outline" {...action} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.m,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.s,
  },
  center: {
    textAlign: 'center',
  },
  action: {
    marginTop: spacing.s,
  },
});
