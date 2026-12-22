import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

import { colors, fontSize, radius, spacing } from "../../config/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  /** accent: solo sobre fondo oscuro */
  variant?: "primary" | "accent" | "danger";
  /** Se muestra a la derecha del texto */
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
}

const VARIANTS = {
  primary: { background: colors.primary, border: colors.primary, text: colors.surface },
  accent: { background: colors.accent, border: colors.accent, text: colors.text },
  danger: { background: colors.surface, border: colors.error, text: colors.error },
} as const;

export default function Button({
  title,
  onPress,
  variant = "primary",
  icon,
  loading = false,
  disabled = false,
}: ButtonProps) {
  const palette = VARIANTS[variant];
  const blocked = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} />
      ) : (
        <>
          <Text style={[styles.text, { color: palette.text }]}>{title}</Text>
          {icon}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dimmed: { opacity: 0.7 },
  text: { fontSize: fontSize.body, fontWeight: "700" },
});
