import { StyleSheet, Text, View } from "react-native";

import { colors, fontSize, spacing } from "../../config/theme";
import Button from "./Button";

interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  title: { fontSize: fontSize.subtitle, fontWeight: "700", color: colors.text, textAlign: "center" },
  message: { fontSize: fontSize.body, color: colors.textMuted, textAlign: "center" },
  action: { marginTop: spacing.sm, minWidth: 200 },
});
