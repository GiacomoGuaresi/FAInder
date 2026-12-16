import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Image, type ImageSourcePropType, ScrollView, StyleSheet, View } from 'react-native';

import { AppText, Button, Label, Screen, Title } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { FAI_WEBSITE_URL, GITHUB_URL, ISSUES_URL } from '@/lib/constants';

const logo: ImageSourcePropType = require('@/assets/images/LOGO.png');

const TECHNOLOGIES = [
  'Expo e React Native',
  'MapLibre (mappa nativa)',
  'OpenFreeMap e OpenMapTiles (tile vettoriali)',
  'OpenStreetMap (dati cartografici) e Nominatim (ricerca indirizzi)',
  'Ionicons',
];

const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

export default function AboutScreen() {
  const version = Constants.expoConfig?.version ?? '';

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brand}>
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
          <Title variant="h1" accessibilityRole="header">
            FAInder
          </Title>
          {version ? (
            <AppText variant="caption" color={colors.muted}>
              Versione {version}
            </AppText>
          ) : null}
        </View>

        <View style={styles.section}>
          <Title variant="h2" accessibilityRole="header">
            Cos&apos;è FAInder
          </Title>
          <AppText variant="bodyLong">
            FAInder è un diario personale dei beni del Fondo Ambiente Italiano: li mostra su una mappa, ti lascia segnare quelli che hai
            visitato, quelli che vuoi vedere e quelli che non ti interessano. Puoi annotare quanto risparmi a ogni visita e vedere se la
            tessera si è ripagata. Dal menu apri al volo la tua tessera FAI in Google Wallet.
          </AppText>
        </View>

        <View style={styles.section}>
          <Title variant="h2" accessibilityRole="header">
            Dati e privacy
          </Title>
          <AppText variant="bodyLong">
            L&apos;elenco dei luoghi viene dal sito del FAI ed è incluso nell&apos;app, con un aggiornamento scaricato quando c&apos;è rete. Visite,
            preferiti, risparmi e dati della tessera restano solo sul tuo telefono: nessun account, nessun server, nessuna statistica inviata a terzi. La
            ricerca di un indirizzo interroga Nominatim; la tua posizione serve solo a centrare la mappa.
          </AppText>
        </View>

        <View style={styles.disclaimer}>
          <Label variant="labelSmall" color={colors.orange}>
            Progetto indipendente
          </Label>
          <AppText>
            FAInder non è un&apos;applicazione ufficiale del FAI. È un progetto personale, gratuito e senza fini di lucro, nato per far
            conoscere e visitare i beni culturali italiani. I marchi citati appartengono ai rispettivi proprietari.
          </AppText>
        </View>

        <View style={styles.section}>
          <Title variant="h2" accessibilityRole="header">
            Tecnologie
          </Title>
          {TECHNOLOGIES.map(item => (
            <AppText key={item} accessibilityRole="text">
              · {item}
            </AppText>
          ))}
          <AppText variant="caption" color={colors.muted}>
            Mappa: © OpenFreeMap, © OpenMapTiles, dati © OpenStreetMap contributors.
          </AppText>
          <AppText variant="caption" color={colors.muted}>
            Fotografie dei luoghi: dal sito del FAI oppure da Wikimedia Commons, con licenza libera. Autore e licenza sono scritti sotto ogni
            foto; per quelle di Wikimedia un tocco sul credito apre la pagina del file.
          </AppText>
        </View>

        <View style={styles.section}>
          <Title variant="h2" accessibilityRole="header">
            Open source
          </Title>
          <AppText variant="bodyLong">
            Il codice è pubblico: segnalazioni e contributi sono benvenuti. Sviluppato da Giacomo Guaresi.
          </AppText>
          <View style={styles.actions}>
            <Button label="Codice su GitHub" variant="outline" icon="logo-github" onPress={() => open(GITHUB_URL)} />
            <Button label="Segnala un problema" variant="link" onPress={() => open(ISSUES_URL)} />
            <Button label="Sito FAI" variant="link" onPress={() => open(FAI_WEBSITE_URL)} />
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.l, gap: spacing.xl, paddingBottom: spacing.xxxl },
  brand: { alignItems: 'center', gap: spacing.xs, paddingTop: spacing.s },
  logo: { width: 72, height: 72, tintColor: colors.orange, marginBottom: spacing.s },
  section: { gap: spacing.s },
  disclaimer: {
    backgroundColor: colors.grey100,
    borderRadius: radius.sm,
    padding: spacing.m,
    gap: spacing.s,
  },
  actions: { gap: spacing.xs, marginTop: spacing.s, alignItems: 'flex-start' },
});
