import { Stack, useLocalSearchParams } from 'expo-router';

import { LIST_META, PlaceList } from '@/components/PlaceList';
import { EmptyState, Screen } from '@/components/ui';
import { isListKind } from '@/lib/places';

export default function ListScreen() {
  const { kind } = useLocalSearchParams<{ kind: string }>();

  if (!isListKind(kind)) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Luoghi' }} />
        <EmptyState icon="alert-circle-outline" title="Lista non trovata" />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: LIST_META[kind].title }} />
      <PlaceList kind={kind} />
    </>
  );
}
