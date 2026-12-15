import {
  EBGaramond_400Regular,
  EBGaramond_500Medium,
  EBGaramond_600SemiBold,
  EBGaramond_700Bold,
  EBGaramond_800ExtraBold,
} from '@expo-google-fonts/eb-garamond';
import { LibreFranklin_400Regular, LibreFranklin_500Medium, LibreFranklin_800ExtraBold } from '@expo-google-fonts/libre-franklin';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';

import { ErrorBoundary } from '@/components/error-boundary';
import { colors, fonts } from '@/constants/theme';
import { MembershipProvider } from '@/contexts/MembershipContext';
import { CategoryProvider } from '@/contexts/CategoryContext';
import { PlaceSheetProvider } from '@/contexts/PlaceSheetContext';
import { PlacesProvider } from '@/contexts/PlacesContext';

export const unstable_settings = {
  anchor: 'index',
};

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.orange,
    background: colors.page,
    card: colors.page,
    text: colors.ink,
    border: colors.lineSoft,
  },
};

// L'app ha un solo tema, chiaro, con la palette del sito FAI (docs/DESIGN.md)
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    EBGaramond_400Regular,
    EBGaramond_500Medium,
    EBGaramond_600SemiBold,
    EBGaramond_700Bold,
    EBGaramond_800ExtraBold,
    LibreFranklin_400Regular,
    LibreFranklin_500Medium,
    LibreFranklin_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <ErrorBoundary>
        <PlacesProvider>
          <MembershipProvider>
            <CategoryProvider>
              <ThemeProvider value={theme}>
                <BottomSheetModalProvider>
                  <PlaceSheetProvider>
                    <Stack
                      screenOptions={{
                        headerStyle: { backgroundColor: colors.page },
                        headerTintColor: colors.ink,
                        headerTitleAlign: 'center',
                        headerTitleStyle: { fontFamily: fonts.serifBold, fontSize: 20 },
                        headerBackButtonDisplayMode: 'minimal',
                        headerShadowVisible: true,
                        contentStyle: { backgroundColor: colors.page },
                      }}
                    >
                      <Stack.Screen name="index" options={{ headerShown: false }} />
                      <Stack.Screen name="luoghi/[kind]" options={{ title: 'Luoghi' }} />
                      <Stack.Screen name="tessera" options={{ title: 'La mia tessera' }} />
                      <Stack.Screen name="statistiche" options={{ title: 'Statistiche' }} />
                      <Stack.Screen name="about" options={{ title: 'Informazioni' }} />
                    </Stack>
                    <StatusBar style="dark" />
                  </PlaceSheetProvider>
                </BottomSheetModalProvider>
              </ThemeProvider>
            </CategoryProvider>
          </MembershipProvider>
        </PlacesProvider>
      </ErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
