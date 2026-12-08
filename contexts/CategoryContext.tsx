import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CategoryId } from '@/lib/types';

interface CategoryContextType {
  /** Filtro della mappa: vuoto = tutte le categorie. */
  selectedCategories: Set<CategoryId>;
  /** Categorie escluse dalle statistiche (persistite, al momento senza UI). */
  hiddenCategories: Set<CategoryId>;
  toggleCategory: (categoryId: CategoryId) => void;
  toggleHiddenCategory: (categoryId: CategoryId) => void;
  clearCategories: () => void;
  clearHiddenCategories: () => void;
}

const CATEGORY_FILTERS_STORAGE_KEY = 'fai_category_filters';
const HIDDEN_CATEGORIES_STORAGE_KEY = 'fai_hidden_categories';

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

const parseIds = (stored: string | null): Set<CategoryId> => {
  if (!stored) return new Set();
  try {
    const parsed: unknown = JSON.parse(stored);
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is CategoryId => typeof id === 'number' || id === null) : []);
  } catch {
    return new Set();
  }
};

const persistIds = async (key: string, ids: Set<CategoryId>): Promise<void> => {
  if (ids.size > 0) {
    await AsyncStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } else {
    await AsyncStorage.removeItem(key);
  }
};

const toggleInSet = (set: Set<CategoryId>, id: CategoryId): Set<CategoryId> => {
  const next = new Set(set);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
};

export function CategoryProvider({ children }: { children: ReactNode }) {
  const [selectedCategories, setSelectedCategories] = useState<Set<CategoryId>>(new Set());
  const [hiddenCategories, setHiddenCategories] = useState<Set<CategoryId>>(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [stored, hiddenStored] = await Promise.all([
          AsyncStorage.getItem(CATEGORY_FILTERS_STORAGE_KEY),
          AsyncStorage.getItem(HIDDEN_CATEGORIES_STORAGE_KEY),
        ]);
        if (!cancelled) {
          setSelectedCategories(parseIds(stored));
          setHiddenCategories(parseIds(hiddenStored));
        }
      } catch (error) {
        console.error('Error loading category filters:', error);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    persistIds(CATEGORY_FILTERS_STORAGE_KEY, selectedCategories).catch(error =>
      console.error('Error saving category filters:', error)
    );
  }, [loaded, selectedCategories]);

  useEffect(() => {
    if (!loaded) return;
    persistIds(HIDDEN_CATEGORIES_STORAGE_KEY, hiddenCategories).catch(error =>
      console.error('Error saving hidden categories:', error)
    );
  }, [loaded, hiddenCategories]);

  const toggleCategory = useCallback((id: CategoryId) => setSelectedCategories(prev => toggleInSet(prev, id)), []);
  const toggleHiddenCategory = useCallback((id: CategoryId) => setHiddenCategories(prev => toggleInSet(prev, id)), []);
  const clearCategories = useCallback(() => setSelectedCategories(new Set()), []);
  const clearHiddenCategories = useCallback(() => setHiddenCategories(new Set()), []);

  const value = useMemo(
    () => ({ selectedCategories, hiddenCategories, toggleCategory, toggleHiddenCategory, clearCategories, clearHiddenCategories }),
    [selectedCategories, hiddenCategories, toggleCategory, toggleHiddenCategory, clearCategories, clearHiddenCategories]
  );

  return <CategoryContext.Provider value={value}>{children}</CategoryContext.Provider>;
}

export function useCategoryContext(): CategoryContextType {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategoryContext must be used within a CategoryProvider');
  }
  return context;
}
