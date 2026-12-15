import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import DateTimePicker, { type DateTimePickerEvent, DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AmountField, AppText, Button, Chip, Label, Title } from '@/components/ui';
import { colors, spacing, statusColors } from '@/constants/theme';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatVisitDate, visitDateOrToday } from '@/lib/dates';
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

const STATUS_LABEL = {
  visited: 'Visitato',
  favorite: 'Preferito',
  notInterested: 'Non mi interessa',
} as const;

/**
 * Contenuto della scheda luogo: categoria, titolo serif, descrizione, una sola
 * CTA primaria (segna come visitato) e le azioni secondarie come chip e link.
 */
export function PlaceSheet({ place, onShowOnMap }: PlaceSheetProps) {
  const { user, statusOf, toggleVisited, setVisitDate, setVisitSaving, toggleFavorite, toggleNotInterested } = usePlaces();
  const [showIosPicker, setShowIosPicker] = useState(false);
  const [expanded, setExpanded] = useState(false);
  /** Testo del campo risparmio mentre lo si modifica; `null` = campo chiuso. */
  const [savingDraft, setSavingDraft] = useState<string | null>(null);
  const [savingInvalid, setSavingInvalid] = useState(false);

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

  return (
    <View style={styles.container}>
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

      {description ? (
        <View style={styles.description}>
          <AppText variant="bodyLong" color={colors.ink} numberOfLines={expanded || !isLong ? undefined : COLLAPSED_LINES}>
            {description}
          </AppText>
          {isLong ? (
            <Button label={expanded ? 'Mostra meno' : 'Leggi tutto'} variant="link" onPress={() => setExpanded(value => !value)} />
          ) : null}
        </View>
      ) : (
        <AppText variant="caption" color={colors.muted} style={styles.description}>
          Nessuna descrizione disponibile
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.s,
    paddingHorizontal: spacing.l,
    paddingTop: spacing.s,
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
