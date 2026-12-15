import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { type ComponentProps, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { BackHandler, Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components/ui';
import { colors, motion, spacing, typography } from '@/constants/theme';
import { useMembership } from '@/contexts/MembershipContext';
import { usePlaces } from '@/contexts/PlacesContext';
import { FAI_WEBSITE_URL } from '@/lib/constants';
import { expiryNotice } from '@/lib/membership';
import { ListKind } from '@/lib/places';
import { openGoogleWallet } from '@/lib/wallet';

const logo: ImageSourcePropType = require('@/assets/images/LOGO.png');

export const MENU_WIDTH = 300;

interface SideMenuProps {
  open: boolean;
  onClose: () => void;
}

interface MenuItem {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  list?: ListKind;
  href?: '/statistiche' | '/about' | '/tessera';
  /** Avviso breve a destra della voce (es. tessera in scadenza). */
  notice?: string | null;
  /** Azione che porta fuori dall'app (mostra l'icona di link esterno). */
  action?: () => void;
}

const DIARY_ITEMS: MenuItem[] = [
  { icon: 'checkmark-circle-outline', label: 'Luoghi visitati', list: 'visitati' },
  { icon: 'star-outline', label: 'Luoghi preferiti', list: 'preferiti' },
  { icon: 'eye-off-outline', label: 'Non mi interessano', list: 'non-interessati' },
  { icon: 'map-outline', label: 'Tutti gli altri luoghi', list: 'altri' },
];

const MEMBERSHIP_ITEM: MenuItem = { icon: 'card-outline', label: 'La mia tessera', href: '/tessera' };

const CARD_ITEMS: MenuItem[] = [
  {
    icon: 'wallet-outline',
    label: 'Tessera nel Wallet',
    action: () => {
      openGoogleWallet().catch(error => console.error('Error opening Google Wallet:', error));
    },
  },
];

const APP_ITEMS: MenuItem[] = [
  { icon: 'stats-chart-outline', label: 'Statistiche', href: '/statistiche' },
  { icon: 'information-circle-outline', label: 'Informazioni', href: '/about' },
];

const easing = Easing.bezier(...motion.panelEasing);

/** Menu laterale: pannello verde istituzionale con le liste del diario e le pagine dell'app. */
export function SideMenu({ open, onClose }: SideMenuProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { counts } = usePlaces();
  const { membership } = useMembership();
  // Ricalcolato a ogni apertura del menu: l'avviso compare solo nell'ultimo mese o a tessera scaduta
  const membershipNotice = open ? expiryNotice(membership.expiry, new Date()) : null;
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(open ? 1 : 0, { duration: motion.panel, easing });
  }, [open, progress]);

  useEffect(() => {
    if (!open) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [open, onClose]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -MENU_WIDTH + progress.value * MENU_WIDTH }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));

  const navigate = (item: MenuItem) => {
    onClose();
    if (item.action) {
      item.action();
    } else if (item.list) {
      router.push({ pathname: '/luoghi/[kind]', params: { kind: item.list } });
    } else if (item.href) {
      router.push(item.href);
    }
  };

  const renderItem = (item: MenuItem) => {
    const count = item.list ? counts[item.list] : undefined;
    return (
      <Pressable
        key={item.label}
        accessibilityRole="button"
        accessibilityLabel={[item.label, count, item.notice].filter(part => part !== undefined && part !== null).join(', ')}
        accessibilityHint={item.action ? 'Apre un\'altra app' : undefined}
        onPress={() => navigate(item)}
        style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
      >
        <Ionicons name={item.icon} size={22} color={colors.white} />
        <View style={styles.itemText}>
          <Text style={styles.itemLabel}>{item.label}</Text>
          {item.notice ? <Text style={styles.itemNotice}>{item.notice}</Text> : null}
        </View>
        {count !== undefined ? <Text style={styles.itemCount}>{count}</Text> : null}
        {item.action ? <Ionicons name="open-outline" size={18} color={colors.mutedDark} /> : null}
      </Pressable>
    );
  };

  const version = Constants.expoConfig?.version ?? '';

  return (
    <View style={[StyleSheet.absoluteFill, styles.root]} pointerEvents={open ? 'auto' : 'none'}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Chiudi il menu" onPress={onClose} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[styles.panel, { paddingTop: insets.top + spacing.s, paddingBottom: insets.bottom + spacing.m }, panelStyle]}>
        {/* Icone di sistema chiare sul pannello scuro, finché il menu è aperto */}
        {open ? <StatusBar style="light" /> : null}
        <View style={styles.panelHeader}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
          <IconButton icon="close" accessibilityLabel="Chiudi il menu" light onPress={onClose} />
        </View>
        <Text style={styles.claim}>I luoghi del FAI,{'\n'}il tuo diario.</Text>

        <Text style={styles.sectionLabel}>Il tuo diario</Text>
        <View style={styles.group}>{DIARY_ITEMS.map(renderItem)}</View>

        <Text style={styles.sectionLabel}>Tessera FAI</Text>
        <View style={styles.group}>{[{ ...MEMBERSHIP_ITEM, notice: membershipNotice }, ...CARD_ITEMS].map(renderItem)}</View>

        <Text style={styles.sectionLabel}>App</Text>
        <View style={styles.group}>{APP_ITEMS.map(renderItem)}</View>

        <View style={styles.spacer} />

        <Button
          label="Sito FAI"
          size="small"
          onPress={() => {
            onClose();
            WebBrowser.openBrowserAsync(FAI_WEBSITE_URL);
          }}
        />
        {version ? <Text style={styles.version}>FAInder {version} · non affiliata al FAI</Text> : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Sopra l'header della mappa, che su Android ha elevation 3: il menu lo copre tutto
  root: {
    zIndex: 10,
    elevation: 10,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: MENU_WIDTH,
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.l,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginRight: -spacing.s,
  },
  logo: {
    width: 44,
    height: 44,
    tintColor: colors.white,
  },
  claim: {
    ...typography.h2,
    color: colors.white,
    marginTop: spacing.m,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    ...typography.labelSmall,
    color: colors.mutedDark,
    marginBottom: spacing.xs,
  },
  group: {
    marginBottom: spacing.l,
    borderTopWidth: 1,
    borderTopColor: colors.whiteLine,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.m,
    minHeight: 48,
    paddingVertical: spacing.s,
    borderBottomWidth: 1,
    borderBottomColor: colors.whiteLine,
  },
  itemPressed: {
    opacity: 0.7,
  },
  itemText: {
    flex: 1,
  },
  itemLabel: {
    ...typography.bodyMedium,
    color: colors.white,
  },
  itemCount: {
    ...typography.labelSmall,
    color: colors.mutedDark,
  },
  itemNotice: {
    ...typography.labelSmall,
    color: colors.white,
  },
  spacer: {
    flex: 1,
  },
  version: {
    ...typography.caption,
    color: colors.mutedDark,
    marginTop: spacing.m,
  },
});
