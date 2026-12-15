import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { BarRow, Section, StatNumber } from '@/components/stats';
import { AppText, Button, Card, Chip, EmptyState, Label, Screen, SectionGreen, Skeleton, Title } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useCategoryContext } from '@/contexts/CategoryContext';
import { usePlaceSheet } from '@/contexts/PlaceSheetContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatVisitDate } from '@/lib/dates';
import { filterVisiblePoints } from '@/lib/filters';
import { formatEuro } from '@/lib/money';
import {
  computeCategoryStats,
  computeSeasonStats,
  countVisitsByYear,
  formatShare,
  filterVisibleIds,
  filterVisibleVisits,
  recentVisits,
  savingsByYear,
  type Season,
  topCategories,
  totalSavings,
  visitedShare,
  visitYear,
  yearsWithVisits,
} from '@/lib/stats';
import { decodeHtmlEntities } from '@/lib/text';

const SEASONS: { name: Season; icon: 'flower-outline' | 'sunny-outline' | 'leaf-outline' | 'snow-outline' }[] = [
  { name: 'Primavera', icon: 'flower-outline' },
  { name: 'Estate', icon: 'sunny-outline' },
  { name: 'Autunno', icon: 'leaf-outline' },
  { name: 'Inverno', icon: 'snow-outline' },
];

export default function StatisticheScreen() {
  const { places, hydrating, visitedPlaces, user } = usePlaces();
  const { hiddenCategories } = useCategoryContext();
  const { openPlace } = usePlaceSheet();
  const router = useRouter();
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  const now = useMemo(() => new Date(), []);
  const visiblePoints = useMemo(() => filterVisiblePoints(places, hiddenCategories), [places, hiddenCategories]);
  const visits = useMemo(() => filterVisibleVisits(visitedPlaces, places, hiddenCategories), [visitedPlaces, places, hiddenCategories]);
  const favorites = useMemo(() => filterVisibleIds(user.favorites, places, hiddenCategories), [user.favorites, places, hiddenCategories]);

  const visitsByYear = useMemo(() => countVisitsByYear(visits, now), [visits, now]);
  const years = useMemo(() => yearsWithVisits(visitsByYear), [visitsByYear]);
  const yearVisits = useMemo(
    () => (selectedYear === null ? visits : visits.filter(visit => visitYear(visit, now) === selectedYear)),
    [visits, selectedYear, now]
  );
  const categories = useMemo(
    () => topCategories(computeCategoryStats(visiblePoints, yearVisits, favorites, user.notInterested), 5).filter(([, s]) => s.visited > 0),
    [visiblePoints, yearVisits, favorites, user.notInterested]
  );
  const seasons = useMemo(() => computeSeasonStats(yearVisits, now), [yearVisits, now]);
  const saved = useMemo(() => totalSavings(yearVisits), [yearVisits]);
  const savedVisits = useMemo(() => yearVisits.filter(visit => visit.savedCents).length, [yearVisits]);
  const savedByYear = useMemo(() => savingsByYear(visits, now), [visits, now]);
  const savingYears = useMemo(() => yearsWithVisits(savedByYear), [savedByYear]);
  const recent = useMemo(() => recentVisits(yearVisits, places, 5), [yearVisits, places]);

  if (hydrating) {
    return (
      <Screen style={styles.skeletons}>
        <Skeleton height={160} />
        <Skeleton height={24} width="50%" />
        <Skeleton height={14} />
        <Skeleton height={14} />
      </Screen>
    );
  }

  if (visits.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="stats-chart-outline"
          title="Il diario è ancora vuoto"
          subtitle="Segna i luoghi che hai visitato: qui vedrai categorie, stagioni e anni delle tue visite."
          action={{ label: 'Vai alla mappa', icon: 'map-outline', onPress: () => router.navigate('/') }}
        />
      </Screen>
    );
  }

  const maxCategory = categories[0]?.[1].visited ?? 0;
  const maxSeason = Math.max(...SEASONS.map(season => seasons[season.name]));
  const maxYear = Math.max(...years.map(year => visitsByYear[year]));
  const maxSavingYear = Math.max(0, ...savingYears.map(year => savedByYear[year]));

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionGreen title="Il tuo diario FAI">
          <View style={styles.numbers}>
            <StatNumber value={visits.length} label="Visitati" />
            <StatNumber value={favorites.size} label="Preferiti" />
            <StatNumber value={formatShare(visitedShare(visits.length, visiblePoints.length))} label="dei beni" />
          </View>
        </SectionGreen>

        <View style={styles.body}>
          {years.length > 1 ? (
            <View style={styles.years} accessibilityRole="tablist">
              <Chip label="Tutti gli anni" selected={selectedYear === null} onPress={() => setSelectedYear(null)} />
              {years.map(year => (
                <Chip key={year} label={String(year)} selected={selectedYear === year} onPress={() => setSelectedYear(year)} />
              ))}
            </View>
          ) : null}

          {categories.length > 0 ? (
            <Section title="Le categorie che visiti di più">
              {categories.map(([name, stats]) => (
                <BarRow key={name} label={name} value={stats.visited} max={maxCategory} />
              ))}
            </Section>
          ) : null}

          <Section title="Le tue stagioni">
            {SEASONS.map(season => (
              <BarRow key={season.name} label={season.name} icon={season.icon} value={seasons[season.name]} max={maxSeason} />
            ))}
          </Section>

          {years.length > 1 && selectedYear === null ? (
            <Section title="Anno per anno">
              {years.map(year => (
                <BarRow key={year} label={String(year)} value={visitsByYear[year]} max={maxYear} units={['luogo', 'luoghi']} />
              ))}
            </Section>
          ) : null}

          {saved > 0 ? (
            <Section title="Quanto hai risparmiato">
              <View style={styles.saved} accessibilityLabel={`Risparmiati ${formatEuro(saved)} in ${savedVisits} ${savedVisits === 1 ? 'visita' : 'visite'}`}>
                <AppText variant="number" color={colors.ink}>
                  {formatEuro(saved)}
                </AppText>
                <Label variant="labelSmall">
                  con la tessera, in {savedVisits} {savedVisits === 1 ? 'visita' : 'visite'}
                </Label>
              </View>
              {selectedYear === null && savingYears.length > 1
                ? savingYears.map(year => (
                    <BarRow key={year} label={String(year)} value={savedByYear[year]} max={maxSavingYear} valueLabel={formatEuro(savedByYear[year])} />
                  ))
                : null}
              <Button label="La mia tessera" variant="link" onPress={() => router.push('/tessera')} style={styles.savedLink} />
            </Section>
          ) : null}

          {recent.length > 0 ? (
            <Section title="Le visite più recenti">
              {recent.map(({ point, visitDate }) => {
                const date = formatVisitDate(visitDate);
                return (
                  <Card key={point.id} onPress={() => openPlace(point.id, { fromList: true })} accessibilityLabel={decodeHtmlEntities(point.title)} style={styles.recentCard}>
                    <View style={styles.recentText}>
                      <Title variant="h3" numberOfLines={2}>
                        {decodeHtmlEntities(point.title)}
                      </Title>
                      <Label variant="labelSmall" color={colors.green}>
                        {date ? `Visitato il ${date}` : 'Visitato'}
                      </Label>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </Card>
                );
              })}
            </Section>
          ) : null}

          <AppText variant="caption" color={colors.muted} style={styles.footer}>
            Le statistiche contano solo i luoghi ancora presenti nei dati FAI.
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
  body: { padding: spacing.m, gap: spacing.xl },
  years: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, justifyContent: 'center' },
  saved: { alignItems: 'center', gap: spacing.xs },
  savedLink: { alignSelf: 'center' },
  recentCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.s },
  recentText: { flex: 1, gap: spacing.xs },
  footer: { textAlign: 'center' },
});
