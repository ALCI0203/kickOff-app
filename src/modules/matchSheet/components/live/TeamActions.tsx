import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing } from "../../../../config/theme";
import { formatMoney } from "../../domain/debts";
import type { LiveAction } from "./EventSheet";
import { BallGlyph, CardGlyph, SwapGlyph } from "./LiveGlyphs";
import { TEAM_TONES, type TeamSide } from "./teamColors";

interface TeamActionsProps {
  name: string;
  side: TeamSide;
  disabled: boolean;
  /** Titulares en la planilla / máximo (p. ej. 8/11). Solo informa. */
  starters: number;
  maxStarters: number;
  onAction: (action: LiveAction) => void;
  /** Deuda pendiente del equipo (si debe). Al tocarla se abre el detalle. */
  debt?: number;
  onDebt?: () => void;
}

/** Cuatro botones grandes por equipo: Gol, Cambio, Amarilla, Roja. */
export default function TeamActions({ name, side, disabled, starters, maxStarters, onAction, debt, onDebt }: TeamActionsProps) {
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
      <View style={styles.head}>
        <Text style={[styles.team, { color: tone.text }]} numberOfLines={1}>
          {name}
        </Text>
        <Text
          style={[styles.count, starters < maxStarters ? { color: tone.main, fontWeight: "800" } : styles.countFull]}
          accessibilityLabel={`${starters} de ${maxStarters} titulares`}
        >
          {starters}/{maxStarters}
        </Text>
      </View>
        {debt ? (
          <Pressable
            onPress={onDebt}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`${name} debe ${formatMoney(debt)}. Ver detalle`}
            style={({ pressed }) => [styles.debt, pressed && styles.pressed]}
          >
            <Text style={styles.debtIcon}>!</Text>
            <Text style={styles.debtText} numberOfLines={1}>Debe {formatMoney(debt)}</Text>
            <Text style={styles.debtChevron}>›</Text>
          </Pressable>
        ) : null}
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
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: spacing.sm },
  team: { flexShrink: 1, fontSize: 13, fontWeight: "800", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  debt: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningSoft,
  },
  debtIcon: {
    width: 14,
    height: 14,
    borderRadius: 7,
    overflow: "hidden",
    backgroundColor: colors.warning,
    color: colors.surface,
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
    lineHeight: 14,
  },
  debtChevron: { fontSize: 16, fontWeight: "800", color: colors.warningText },
  debtText: { flex: 1, fontSize: 12, fontWeight: "800", color: colors.warningText, fontVariant: ["tabular-nums"] },
  count: { fontSize: 13, fontVariant: ["tabular-nums"] },
  countFull: { color: colors.textFaint, fontWeight: "600" },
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
