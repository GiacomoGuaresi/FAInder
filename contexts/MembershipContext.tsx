import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { MEMBERSHIP_STORAGE_KEY } from '@/lib/constants';
import { Membership, parseMembership, serializeMembership } from '@/lib/membership';

interface MembershipContextType {
  membership: Membership;
  /** True finché i dati non sono stati letti da AsyncStorage. */
  hydrating: boolean;
  /** Giorno di scadenza `YYYY-MM-DD`; `null` lo toglie. */
  setExpiry: (day: string | null) => void;
  /** Costo annuale in centesimi; `null` lo toglie. */
  setCostCents: (cents: number | null) => void;
  clearMembership: () => void;
}

const MembershipContext = createContext<MembershipContextType | undefined>(undefined);

/** Scadenza e costo della tessera FAI: solo sul telefono, come visite e preferiti. */
export function MembershipProvider({ children }: { children: ReactNode }) {
  const [membership, setMembership] = useState<Membership>({});
  const [hydrating, setHydrating] = useState(true);
  const hydrated = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stored = parseMembership(await AsyncStorage.getItem(MEMBERSHIP_STORAGE_KEY));
        if (!cancelled) setMembership(stored);
      } catch (error) {
        console.error('Error loading membership:', error);
      } finally {
        if (!cancelled) {
          hydrated.current = true;
          setHydrating(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persistenza: solo dopo l'idratazione, altrimenti sovrascriveremmo i dati con lo stato vuoto
  useEffect(() => {
    if (!hydrated.current) return;
    AsyncStorage.setItem(MEMBERSHIP_STORAGE_KEY, serializeMembership(membership)).catch(error =>
      console.error('Error saving membership:', error)
    );
  }, [membership]);

  const setExpiry = useCallback((day: string | null) => {
    setMembership(({ expiry: _removed, ...rest }) => (day ? { ...rest, expiry: day } : rest));
  }, []);
  const setCostCents = useCallback((cents: number | null) => {
    setMembership(({ costCents: _removed, ...rest }) => (cents && cents > 0 ? { ...rest, costCents: cents } : rest));
  }, []);
  const clearMembership = useCallback(() => setMembership({}), []);

  const value = useMemo(
    () => ({ membership, hydrating, setExpiry, setCostCents, clearMembership }),
    [membership, hydrating, setExpiry, setCostCents, clearMembership]
  );

  return <MembershipContext.Provider value={value}>{children}</MembershipContext.Provider>;
}

export function useMembership(): MembershipContextType {
  const context = useContext(MembershipContext);
  if (context === undefined) {
    throw new Error('useMembership must be used within a MembershipProvider');
  }
  return context;
}
