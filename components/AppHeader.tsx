import { Image, type ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui';
import { colors, shadows, spacing, typography } from '@/constants/theme';

const logo: ImageSourcePropType = require('@/assets/images/LOGO.png');

interface AppHeaderProps {
  onMenuPress: () => void;
}

/**
 * Header bianco del sito con ombra leggera. Hamburger a sinistra, dal lato
 * da cui si apre il menu (pattern standard Android), poi logo e nome.
 */
export function AppHeader({ onMenuPress }: AppHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <IconButton icon="menu" accessibilityLabel="Apri il menu" onPress={onMenuPress} />
        <View style={styles.brand}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Text style={styles.title} accessibilityRole="header">
            FAInder
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.white,
    zIndex: 2,
    ...shadows.header,
  },
  bar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingLeft: spacing.s,
    paddingRight: spacing.m,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.s,
  },
  logo: {
    width: 36,
    height: 36,
    tintColor: colors.orange,
  },
  title: {
    ...typography.h3,
    color: colors.ink,
  },
});
