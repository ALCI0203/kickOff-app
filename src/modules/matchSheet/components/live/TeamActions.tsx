import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing } from "../../../../config/theme";
import type { LiveAction } from "./EventSheet";
import { BallGlyph, CardGlyph, SwapGlyph } from "./LiveGlyphs";
import { TEAM_TONES, type TeamSide } from "./teamColors";

interface TeamActionsProps {
  name: string;
  side: TeamSide;
  disabled: boolean;
  onAction: (action: LiveAction) => void;
}

/** Cuatro botones grandes por equipo: Gol, Cambio, Amarilla, Roja. */
export default function TeamActions({ name, side, disabled, onAction }: TeamActionsProps) {
  const tone = TEAM_TONES[side];
  const button = (action: LiveAction, label: string, icon: React.ReactNode, primary = false) => (
    <Pressable
      key={action}
      onPress={() => onAction(action)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${label} de ${name}`}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: tone.main, borderColor: tone.main },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {icon}
      <Text style={[styles.label, primary && styles.labelPrimary]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.panel}>
      <Text style={[styles.team, { color: tone.text }]} numberOfLines={1}>
        {name}
      </Text>
      <View style={styles.grid}>
        {button("goal", "Gol", <BallGlyph size={22} color={colors.surface} />, true)}
        {button("substitution", "Cambio", <SwapGlyph size={20} color={colors.textMuted} />)}
        {button("yellow", "Amarilla", <CardGlyph kind="yellow" height={20} />)}
        {button("red", "Roja", <CardGlyph kind="red" height={20} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, gap: spacing.sm },
  team: { fontSize: 13, fontWeight: "800", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  button: {
    width: "47%",
    flexGrow: 1,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.4 },
  label: { fontSize: 14, fontWeight: "700", color: colors.text },
  labelPrimary: { color: colors.surface },
});
