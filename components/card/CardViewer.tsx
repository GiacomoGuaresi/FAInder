import { useKeepAwake } from 'expo-keep-awake';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { ZoomableImage } from './ZoomableImage';

interface CardViewerProps {
  uri: string | null;
  image: { width: number; height: number } | null;
  onClose: () => void;
}

/** Tessera a schermo intero su nero: pinch-zoom, doppio tap, schermo sempre acceso. */
export function CardViewer({ uri, image, onClose }: CardViewerProps) {
  const visible = uri !== null && image !== null;
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {visible ? <ViewerContent uri={uri} image={image} onClose={onClose} /> : null}
    </Modal>
  );
}

function ViewerContent({ uri, image, onClose }: { uri: string; image: { width: number; height: number }; onClose: () => void }) {
  useKeepAwake();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.container}>
      <ZoomableImage uri={uri} image={image} frame={{ width, height }} mode="contain" />
      <View style={[styles.close, { top: insets.top + spacing.s }]}>
        <IconButton icon="close" accessibilityLabel="Chiudi" light onPress={onClose} style={styles.closeButton} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  close: { position: 'absolute', right: spacing.m },
  closeButton: { backgroundColor: colors.overlay },
});
