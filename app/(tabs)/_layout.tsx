import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/AppHeader';
import { HapticTab } from '@/components/haptic-tab';
import { SideMenu } from '@/components/SideMenu';
import { colors, typography } from '@/constants/theme';

export default function TabLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          header: () => <AppHeader onMenuPress={openMenu} />,
          tabBarButton: HapticTab,
          tabBarActiveTintColor: colors.orange,
          tabBarInactiveTintColor: colors.muted,
          tabBarLabelStyle: styles.tabLabel,
          tabBarStyle: styles.tabBar,
          sceneStyle: styles.scene,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Mappa',
            tabBarIcon: ({ color, focused }) => <Ionicons size={24} name={focused ? 'map' : 'map-outline'} color={color as string} />,
          }}
        />
        <Tabs.Screen
          name="tessera"
          options={{
            title: 'Tessera',
            tabBarIcon: ({ color, focused }) => <Ionicons size={24} name={focused ? 'card' : 'card-outline'} color={color as string} />,
          }}
        />
      </Tabs>
      <SideMenu open={menuOpen} onClose={closeMenu} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.lineSoft,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabLabel: {
    ...typography.tab,
  },
  scene: {
    backgroundColor: colors.page,
  },
});
