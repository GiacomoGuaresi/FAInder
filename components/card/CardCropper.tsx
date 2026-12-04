import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { CARD_ASPECT, cropRectFor } from '@/lib/card';
import { ZoomableImage, type ZoomableImageHandle } from './ZoomableImage';

interface CardCropperProps {
  /** URI dell'immagine da ritagliare; `null` chiude il cropper. */
  sourceUri: string | null;
  onCancel: () => void;
  /** Riceve l'URI dell'immagine ritagliata (JPEG in cache, max 2000 px). */
  onDone: (uri: string) => void;
}

const MAX_WIDTH = 2000;

/**
 * Ritaglio manuale della tessera: l'immagine copre una cornice 86:54 e si
 * sposta/ingrandisce col pinch; "Conferma" ritaglia la parte visibile.
 */
export function CardCropper({ sourceUri, onCancel, onDone }: CardCropperProps) {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const zoomRef = useRef<ZoomableImageHandle>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const frameWidth = windowWidth - spacing.l * 2;
  const frame = { width: frameWidth, height: Math.round((frameWidth * CARD_ASPECT[1]) / CARD_ASPECT[0]) };

  useEffect(() => {
    if (!sourceUri) return;
    let cancelled = false;
    (async () => {
      try {
        const rendered = await ImageManipulator.manipulate(sourceUri).renderAsync();
        if (!cancelled) setSize({ width: rendered.width, height: rendered.height });
        rendered.release();
      } catch (err) {
        console.error('Error reading image:', err);
        if (!cancelled) setError('Impossibile leggere questa immagine.');
      }
    })();
    return () => {
      cancelled = true;
      setSize(null);
      setError(null);
      setSaving(false);
    };
  }, [sourceUri]);

  const confirm = async () => {
    if (!sourceUri || !size || saving) return;
    const transform = zoomRef.current?.getTransform() ?? { scale: 1, translateX: 0, translateY: 0 };
    const rect = cropRectFor(size, frame, transform);
    setSaving(true);
    try {
      const context = ImageManipulator.manipulate(sourceUri).crop(rect);
      if (rect.width > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
      const image = await context.renderAsync();
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
      image.release();
      onDone(result.uri);
    } catch (err) {
      console.error('Error cropping image:', err);
      setError('Ritaglio non riuscito. Riprova.');
      setSaving(false);
    }
  };

  return (
    <Modal visible={sourceUri !== null} animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <View style={[styles.container, { paddingTop: insets.top + spacing.s, paddingBottom: insets.bottom + spacing.m }]}>
        <View style={styles.header}>
          <IconButton icon="close" accessibilityLabel="Annulla ritaglio" light onPress={onCancel} />
          <Text style={styles.title}>Ritaglia la tessera</Text>
          <View style={styles.headerSpacer} />
        </View>
        <Text style={styles.hint}>Allarga con due dita e trascina finché la tessera riempie la cornice.</Text>
        <View style={styles.stage}>
          {sourceUri && size ? (
            <View style={styles.frameWrap}>
              <ZoomableImage ref={zoomRef} uri={sourceUri} image={size} frame={frame} mode="cover" />
            </View>
          ) : error ? (
            <Text style={styles.error}>{error}</Text>
          ) : (
            <ActivityIndicator color={colors.white} size="large" />
          )}
        </View>
        {error && size ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.footer}>
          <Button label="Annulla" variant="outlineLight" onPress={onCancel} />
          <Button label="Conferma" icon="checkmark" loading={saving} disabled={!size} onPress={confirm} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
    paddingHorizontal: spacing.l,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginLeft: -spacing.s,
  },
  headerSpacer: { width: 44 },
  title: { ...typography.h3, color: colors.white },
  hint: { ...typography.caption, color: colors.mutedDark, marginTop: spacing.s },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frameWrap: {
    borderRadius: radius.media,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.white,
  },
  error: { ...typography.body, color: colors.white, textAlign: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
