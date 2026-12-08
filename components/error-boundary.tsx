import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, spacing, typography } from '@/constants/theme';
import { Button } from '@/components/ui';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

/** Ultima rete di sicurezza: mostra un messaggio e un pulsante per riprovare a renderizzare. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <View style={styles.container}>
        <Text style={styles.title} accessibilityRole="header">
          Qualcosa è andato storto
        </Text>
        <Text style={styles.subtitle}>Riprova; se il problema continua, riavvia l&apos;app.</Text>
        <Button label="Riprova" variant="outline" icon="refresh" onPress={() => this.setState({ error: null })} style={styles.button} />
        {__DEV__ ? <Text style={styles.errorText}>{this.state.error.toString()}</Text> : null}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.page,
    gap: spacing.s,
  },
  title: { ...typography.h2, color: colors.ink, textAlign: 'center' },
  subtitle: { ...typography.body, color: colors.ink2, textAlign: 'center' },
  button: { marginTop: spacing.m },
  errorText: { ...typography.caption, fontFamily: fonts.sans, color: colors.muted, marginTop: spacing.m, textAlign: 'center' },
});
