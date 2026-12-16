import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import DateTimePicker, { type DateTimePickerEvent, DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { PixelRatio, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AmountField, AppText, Button, Chip, Label, Title } from '@/components/ui';
import { colors, radius, spacing, statusColors } from '@/constants/theme';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatVisitDate, visitDateOrToday } from '@/lib/dates';
import { placeImageSource } from '@/lib/images';
import { openDirections } from '@/lib/links';
import { euroInputValue, formatEuro, parseEuroInput } from '@/lib/money';
import { decodeHtmlEntities } from '@/lib/text';
import { FaiPoint } from '@/lib/types';

interface PlaceSheetProps {
  place: FaiPoint;
  /** Mostrato quando la scheda è aperta da una lista: porta alla mappa centrata sul luogo. */
  onShowOnMap?: () => void;
}

/** Oltre questa lunghezza la descrizione parte compressa: le azioni devono restare a portata di pollice. */
const LONG_DESCRIPTION = 280;
const COLLAPSED_LINES = 5;
/** La maniglia della sheet sta sopra al contenuto: questo è lo spazio che occupa in alto. */
const HANDLE_SPACE = 24;
const PHOTO_HEIGHT = 220;

const STATUS_LABEL = {
  visited: 'Visitato',
  favorite: 'Preferito',
  notInterested: 'Non mi interessa',
} as const;

/**
 * Contenuto della scheda luogo: categoria, titolo serif, descrizione, una sola
 * CTA primaria (segna come visitato) e le azioni secondarie come chip e link.
 * Se il luogo ha una fotografia, sta in cima alla scheda, sopra al titolo, con il
 * credito del fotografo; tutto il resto resta su fondo chiaro.
 */
export function PlaceSheet({ place, onShowOnMap }: PlaceSheetProps) {
  const { user, statusOf, toggleVisited, setVisitDate, setVisitSaving, toggleFavorite, toggleNotInterested } = usePlaces();
  const [showIosPicker, setShowIosPicker] = useState(false);
  const [expanded, setExpanded] = useState(false);
  /** Testo del campo risparmio mentre lo si modifica; `null` = campo chiuso. */
  const [savingDraft, setSavingDraft] = useState<string | null>(null);
  const [savingInvalid, setSavingInvalid] = useState(false);
  /** Foto non scaricabile (niente rete, file sparito): si torna alla scheda senza foto. */
  const [photoFailed, setPhotoFailed] = useState(false);
  const { width } = useWindowDimensions();

  const status = statusOf(place.id);
  const isVisited = user.visited.has(place.id);
  const isFavorite = user.favorites.has(place.id);
  const isNotInterested = user.notInterested.has(place.id);
  const visitDate = formatVisitDate(user.visited.get(place.id));
  const savedCents = user.savings.get(place.id);
  const title = decodeHtmlEntities(place.title);
  const category = place.categories?.map(c => c.name).join(' · ');
  const description = place.description ? decodeHtmlEntities(place.description).trim() : '';
  const isLong = description.length > LONG_DESCRIPTION;
  // Mentre si scrive il risparmio la foto si toglie: con la foto la scheda è già alta
  // al massimo e non potrebbe salire sopra la tastiera, che coprirebbe il campo
  const photo = place.image && !photoFailed && savingDraft === null ? place.image : undefined;

  const onVisitedPress = () => {
    if (!isVisited) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      toggleVisited(place.id);
      return;
    }
    // Già visitato: tap = cambia data
    const value = visitDateOrToday(user.visited.get(place.id));
    const onChange = (event: DateTimePickerEvent, date?: Date) => {
      setShowIosPicker(false);
      if (event.type === 'set' && date) setVisitDate(place.id, date);
    };
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value, mode: 'date', maximumDate: new Date(), onChange });
    } else {
      setShowIosPicker(current => !current);
    }
  };

  const saveSaving = () => {
    const text = (savingDraft ?? '').trim();
    const cents = parseEuroInput(text);
    // Campo vuoto (o zero) = togli l'importo; testo non leggibile = resta aperto con l'errore
    if (cents === null && text !== '' && !/^[0.,]+$/.test(text)) {
      setSavingInvalid(true);
      return;
    }
    setVisitSaving(place.id, cents);
    setSavingDraft(null);
    setSavingInvalid(false);
  };

  const heading = (
    <>
      {category ? <Label variant="labelSmall" color={colors.orange}>{category}</Label> : null}
      <Title variant="h1" accessibilityRole="header">
        {title}
      </Title>
      {status !== 'none' ? (
        <Label variant="labelSmall" color={statusColors[status]}>
          {STATUS_LABEL[status]}
          {status === 'visited' && visitDate ? ` il ${visitDate}` : ''}
        </Label>
      ) : null}
    </>
  );

  const descriptionText = description ? (
    <>
      <AppText variant="bodyLong" color={colors.ink} numberOfLines={expanded || !isLong ? undefined : COLLAPSED_LINES}>
        {description}
      </AppText>
      {isLong ? (
        <Button label={expanded ? 'Mostra meno' : 'Leggi tutto'} variant="link" onPress={() => setExpanded(value => !value)} />
      ) : null}
    </>
  ) : null;

  return (
    <View>
      {photo ? (
        <View style={styles.photo}>
          <Image
            source={placeImageSource(photo, width * PixelRatio.get())}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={300}
            cachePolicy="disk"
            onError={() => setPhotoFailed(true)}
            accessible={false}
          />
          {photo.credit ? (
            <Pressable
              style={styles.credit}
              disabled={!photo.page}
              accessibilityRole={photo.page ? 'link' : 'text'}
              accessibilityLabel={`Foto: ${photo.credit}`}
              accessibilityHint={photo.page ? 'Apre la pagina della foto con autore e licenza' : undefined}
              hitSlop={12}
              onPress={() => (photo.page ? WebBrowser.openBrowserAsync(photo.page).catch(() => {}) : undefined)}
            >
              <AppText variant="caption" color={colors.white} numberOfLines={1}>
                {photo.credit}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <View style={[styles.head, photo ? styles.headUnderPhoto : null]}>{heading}</View>

      <View style={styles.body}>
        <View style={styles.actions}>
          <Button
            label={isVisited ? (visitDate ? `Visitato il ${visitDate}` : 'Visitato · aggiungi data') : 'Segna come visitato'}
            icon={isVisited ? 'calendar-outline' : 'checkmark-circle-outline'}
            variant={isVisited ? 'outline' : 'primary'}
            block
            onPress={onVisitedPress}
            accessibilityHint={isVisited ? 'Cambia la data della visita' : undefined}
          />
          {showIosPicker && Platform.OS === 'ios' ? (
            <DateTimePicker
              value={visitDateOrToday(user.visited.get(place.id))}
              mode="date"
              display="inline"
              maximumDate={new Date()}
              accentColor={colors.orange}
              onChange={(event, date) => {
                setShowIosPicker(false);
                if (event.type === 'set' && date) setVisitDate(place.id, date);
              }}
            />
          ) : null}
          {isVisited && savingDraft !== null ? (
            <View style={styles.saving}>
              <View style={styles.savingRow}>
                <AmountField
                  InputComponent={BottomSheetTextInput}
                  value={savingDraft}
                  onChangeText={text => {
                    setSavingDraft(text);
                    setSavingInvalid(false);
                  }}
                  onSubmitEditing={saveSaving}
                  invalid={savingInvalid}
                  autoFocus
                  accessibilityLabel="Quanto hai risparmiato con la tessera, in euro"
                  style={styles.savingField}
                />
                <Button label="Salva" variant="link" onPress={saveSaving} />
              </View>
              <AppText variant="caption" color={savingInvalid ? colors.orange : colors.muted}>
                {savingInvalid
                  ? 'Importo non valido: scrivi ad esempio 12 oppure 12,50.'
                  : 'Quanto hai risparmiato con la tessera in questa visita. Lascia vuoto per togliere l\'importo.'}
              </AppText>
            </View>
          ) : null}
          {isVisited ? (
            <View style={styles.links}>
              {savingDraft === null ? (
                <Button
                  label={savedCents ? `Risparmiati ${formatEuro(savedCents)}` : 'Aggiungi risparmio'}
                  variant="link"
                  accessibilityHint={savedCents ? 'Modifica il risparmio di questa visita' : 'Annota quanto hai risparmiato con la tessera'}
                  onPress={() => setSavingDraft(euroInputValue(savedCents))}
                />
              ) : null}
              <Button label="Rimuovi dai visitati" variant="link" onPress={() => toggleVisited(place.id)} />
            </View>
          ) : null}
          <View style={styles.chips}>
            <Chip label="Preferito" icon={isFavorite ? 'star' : 'star-outline'} selected={isFavorite} onPress={() => toggleFavorite(place.id)} />
            <Chip
              label="Non mi interessa"
              icon={isNotInterested ? 'eye-off' : 'eye-off-outline'}
              selected={isNotInterested}
              tint={colors.muted}
              onPress={() => toggleNotInterested(place.id)}
            />
          </View>
          <View style={styles.links}>
            <Button label="Pagina FAI" variant="link" onPress={() => WebBrowser.openBrowserAsync(place.url).catch(() => {})} />
            <Button label="Indicazioni" variant="link" onPress={() => openDirections(place.lat, place.lng, title).catch(() => {})} />
            {onShowOnMap ? <Button label="Mostra sulla mappa" variant="link" onPress={onShowOnMap} /> : null}
          </View>
        </View>


        {descriptionText ? (
          <View style={styles.description}>{descriptionText}</View>
        ) : (
          <AppText variant="caption" color={colors.muted} style={styles.description}>
            Nessuna descrizione disponibile
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    gap: spacing.s,
    paddingHorizontal: spacing.l,
    paddingTop: HANDLE_SPACE + spacing.s,
  },
  headUnderPhoto: {
    paddingTop: spacing.m,
  },
  photo: {
    height: PHOTO_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
    // Fondo neutro mentre la foto si carica
    backgroundColor: colors.grey200,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    overflow: 'hidden',
  },
  /** Credito in basso a sinistra, bianco su velo scuro (docs/DESIGN.md §8). */
  credit: {
    maxWidth: '100%',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.l,
    backgroundColor: colors.overlay,
  },
  body: {
    gap: spacing.s,
    paddingHorizontal: spacing.l,
  },
  actions: {
    gap: spacing.s,
    marginTop: spacing.s,
  },
  description: {
    marginTop: spacing.m,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
  saving: {
    gap: spacing.xs,
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
  },
  savingField: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.s,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: spacing.m,
  },
});
