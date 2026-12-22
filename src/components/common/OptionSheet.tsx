import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fontSize, radius, spacing } from "../../config/theme";
import type { ChipOption } from "./ChipGroup";

interface OptionSheetProps {
  visible: boolean;
  title: string;
  options: ChipOption[];
  selectedKey?: string;
  onSelect: (key: string) => void;
  onClose: () => void;
}

/** Lista que sube desde abajo para elegir una opción. */
export default function OptionSheet({ visible, title, options, selectedKey, onSelect, onClose }: OptionSheetProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Cerrar" />
        <SafeAreaView style={styles.sheet} edges={["bottom"]}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <FlatList
            data={options}
            keyExtractor={(option) => option.key}
            renderItem={({ item }) => {
              const selected = item.key === selectedKey;
              return (
                <Pressable
                  style={[styles.option, selected && styles.optionSelected]}
                  onPress={() => {
                    onClose();
                    onSelect(item.key);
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
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(6, 18, 13, 0.5)" },
  sheet: {
    maxHeight: "70%",
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  title: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm, fontSize: fontSize.subtitle, fontWeight: "700", color: colors.text },
  option: { minHeight: 52, justifyContent: "center", paddingHorizontal: spacing.md },
  optionSelected: { backgroundColor: colors.primarySoft },
  optionText: { fontSize: fontSize.body, color: colors.text },
  optionTextSelected: { fontWeight: "700", color: colors.primary },
});
