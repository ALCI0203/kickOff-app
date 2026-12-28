import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing } from "../../../../config/theme";
import { CARD_YELLOW } from "./cardColors";

export interface GridPlayer {
  player_id: string;
  dorsal: number | string;
  lastName: string;
  /** Ya tiene una amarilla (se marca con una esquina amarilla). */
  booked?: boolean;
  disabled?: boolean;
  note?: string;
}

interface PlayerGridProps {
  players: GridPlayer[];
  selectedId?: string;
  onSelect: (playerId: string) => void;
  emptyText: string;
}

/** Números grandes de los jugadores: un toque elige. */
export default function PlayerGrid({ players, selectedId, onSelect, emptyText }: PlayerGridProps) {
  if (!players.length) return <Text style={styles.empty}>{emptyText}</Text>;
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {players.map((player) => {
        const selected = player.player_id === selectedId;
        return (
          <Pressable
            key={player.player_id}
            onPress={() => onSelect(player.player_id)}
            disabled={player.disabled}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled: player.disabled }}
            accessibilityLabel={`Número ${player.dorsal}, ${player.lastName}${player.booked ? ", tiene amarilla" : ""}${player.note ? `, ${player.note}` : ""}`}
            style={[styles.cell, selected && styles.cellSelected, player.disabled && styles.cellDisabled]}
          >
            {player.booked ? <View style={styles.booked} /> : null}
            <Text style={[styles.number, selected && styles.textSelected]}>{player.dorsal}</Text>
            <Text style={[styles.name, selected && styles.textSelected]} numberOfLines={1}>
              {player.note ?? player.lastName}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  cell: {
    width: 74,
    height: 74,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    overflow: "hidden",
  },
  cellSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  cellDisabled: { opacity: 0.35 },
  booked: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 0,
    height: 0,
    borderTopWidth: 18,
    borderLeftWidth: 18,
    borderTopColor: CARD_YELLOW,
    borderLeftColor: "transparent",
  },
  number: { fontSize: 28, fontWeight: "800", color: colors.text, fontVariant: ["tabular-nums"] },
  name: { fontSize: 11, color: colors.textMuted, maxWidth: 66 },
  textSelected: { color: colors.surface },
  empty: { fontSize: 14, color: colors.textMuted },
});
