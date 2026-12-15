import { type ComponentType } from 'react';
import { StyleSheet, type StyleProp, Text, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';

import { colors, fonts, radius, spacing, touchTarget } from '@/constants/theme';

export interface AmountFieldProps extends Omit<TextInputProps, 'style' | 'keyboardType'> {
  value: string;
  onChangeText: (text: string) => void;
  /** Componente di input: dentro una bottom sheet va passato `BottomSheetTextInput`. */
  InputComponent?: ComponentType<TextInputProps>;
  invalid?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Campo per un importo in euro: bianco, raggio 4, tastiera numerica e "€" in coda. */
export function AmountField({ value, onChangeText, InputComponent = TextInput, invalid, style, ...rest }: AmountFieldProps) {
  return (
    <View style={[styles.field, invalid && styles.invalid, style]}>
      <InputComponent
        placeholder="0,00"
        returnKeyType="done"
        maxLength={8}
        {...rest}
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
      <Text style={styles.suffix}>€</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: touchTarget,
    paddingHorizontal: spacing.m,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.sm,
  },
  invalid: {
    borderColor: colors.orange,
  },
  input: {
    flex: 1,
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.ink,
    paddingVertical: 0,
  },
  suffix: {
    fontFamily: fonts.sansMedium,
    fontSize: 16,
    color: colors.muted,
    marginLeft: spacing.s,
  },
});
