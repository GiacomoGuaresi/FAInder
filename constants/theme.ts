/**
 * Token di design dell'app. La fonte di verità è docs/DESIGN.md: due colori di
 * brand (arancio per le azioni, verde solo come superficie), serif per i titoli,
 * sans in maiuscolo per etichette e pulsanti, raggi piccoli, quasi nessuna ombra.
 */
import type { TextStyle } from 'react-native';

export const colors = {
  orange: '#E74F30',
  orangeSoft: '#E96145',
  green: '#054238',

  black: '#111111',
  ink: '#222222',
  ink2: '#444444',
  muted: '#808080',
  mutedDark: '#CCCCCC',
  line: '#C4C4C4',
  lineSoft: '#ECECEC',
  grey200: '#E6E6E6',
  grey100: '#F2F2F2',
  /** Sfondo di pagine, header, sheet e pulsanti flottanti; il bianco resta a card e campi di testo. */
  page: '#F7F7F8',
  white: '#FFFFFF',

  overlay: 'rgba(0,0,0,0.45)',
  overlayLight: 'rgba(0,0,0,0.25)',
  whiteLine: 'rgba(255,255,255,0.25)',
} as const;

/** Colori degli stati di un luogo: coerenti con i due colori di brand. */
export const statusColors = {
  none: colors.orange,
  visited: colors.green,
  favorite: colors.orange,
  notInterested: colors.muted,
} as const;

/** Nomi registrati con useFonts in app/_layout.tsx. */
export const fonts = {
  serif: 'EBGaramond_400Regular',
  serifMedium: 'EBGaramond_500Medium',
  serifSemiBold: 'EBGaramond_600SemiBold',
  serifBold: 'EBGaramond_700Bold',
  serifExtraBold: 'EBGaramond_800ExtraBold',
  sans: 'LibreFranklin_400Regular',
  sansMedium: 'LibreFranklin_500Medium',
  sansExtraBold: 'LibreFranklin_800ExtraBold',
} as const;

/** Scala tipografica adattata al mobile (il display da 80 px del sito è da desktop). */
export const typography = {
  display: { fontFamily: fonts.serifSemiBold, fontSize: 40, lineHeight: 44 },
  h1: { fontFamily: fonts.serifSemiBold, fontSize: 32, lineHeight: 40 },
  h2: { fontFamily: fonts.serifSemiBold, fontSize: 24, lineHeight: 32 },
  h3: { fontFamily: fonts.serifBold, fontSize: 20, lineHeight: 26 },
  number: { fontFamily: fonts.serifExtraBold, fontSize: 32, lineHeight: 36 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 26 },
  bodyLong: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 30 },
  bodyMedium: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fonts.sansExtraBold, fontSize: 14, lineHeight: 20, textTransform: 'uppercase' },
  labelSmall: { fontFamily: fonts.sansExtraBold, fontSize: 12, lineHeight: 16, textTransform: 'uppercase' },
  button: { fontFamily: fonts.sansExtraBold, fontSize: 14, lineHeight: 18, letterSpacing: 0.56, textTransform: 'uppercase' },
  tab: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 16, textTransform: 'uppercase' },
  chip: { fontFamily: fonts.sansMedium, fontSize: 12, lineHeight: 16, textTransform: 'uppercase' },
  caption: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 17 },
} as const satisfies Record<string, TextStyle>;

export const spacing = {
  xs: 4,
  s: 8,
  m: 16,
  l: 20,
  xl: 28,
  xxl: 32,
  xxxl: 56,
} as const;

export const radius = {
  sm: 4,
  media: 10,
  lg: 32,
  pill: 64,
} as const;

/** Solo header, pannelli flottanti e bottom sheet: le card non hanno ombra. */
export const shadows = {
  header: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  float: {
    shadowColor: '#0A1633',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export const motion = {
  fast: 300,
  panel: 500,
  /** cubic-bezier(.9, 0, .3, .9) del sito */
  panelEasing: [0.9, 0, 0.3, 0.9] as const,
} as const;

/** Altezza minima dei controlli toccabili. */
export const touchTarget = 44;
