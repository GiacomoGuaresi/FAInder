import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentProps, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppText, Card, EmptyState, Label, Screen, SearchPill, Skeleton, Title } from '@/components/ui';
import { colors, spacing, statusColors } from '@/constants/theme';
import { usePlaceSheet } from '@/contexts/PlaceSheetContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { formatVisitDate } from '@/lib/dates';
import { searchPlaces } from '@/lib/search';
import { ListKind } from '@/lib/places';
import { decodeHtmlEntities, truncateText } from '@/lib/text';
import { FaiPoint } from '@/lib/types';

interface ListMeta {
  title: string;
  emptyIcon: ComponentProps<typeof Ionicons>['name'];
  emptyTitle: string;
  emptySubtitle: string;
}

export const LIST_META: Record<ListKind, ListMeta> = {
  visitati: {
    title: 'Luoghi visitati',
    emptyIcon: 'checkmark',
    emptyTitle: 'Nessun luogo visitato',
    emptySubtitle: 'Segna come visitati i luoghi che hai visto: li ritroverai qui.',
  },
  preferiti: {
    title: 'Luoghi preferiti',
    emptyIcon: 'star-outline',
    emptyTitle: 'Nessun luogo preferito',
    emptySubtitle: 'Salva dalla mappa i luoghi che vuoi visitare.',
  },
  'non-interessati': {
    title: 'Luoghi non interessanti',
    emptyIcon: 'eye-off-outline',
    emptyTitle: 'Nessun luogo escluso',
    emptySubtitle: 'I luoghi che segni come non interessanti finiscono qui.',
  },
  altri: {
    title: 'Tutti gli altri luoghi',
    emptyIcon: 'map-outline',
    emptyTitle: 'Hai esplorato tutto',
    emptySubtitle: 'Ogni luogo è già segnato come visitato, preferito o non interessante.',
  },
};

const STATUS_LABEL: Record<ListKind, string | null> = {
  visitati: 'Visitato',
  preferiti: 'Preferito',
  'non-interessati': 'Non mi interessa',
  altri: null,
};

const STATUS_COLOR: Record<ListKind, string> = {
  visitati: statusColors.visited,
  preferiti: statusColors.favorite,
  'non-interessati': statusColors.notInterested,
  altri: statusColors.none,
};

export function PlaceList({ kind }: { kind: ListKind }) {
  const { listFor, hydrating, user } = usePlaces();
  const { openPlace } = usePlaceSheet();
  const router = useRouter();
  const meta = LIST_META[kind];
  const items = listFor(kind);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(
    () => (deferredQuery.trim() ? searchPlaces(items, deferredQuery, items.length) : items),
    [items, deferredQuery]
  );

  const renderItem = useCallback(
    ({ item }: { item: FaiPoint }) => {
      const category = item.categories?.[0]?.name;
      const visitDate = kind === 'visitati' ? formatVisitDate(user.visited.get(item.id)) : null;
      const statusLabel = STATUS_LABEL[kind];
      return (
        <Card onPress={() => openPlace(item.id, { fromList: true })} accessibilityLabel={decodeHtmlEntities(item.title)} style={styles.card}>
          {category ? <Label variant="labelSmall">{category}</Label> : null}
          <Title variant="h3">{decodeHtmlEntities(item.title)}</Title>
          {item.description ? (
            <AppText color={colors.ink2} numberOfLines={2}>
              {truncateText(decodeHtmlEntities(item.description))}
            </AppText>
          ) : null}
          {statusLabel ? (
            <Label variant="labelSmall" color={STATUS_COLOR[kind]} style={styles.status}>
              {statusLabel}
              {visitDate ? ` · ${visitDate}` : ''}
            </Label>
          ) : null}
        </Card>
      );
    },
    [kind, user.visited, openPlace]
  );

  if (hydrating) {
    return (
      <Screen style={styles.skeletons}>
        {[0, 1, 2].map(i => (
          <View key={i} style={styles.skeletonCard}>
            <Skeleton width="40%" height={12} />
            <Skeleton width="80%" height={22} />
            <Skeleton height={14} />
          </View>
        ))}
      </Screen>
    );
  }

  if (items.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon={meta.emptyIcon}
          title={meta.emptyTitle}
          subtitle={meta.emptySubtitle}
          action={{ label: 'Vai alla mappa', icon: 'map-outline', onPress: () => router.navigate('/(tabs)') }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <SearchPill
              placeholder="Filtra per nome"
              value={query}
              onChangeText={setQuery}
              onClear={() => setQuery('')}
              accessibilityLabel="Filtra i luoghi per nome"
            />
            <Label style={styles.count}>
              {filtered.length} {filtered.length === 1 ? 'luogo' : 'luoghi'}
              {deferredQuery.trim() ? ` su ${items.length}` : ''}
            </Label>
          </View>
        }
        ListEmptyComponent={
          <AppText color={colors.muted} style={styles.noMatch}>
            Nessun luogo corrisponde a «{deferredQuery.trim()}».
          </AppText>
        }
        initialNumToRender={12}
        windowSize={7}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.m,
    gap: spacing.m,
  },
  header: {
    gap: spacing.m,
  },
  count: {
    marginBottom: spacing.xs,
  },
  noMatch: {
    textAlign: 'center',
    paddingVertical: spacing.l,
  },
  card: {
    gap: spacing.s,
  },
  status: {
    marginTop: spacing.xs,
  },
  skeletons: {
    padding: spacing.m,
    gap: spacing.m,
  },
  skeletonCard: {
    gap: spacing.s,
    padding: spacing.m,
    backgroundColor: colors.white,
    borderRadius: 4,
  },
});
