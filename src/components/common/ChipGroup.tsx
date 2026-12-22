import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

import { colors, spacing } from "../../config/theme";

export interface ChipOption {
  key: string;
  label: string;
}

interface ChipGroupProps {
  label: string;
  options: ChipOption[];
  selectedKey?: string;
  onSelect: (key: string) => void;
}

/** Fila de opciones excluyentes que se desplaza si no caben. */
export default function ChipGroup({ label, options, selectedKey, onSelect }: ChipGroupProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const selected = option.key === selectedKey;
        return (
          <Pressable
            key={option.key}
            onPress={() => onSelect(option.key)}
            style={[styles.chip, selected && styles.chipSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${label}: ${option.label}`}
            hitSlop={{ top: 4, bottom: 4 }}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.sm },
  chip: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontSize: 14, fontWeight: "500", color: colors.text },
  textSelected: { fontWeight: "700", color: colors.surface },
});

