import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors, fontSize, spacing } from "../../../config/theme";

interface RoundStepperProps {
  title: string;
  summary: string;
  isCurrent: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onCurrent: () => void;
}

function Arrow({ direction, disabled }: { direction: "left" | "right"; disabled: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d={direction === "left" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"}
        fill="none"
        stroke={disabled ? colors.border : colors.primary}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function RoundStepper(props: RoundStepperProps) {
  const { title, summary, isCurrent, hasPrevious, hasNext, onPrevious, onNext, onCurrent } = props;

  return (
    <View style={styles.box}>
      <Pressable
        style={styles.arrow}
        onPress={onPrevious}
        disabled={!hasPrevious}
        accessibilityRole="button"
        accessibilityLabel="Jornada anterior"
        accessibilityState={{ disabled: !hasPrevious }}
      >
        <Arrow direction="left" disabled={!hasPrevious} />
      </Pressable>

      <View style={styles.center} accessible accessibilityLabel={`${title}${isCurrent ? ", actual" : ""}. ${summary}`}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {isCurrent ? <Text style={styles.badge}>Actual</Text> : null}
        </View>
        <Text style={styles.summary}>{summary}</Text>
      </View>

      <Pressable
        style={styles.arrow}
        onPress={onNext}
        disabled={!hasNext}
        accessibilityRole="button"
        accessibilityLabel="Jornada siguiente"
        accessibilityState={{ disabled: !hasNext }}
      >
        <Arrow direction="right" disabled={!hasNext} />
      </Pressable>

      {isCurrent ? null : (
        <Pressable style={styles.back} onPress={onCurrent} accessibilityRole="button">
          <Text style={styles.backText}>Ir a la actual</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", borderRadius: 14, backgroundColor: colors.primarySoft },
  arrow: { width: 48, height: 52, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", gap: 2 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  badge: {
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: "700",
    color: colors.surface,
    backgroundColor: colors.primary,
  },
  summary: { fontSize: 12, color: colors.textMuted },
  back: { width: "100%", minHeight: 40, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: colors.border },
  backText: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
});
