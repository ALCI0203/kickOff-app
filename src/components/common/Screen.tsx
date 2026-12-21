import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, fontSize, spacing } from "../../config/theme";

interface ScreenProps {
  title: string;
  description?: string;
  children?: ReactNode;
}

export default function Screen({ title, description, children }: ScreenProps) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      <View style={styles.content}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.md, gap: spacing.xs },
  title: { fontSize: fontSize.title, fontWeight: "700", color: colors.text },
  description: { fontSize: fontSize.body, color: colors.textMuted },
  content: { flex: 1, paddingHorizontal: spacing.md },
});
