import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, darkColors, fontSize, radius, spacing } from "../../../config/theme";
import type { KeyValue } from "../interfaces/Auth.interfaces";

interface SelectFieldProps {
  label: string;
  options: KeyValue[];
  value?: KeyValue;
  emptyText: string;
  disabled?: boolean;
  onChange: (option: KeyValue) => void;
}

export default function SelectField({ label, options, value, emptyText, disabled = false, onChange }: SelectFieldProps) {
  const [open, setOpen] = useState(false);
  const blocked = disabled || options.length === 0;
  const text = value?.label ?? emptyText;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        style={[styles.trigger, blocked && styles.triggerBlocked]}
        onPress={() => setOpen(true)}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        accessibilityState={{ disabled: blocked, expanded: open }}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={2}>
          {text}
        </Text>
        {blocked ? null : <Text style={styles.arrow}>▾</Text>}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Cerrar lista" />
          <SafeAreaView style={styles.sheet} edges={["bottom"]}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(option) => option.key}
              renderItem={({ item }) => {
                const selected = item.key === value?.key;
                return (
                  <Pressable
                    style={[styles.option, selected && styles.optionSelected]}
                    onPress={() => {
                      setOpen(false);
                      onChange(item);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{item.label}</Text>
                  </Pressable>
                );
              }}
            />
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { fontSize: fontSize.body, fontWeight: "600", color: darkColors.textMuted },
  trigger: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: darkColors.field,
    borderWidth: 1,
    borderColor: darkColors.border,
    borderRadius: radius.md,
  },
  triggerBlocked: { borderStyle: "dashed" },
  value: { flex: 1, fontSize: fontSize.body, color: darkColors.text },
  placeholder: { color: darkColors.textMuted },
  arrow: { fontSize: fontSize.subtitle, color: darkColors.textMuted },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(6, 18, 13, 0.6)" },
  sheet: {
    maxHeight: "70%",
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  sheetTitle: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
    fontSize: fontSize.subtitle,
    fontWeight: "700",
    color: colors.text,
  },
  option: { minHeight: 52, justifyContent: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  optionSelected: { backgroundColor: colors.primarySoft },
  optionText: { fontSize: fontSize.body, color: colors.text },
  optionTextSelected: { fontWeight: "700", color: colors.primary },
});
