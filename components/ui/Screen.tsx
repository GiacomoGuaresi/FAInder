import { StyleSheet, type StyleProp, View, type ViewProps, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { colors } from '@/constants/theme';

interface ScreenProps extends ViewProps {
  /** Lati su cui applicare la safe area (default: nessuno, ci pensa l'header). */
  edges?: Edge[];
  background?: string;
  style?: StyleProp<ViewStyle>;
}

/** Contenitore di schermata con sfondo pagina e safe area opzionale. */
export function Screen({ edges = [], background = colors.page, style, children, ...rest }: ScreenProps) {
  if (edges.length > 0) {
    return (
      <SafeAreaView edges={edges} {...rest} style={[styles.screen, { backgroundColor: background }, style]}>
        {children}
      </SafeAreaView>
    );
  }
  return (
    <View {...rest} style={[styles.screen, { backgroundColor: background }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
