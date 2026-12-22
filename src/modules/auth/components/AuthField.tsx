import type { ComponentRef, ReactNode, Ref } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";

import { darkColors, fontSize, radius, spacing } from "../../../config/theme";

interface AuthFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  icon: ReactNode;
  /** Botón al final del campo */
  action?: ReactNode;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export default function AuthField({ label, icon, action, ref, ...inputProps }: AuthFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        {icon}
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={darkColors.placeholder}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel={label}
          {...inputProps}
        />
        {action}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { fontSize: fontSize.body, fontWeight: "700", color: darkColors.text },
  box: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    backgroundColor: darkColors.field,
    borderWidth: 1,
    borderColor: darkColors.border,
    borderRadius: radius.lg,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: spacing.sm + spacing.xs,
    fontSize: fontSize.body,
    color: darkColors.text,
  },
});
