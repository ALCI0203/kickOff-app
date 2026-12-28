import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontSize, radius, spacing } from "../../../config/theme";
import { fullName, type LineupCandidate, type LineupChoice } from "../domain/matchSheet";

interface LineupRowProps {
  candidate: LineupCandidate;
  choice: LineupChoice;
  withSubstitutes: boolean;
  /** Ya están todos los titulares: no se puede marcar otro T. */
  startersFull: boolean;
  /** Solo lectura (partido ya empezado o cerrado). */
  readOnly: boolean;
  /** Motivo por el que este jugador no se mueve desde aquí (entró o salió en un cambio). */
  lockedReason?: string;
  onChange: (playerId: string, choice: LineupChoice) => void;
}

const LABELS: Record<LineupChoice, string> = { T: "Titular", S: "Suplente", "-": "No juega" };

/** Fila de la planilla: número grande, nombre y T / – (o T / S / –). */
function LineupRow({ candidate, choice, withSubstitutes, startersFull, readOnly, lockedReason, onChange }: LineupRowProps) {
  const { player, suspended, suspended_remaining } = candidate;
  const name = fullName(player);
  const options: LineupChoice[] = withSubstitutes ? ["T", "S", "-"] : ["T", "-"];

  const disabledFor = (option: LineupChoice) => {
    if (readOnly || lockedReason) return true;
    if (option === choice || option === "-") return false;
    if (suspended) return true;
    return option === "T" && startersFull;
  };

  const status = lockedReason
    ? lockedReason
    : suspended
      ? `Sancionado${suspended_remaining ? ` · ${suspended_remaining} ${suspended_remaining === 1 ? "partido" : "partidos"}` : ""}`
      : null;

  return (
    <View style={[styles.row, choice === "T" && styles.rowStarter, suspended && choice === "-" && styles.rowMuted]}>
      <View style={[styles.number, choice === "T" && styles.numberStarter]}>
        <Text style={[styles.numberText, choice === "T" && styles.numberTextStarter]}>{player.data_player_dorsal}</Text>
      </View>

      <View style={styles.who}>
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
        {status ? (
          <Text style={[styles.status, suspended && !lockedReason && styles.statusSuspended]} numberOfLines={1}>
            {status}
          </Text>
        ) : null}
      </View>

      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={`Alineación de ${name}`}>
        {options.map((option) => {
          const selected = option === choice;
          const disabled = disabledFor(option);
          return (
            <Pressable
              key={option}
              onPress={() => onChange(player.player_id, option)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityLabel={`${LABELS[option]}: ${name}`}
              accessibilityState={{ selected, disabled }}
              style={[
                styles.choice,
                selected && (option === "T" ? styles.choiceT : option === "S" ? styles.choiceS : styles.choiceOff),
                disabled && !selected && styles.choiceDisabled,
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  selected && option === "T" && styles.choiceTextT,
                  selected && option === "S" && styles.choiceTextS,
                ]}
              >
                {option === "-" ? "–" : option}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default memo(LineupRow);

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  rowStarter: { backgroundColor: colors.primarySoft },
  rowMuted: { opacity: 0.6 },
  number: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  numberStarter: { borderColor: colors.primary, backgroundColor: colors.primary },
  numberText: { fontSize: 22, fontWeight: "800", color: colors.text, fontVariant: ["tabular-nums"] },
  numberTextStarter: { color: colors.surface },
  who: { flex: 1, gap: 2 },
  name: { fontSize: fontSize.body, fontWeight: "600", color: colors.text },
  status: { fontSize: 12, color: colors.textMuted },
  statusSuspended: { color: colors.error, fontWeight: "600" },
  choices: { flexDirection: "row", gap: 6 },
  choice: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  choiceT: { backgroundColor: colors.primary, borderColor: colors.primary },
  choiceS: { backgroundColor: colors.surface, borderColor: colors.primary, borderWidth: 2 },
  choiceOff: { backgroundColor: colors.neutralSoft, borderColor: colors.neutralSoft },
  choiceDisabled: { opacity: 0.35 },
  choiceText: { fontSize: 18, fontWeight: "800", color: colors.textMuted },
  choiceTextT: { color: colors.surface },
  choiceTextS: { color: colors.primary },
});
