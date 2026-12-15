import DateTimePicker, { type DateTimePickerEvent, DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { BarRow, Section, StatNumber } from '@/components/stats';
import { AmountField, AppText, Button, Card, Label, Screen, SectionGreen, Skeleton, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useMembership } from '@/contexts/MembershipContext';
import { usePlaceSheet } from '@/contexts/PlaceSheetContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatDay, formatVisitDate } from '@/lib/dates';
import { balanceSentence, expiryText, membershipBalance, membershipPeriod, parseDay, toDay, visitsInPeriod } from '@/lib/membership';
import { euroInputValue, formatEuro, parseEuroInput } from '@/lib/money';
import { decodeHtmlEntities } from '@/lib/text';
import { openGoogleWallet } from '@/lib/wallet';

const DAY_MS = 24 * 60 * 60 * 1000;

/** "+12 €" per un bilancio positivo; il meno lo mette già formatEuro. */
const signedEuro = (cents: number): string => `${cents > 0 ? '+' : ''}${formatEuro(cents)}`;

/**
 * Scadenza e costo della tessera, con il prospetto di quanto si è risparmiato
 * nei 12 mesi di validità. La tessera vera resta in Google Wallet.
 */
export default function TesseraScreen() {
  const { membership, hydrating, setExpiry, setCostCents, clearMembership } = useMembership();
  const { visitedPlaces, placeById, hydrating: hydratingPlaces } = usePlaces();
  const { openPlace } = usePlaceSheet();
  const [showIosPicker, setShowIosPicker] = useState(false);
  /** Testo del costo mentre lo si scrive; `null` = il campo mostra il valore salvato. */
  const [costDraft, setCostDraft] = useState<string | null>(null);
  const [costInvalid, setCostInvalid] = useState(false);
  // La finestra non si ridimensiona con la tastiera (edge-to-edge): facciamo spazio a mano
  // e portiamo in vista i dati della tessera, altrimenti il campo del costo resta coperto
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const formY = useRef(0);
  /** La tastiera può aprirsi anche per la scheda luogo sopra questa pagina: lì non c'è nulla da spostare. */
  const costFocused = useRef(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', event => {
      if (costFocused.current) setKeyboardHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    if (keyboardHeight === 0) return;
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: formY.current, animated: true }));
    return () => cancelAnimationFrame(frame);
  }, [keyboardHeight]);

  const costText = costDraft ?? euroInputValue(membership.costCents);

  const now = useMemo(() => new Date(), []);
  const expiryDay = parseDay(membership.expiry);
  const period = useMemo(() => membershipPeriod(membership.expiry), [membership.expiry]);
  const balance = useMemo(() => membershipBalance(visitedPlaces, membership, now), [visitedPlaces, membership, now]);
  const periodVisits = useMemo(() => {
    if (!period) return [];
    // Le visite senza data valgono come fatte oggi: stanno in cima
    const time = (iso: string) => {
      const parsed = iso ? new Date(iso).getTime() : NaN;
      return Number.isNaN(parsed) ? now.getTime() : parsed;
    };
    return visitsInPeriod(visitedPlaces, period, now)
      .map(visit => ({ visit, point: placeById(visit.id) }))
      .filter(entry => !!entry.point)
      .sort((a, b) => time(b.visit.visitDate) - time(a.visit.visitDate));
  }, [visitedPlaces, period, placeById, now]);

  if (hydrating || hydratingPlaces) {
    return (
      <Screen style={styles.skeletons}>
        <Skeleton height={160} />
        <Skeleton height={24} width="50%" />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </Screen>
    );
  }

  const onExpiryPress = () => {
    const value = expiryDay ?? now;
    const onChange = (event: DateTimePickerEvent, date?: Date) => {
      if (event.type === 'set' && date) setExpiry(toDay(date));
    };
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value, mode: 'date', onChange });
    } else {
      setShowIosPicker(current => !current);
    }
  };

  const saveCost = () => {
    if (costDraft === null) return;
    const text = costDraft.trim();
    const cents = parseEuroInput(text);
    if (cents === null && text !== '' && !/^[0.,]+$/.test(text)) {
      setCostInvalid(true);
      return;
    }
    setCostCents(cents);
    setCostDraft(null);
  };

  const clearAll = () => {
    setCostDraft(null);
    setCostInvalid(false);
    clearMembership();
  };

  const hasData = !!membership.expiry || !!membership.costCents;
  const firstDay = period ? new Date(period.start.getTime() + DAY_MS) : null;

  return (
    <Screen>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, keyboardHeight > 0 && { paddingBottom: keyboardHeight + spacing.m }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {balance ? (
          <SectionGreen title="Il risparmio con la tessera">
            <View style={styles.numbers}>
              <StatNumber value={formatEuro(balance.savedCents)} label="Risparmiati" />
              {balance.costCents !== null ? <StatNumber value={formatEuro(balance.costCents)} label="Costo" /> : null}
              {balance.balanceCents !== null ? <StatNumber value={signedEuro(balance.balanceCents)} label="Bilancio" /> : null}
            </View>
            <AppText color={colors.white} style={styles.center}>
              {balanceSentence(balance, formatEuro)}
            </AppText>
          </SectionGreen>
        ) : (
          <SectionGreen title="La mia tessera" subtitle="Inserisci la scadenza e il costo: scoprirai se la tessera si è ripagata." />
        )}

        <View
          style={styles.body}
          onLayout={event => {
            formY.current = event.nativeEvent.layout.y;
          }}
        >
          <Section title="I dati della tessera">
            <View style={styles.field}>
              <Label variant="labelSmall">Scadenza</Label>
              <Card
                onPress={onExpiryPress}
                accessibilityLabel={expiryDay ? `Scadenza: ${formatDay(expiryDay)}. Tocca per cambiarla` : 'Imposta la scadenza della tessera'}
                style={styles.row}
              >
                <Ionicons name="calendar-outline" size={20} color={colors.ink2} />
                <AppText variant="bodyMedium" color={expiryDay ? colors.ink : colors.muted} style={styles.rowText}>
                  {expiryDay ? formatDay(expiryDay) : 'Scegli la data'}
                </AppText>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Card>
              {expiryDay ? (
                <AppText variant="caption" color={colors.muted}>
                  {expiryText(membership.expiry, now)}
                </AppText>
              ) : null}
              {showIosPicker && Platform.OS === 'ios' ? (
                <DateTimePicker
                  value={expiryDay ?? now}
                  mode="date"
                  display="inline"
                  accentColor={colors.orange}
                  onChange={(event, date) => {
                    setShowIosPicker(false);
                    if (event.type === 'set' && date) setExpiry(toDay(date));
                  }}
                />
              ) : null}
            </View>

            <View style={styles.field}>
              <Label variant="labelSmall">Costo annuale</Label>
              <AmountField
                value={costText}
                onChangeText={text => {
                  setCostDraft(text);
                  setCostInvalid(false);
                }}
                onFocus={() => {
                  costFocused.current = true;
                }}
                onBlur={() => {
                  costFocused.current = false;
                }}
                onEndEditing={saveCost}
                invalid={costInvalid}
                accessibilityLabel="Costo annuale della tessera, in euro"
              />
              <AppText variant="caption" color={costInvalid ? colors.orange : colors.muted}>
                {costInvalid ? 'Importo non valido: scrivi ad esempio 39 oppure 39,50.' : 'Quanto hai pagato l\'iscrizione di quest\'anno.'}
              </AppText>
            </View>
          </Section>

          {balance && balance.costCents !== null ? (
            <BarRow
              label="Verso il pareggio"
              value={balance.savedCents}
              max={balance.costCents}
              valueLabel={`${formatEuro(balance.savedCents)} di ${formatEuro(balance.costCents)}`}
            />
          ) : null}

          {period && firstDay ? (
            <Section title="Le visite con questa tessera">
              <AppText variant="caption" color={colors.muted} style={styles.center}>
                Dal {formatDay(firstDay)} al {formatDay(period.end)}
                {balance && balance.visitsWithoutAmount > 0
                  ? ` · ${balance.visitsWithoutAmount} ${balance.visitsWithoutAmount === 1 ? 'visita' : 'visite'} senza importo`
                  : ''}
              </AppText>
              {periodVisits.length === 0 ? (
                <AppText color={colors.muted} style={styles.center}>
                  Nessuna visita in questo periodo. Segna un luogo come visitato e annota quanto hai risparmiato.
                </AppText>
              ) : (
                periodVisits.map(({ visit, point }) => {
                  const title = decodeHtmlEntities(point!.title);
                  const amount = visit.savedCents ? formatEuro(visit.savedCents) : null;
                  return (
                    <Card
                      key={visit.id}
                      onPress={() => openPlace(visit.id, { fromList: true })}
                      accessibilityLabel={`${title}, ${amount ? `risparmiati ${amount}` : 'aggiungi il risparmio'}`}
                      style={styles.row}
                    >
                      <View style={styles.visitText}>
                        <Title variant="h3" numberOfLines={2}>
                          {title}
                        </Title>
                        <Label variant="labelSmall" color={colors.green}>
                          {formatVisitDate(visit.visitDate) ?? 'Senza data'}
                        </Label>
                      </View>
                      {amount ? (
                        <AppText variant="bodyMedium">{amount}</AppText>
                      ) : (
                        <Label variant="labelSmall" color={colors.orange}>
                          Aggiungi
                        </Label>
                      )}
                    </Card>
                  );
                })
              )}
            </Section>
          ) : null}

          <View style={styles.actions}>
            <Button
              label="Apri in Google Wallet"
              variant="outline"
              icon="wallet-outline"
              onPress={() => openGoogleWallet().catch(error => console.error('Error opening Google Wallet:', error))}
            />
            {hasData ? <Button label="Cancella i dati della tessera" variant="link" onPress={clearAll} /> : null}
          </View>

          <AppText variant="caption" color={colors.muted} style={styles.center}>
            Scadenza, costo e risparmi restano solo sul tuo telefono. Contano le visite dei 12 mesi di validità; quelle senza data valgono come fatte oggi.
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: spacing.xxl },
  skeletons: { padding: spacing.m, gap: spacing.m },
  numbers: { flexDirection: 'row', justifyContent: 'center', gap: spacing.l, flexWrap: 'wrap' },
  center: { textAlign: 'center' },
  body: { padding: spacing.m, gap: spacing.xl },
  field: { gap: spacing.s },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  rowText: { flex: 1 },
  visitText: { flex: 1, gap: spacing.xs },
  actions: { gap: spacing.xs, alignItems: 'flex-start' },
});
