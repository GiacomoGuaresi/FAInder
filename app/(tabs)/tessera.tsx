import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Image, useImage } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { CardCropper, CardViewer, UploadSheet, type UploadSource } from '@/components/card';
import { AppText, Button, EmptyState, Label, Screen, Skeleton, Title } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { CARD_ASPECT, CardRecord } from '@/lib/card';
import { cardUri, loadCard, removeCard, saveCard } from '@/lib/cardStorage';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };

export default function TesseraScreen() {
  const [card, setCard] = useState<CardRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);

  const uri = card ? cardUri(card) : null;
  const imageUri = card?.kind === 'image' ? uri : null;
  const image = useImage(imageUri ?? '', { onError: () => {} });
  const imageSize = image ? { width: image.width, height: image.height } : null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = await loadCard();
        if (!cancelled) setCard(stored);
      } catch (error) {
        console.error('Error loading card:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fail = (message: string) => Alert.alert('Tessera', message);

  const pick = async (source: UploadSource) => {
    try {
      if (source === 'pdf') {
        const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
        const asset = result.canceled ? null : result.assets?.[0];
        if (asset) setCard(await saveCard(asset.uri, 'application/pdf'));
        return;
      }
      if (source === 'camera') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) return fail('Serve il permesso della fotocamera per fotografare la tessera.');
      }
      const result = source === 'camera' ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS) : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      const asset = result.canceled ? null : result.assets[0];
      if (asset) setCropSource(asset.uri);
    } catch (error) {
      console.error('Error picking card:', error);
      fail('Impossibile caricare il file. Riprova.');
    }
  };

  const onCropped = async (croppedUri: string) => {
    setCropSource(null);
    try {
      setCard(await saveCard(croppedUri, 'image/jpeg'));
    } catch (error) {
      console.error('Error saving card:', error);
      fail('Impossibile salvare la tessera. Riprova.');
    }
  };

  const open = async () => {
    if (!card || !uri) return;
    if (card.kind === 'image') {
      setViewerOpen(true);
      return;
    }
    try {
      await new File(uri).preview({ title: 'Tessera FAI', mimeType: 'application/pdf' });
    } catch (error) {
      console.error('Error previewing PDF:', error);
      fail('Nessuna app disponibile per aprire il PDF.');
    }
  };

  const remove = () => {
    Alert.alert('Rimuovere la tessera?', 'Il file verrà cancellato da questo dispositivo.', [
      { text: 'Annulla', style: 'cancel' },
      {
        text: 'Rimuovi',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeCard(card);
            setCard(null);
          } catch (error) {
            console.error('Error removing card:', error);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <Screen style={styles.loading}>
        <Skeleton height={220} />
        <Skeleton height={44} width="60%" />
      </Screen>
    );
  }

  return (
    <Screen>
      {card && uri ? (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.band}>
            {card.kind === 'image' ? (
              <Image source={{ uri }} style={styles.cardImage} contentFit="cover" accessibilityLabel="La tua tessera FAI" accessibilityIgnoresInvertColors />
            ) : (
              <View style={styles.pdfCard} accessibilityLabel="Tessera FAI in PDF">
                <Ionicons name="document-text-outline" size={48} color={colors.white} />
                <Label color={colors.white}>Tessera in PDF</Label>
              </View>
            )}
          </View>
          <Title variant="h2">La tua tessera FAI</Title>
          <AppText color={colors.ink2}>Mostrala all&apos;ingresso dei beni: resta salvata solo su questo telefono.</AppText>
          <Button label="Apri a schermo intero" icon="expand-outline" block onPress={open} />
          <View style={styles.row}>
            {card.kind === 'image' ? <Button label="Ritaglia" variant="outline" icon="crop-outline" onPress={() => setCropSource(uri)} /> : null}
            <Button label="Sostituisci" variant="outline" icon="swap-horizontal-outline" onPress={() => setUploadOpen(true)} />
          </View>
          <Button label="Rimuovi la tessera" variant="link" onPress={remove} style={styles.remove} />
        </ScrollView>
      ) : (
        <EmptyState
          icon="card-outline"
          title="Nessuna tessera salvata"
          subtitle="Carica la foto o il PDF della tessera FAI per averla sempre con te, anche senza rete."
          action={{ label: 'Carica la tessera', icon: 'cloud-upload-outline', variant: 'primary', onPress: () => setUploadOpen(true) }}
        />
      )}

      <UploadSheet visible={uploadOpen} onClose={() => setUploadOpen(false)} onSelect={pick} />
      <CardCropper sourceUri={cropSource} onCancel={() => setCropSource(null)} onDone={onCropped} />
      <CardViewer uri={viewerOpen ? imageUri : null} image={imageSize} onClose={() => setViewerOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { padding: spacing.m, gap: spacing.m },
  content: { padding: spacing.m, gap: spacing.m },
  band: {
    backgroundColor: colors.grey100,
    borderRadius: radius.sm,
    padding: spacing.l,
    alignItems: 'center',
  },
  cardImage: {
    width: '100%',
    aspectRatio: CARD_ASPECT[0] / CARD_ASPECT[1],
    borderRadius: radius.media,
    backgroundColor: colors.white,
  },
  pdfCard: {
    width: '100%',
    aspectRatio: CARD_ASPECT[0] / CARD_ASPECT[1],
    borderRadius: radius.media,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.s,
  },
  row: { flexDirection: 'row', gap: spacing.s, flexWrap: 'wrap' },
  remove: { alignSelf: 'center' },
});
