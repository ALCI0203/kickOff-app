import { StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../../../config/theme";
import { getStateInfo, type StateTone } from "../domain/matchState";

const TONES: Record<StateTone, { background: string; text: string }> = {
  live: { background: colors.primary, text: colors.surface },
  scheduled: { background: colors.primarySoft, text: colors.primary },
  warning: { background: colors.warningSoft, text: colors.warningText },
  finished: { background: colors.neutralSoft, text: colors.textMuted },
};

export default function StateBadge({ state }: { state: number }) {
  const { label, tone } = getStateInfo(state);
  const palette = TONES[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      {tone === "live" ? <View style={styles.dot} /> : null}
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: 10,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  text: { fontSize: 12, fontWeight: "700" },
});
