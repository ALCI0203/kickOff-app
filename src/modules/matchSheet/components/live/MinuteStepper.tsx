import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import { MAX_EVENT_MINUTE } from "../../domain/matchSheet.config";
import { formatLiveMinute } from "../../domain/liveMatch";

interface MinuteStepperProps {
  value: number;
  period: number;
  minutesPerHalf: number;
  onChange: (minute: number) => void;
}

/** Minuto de la incidencia: ya viene calculado; − / + para corregirlo. */
export default function MinuteStepper({ value, period, minutesPerHalf, onChange }: MinuteStepperProps) {
  const label = formatLiveMinute(value, period, minutesPerHalf);
  const step = (delta: number) => onChange(Math.min(MAX_EVENT_MINUTE, Math.max(1, value + delta)));

  return (
    <View style={styles.row}>
      <Text style={styles.caption}>Minuto</Text>
      <View style={styles.controls}>
        <Pressable
          onPress={() => step(-1)}
          disabled={value <= 1}
          style={[styles.button, value <= 1 && styles.disabled]}
          accessibilityRole="button"
          accessibilityLabel="Un minuto menos"
        >
          <Text style={styles.buttonText}>−</Text>
        </Pressable>
        <Text style={styles.value} accessibilityLiveRegion="polite" accessibilityLabel={`Minuto ${label}`}>
          {label}
        </Text>
        <Pressable
          onPress={() => step(1)}
          disabled={value >= MAX_EVENT_MINUTE}
          style={[styles.button, value >= MAX_EVENT_MINUTE && styles.disabled]}
          accessibilityRole="button"
          accessibilityLabel="Un minuto más"
        >
          <Text style={styles.buttonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  caption: { fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  controls: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabled: { opacity: 0.4 },
  buttonText: { fontSize: 24, lineHeight: 28, fontWeight: "600", color: colors.primary },
  value: {
    minWidth: 76,
    textAlign: "center",
    fontSize: 26,
    fontWeight: "800",
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
});
