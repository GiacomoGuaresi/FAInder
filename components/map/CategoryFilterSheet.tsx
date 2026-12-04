import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Chip, IconButton } from '@/components/ui';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { Category, CategoryId } from '@/lib/types';

interface CategoryFilterSheetProps {
  visible: boolean;
  categories: Category[];
  selected: Set<CategoryId>;
  onToggle: (id: CategoryId) => void;
  onClear: () => void;
  onClose: () => void;
}

/** Filtro per categoria della mappa (Modal; diventa bottom sheet nella PR 5). */
export function CategoryFilterSheet({ visible, categories, selected, onToggle, onClear, onClose }: CategoryFilterSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} accessibilityRole="button" accessibilityLabel="Chiudi" onPress={onClose}>
        <Pressable style={styles.content} onPress={e => e.stopPropagation()}>
          <View style={styles.topRow}>
            <Text style={styles.title}>Filtra per categoria</Text>
            <IconButton icon="close" accessibilityLabel="Chiudi" onPress={onClose} />
          </View>
          <ScrollView style={styles.list} contentContainerStyle={styles.chips} showsVerticalScrollIndicator={false}>
            {categories.map(category => (
              <Chip key={String(category.id)} label={category.name} selected={selected.has(category.id)} onPress={() => onToggle(category.id)} />
            ))}
          </ScrollView>
          <View style={styles.footer}>
            <Button label="Azzera" variant="link" disabled={selected.size === 0} onPress={onClear} />
            <Button label="Applica" onPress={onClose} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center', padding: spacing.l },
  content: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    padding: spacing.l,
    width: '100%',
    maxWidth: 360,
    maxHeight: '85%',
    gap: spacing.s,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginRight: -spacing.s },
  title: { ...typography.h3, color: colors.ink },
  list: { maxHeight: 360 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.s, paddingVertical: spacing.s },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.s,
    paddingTop: spacing.m,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
  },
});
