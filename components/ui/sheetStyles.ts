import { StyleSheet } from 'react-native';

import { colors, radius, shadows } from '@/constants/theme';

/** Stili comuni delle bottom sheet: pannello bianco, raggio 32 in alto, maniglia `line`. */
export const sheetStyles = StyleSheet.create({
  background: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    ...shadows.float,
  },
  handle: {
    backgroundColor: colors.line,
    width: 40,
  },
});
