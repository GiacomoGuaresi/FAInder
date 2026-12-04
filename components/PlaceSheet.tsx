import DateTimePicker, { type DateTimePickerEvent, DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { AppText, Button, Chip, Label, Title } from '@/components/ui';
import { colors, spacing, statusColors } from '@/constants/theme';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatVisitDate, visitDateOrToday } from '@/lib/dates';
import { openDirections } from '@/lib/links';
import { decodeHtmlEntities } from '@/lib/text';
import { FaiPoint } from '@/lib/types';

interface PlaceSheetProps {
  place: FaiPoint;
  /** Mostrato quando la scheda è aperta da una lista: porta alla mappa centrata sul luogo. */
  onShowOnMap?: () => void;
}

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
  const { user, statusOf, toggleVisited, setVisitDate, toggleFavorite, toggleNotInterested } = usePlaces();
  const [showIosPicker, setShowIosPicker] = useState(false);

  const status = statusOf(place.id);
  const isVisited = user.visited.has(place.id);
  const isFavorite = user.favorites.has(place.id);
  const isNotInterested = user.notInterested.has(place.id);
  const visitDate = formatVisitDate(user.visited.get(place.id));
  const title = decodeHtmlEntities(place.title);
  const category = place.categories?.map(c => c.name).join(' · ');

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
      {place.description ? (
        <AppText variant="bodyLong" color={colors.ink}>
          {decodeHtmlEntities(place.description)}
        </AppText>
      ) : (
        <AppText variant="caption" color={colors.muted}>
          Nessuna descrizione disponibile
        </AppText>
      )}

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
        {isVisited ? (
          <Button label="Rimuovi dai visitati" variant="link" onPress={() => toggleVisited(place.id)} />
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
    marginTop: spacing.m,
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
