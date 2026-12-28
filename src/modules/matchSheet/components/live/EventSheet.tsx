import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import BottomSheet from "../../../../components/common/BottomSheet";
import Button from "../../../../components/common/Button";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import MinuteStepper from "./MinuteStepper";
import PlayerGrid, { type GridPlayer } from "./PlayerGrid";

export type LiveAction = "goal" | "yellow" | "red" | "substitution";

export interface EventSheetResult {
  playerId: string;
  inId?: string;
  minute: number;
}

interface EventSheetProps {
  action: LiveAction | null;
  teamName: string;
  onField: GridPlayer[];
  /** Quién puede entrar (solo cambios). */
  bench: GridPlayer[];
  withSubstitutes: boolean;
  defaultMinute: number;
  period: number;
  minutesPerHalf: number;
  onConfirm: (result: EventSheetResult) => void;
  onClose: () => void;
}

const TITLES: Record<LiveAction, string> = {
  goal: "Gol",
  yellow: "Tarjeta amarilla",
  red: "Roja directa",
  substitution: "Cambio",
};

const CONFIRM: Record<LiveAction, string> = {
  goal: "Confirmar gol",
  yellow: "Confirmar amarilla",
  red: "Confirmar roja",
  substitution: "Confirmar cambio",
};

/** Registrar una incidencia: número del jugador → minuto → confirmar. */
export default function EventSheet({
  action,
  teamName,
  onField,
  bench,
  withSubstitutes,
  defaultMinute,
  period,
  minutesPerHalf,
  onConfirm,
  onClose,
}: EventSheetProps) {
  const [playerId, setPlayerId] = useState<string>();
  const [inId, setInId] = useState<string>();
  const [minute, setMinute] = useState(defaultMinute);

  useEffect(() => {
    if (!action) return;
    setPlayerId(undefined);
    setInId(undefined);
    setMinute(defaultMinute);
    // Solo al abrir: el minuto queda fijo mientras se elige al jugador.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action]);

  if (!action) return null;
  const isSub = action === "substitution";
  const selected = onField.find((player) => player.player_id === playerId);
  const ready = Boolean(playerId && (!isSub || inId));
  const secondYellow = action === "yellow" && selected?.booked;

  return (
    <BottomSheet
      visible
      title={TITLES[action]}
      subtitle={teamName}
      onClose={onClose}
      footer={
        <>
          <MinuteStepper value={minute} period={period} minutesPerHalf={minutesPerHalf} onChange={setMinute} />
          <Button
            title={CONFIRM[action]}
            variant={action === "red" || secondYellow ? "danger" : "primary"}
            disabled={!ready}
            onPress={() => playerId && onConfirm({ playerId, inId, minute })}
          />
        </>
      }
    >
      <Text style={styles.step}>{isSub ? "Sale" : "¿Quién?"}</Text>
      <PlayerGrid
        players={onField}
        selectedId={playerId}
        onSelect={(id) => {
          setPlayerId(id);
          if (id === inId) setInId(undefined);
        }}
        emptyText="No hay jugadores en cancha."
      />

      {secondYellow ? (
        <View style={styles.alert} accessibilityLiveRegion="polite">
          <Text style={styles.alertText}>
            Segunda amarilla: #{selected?.dorsal} queda expulsado y sale de la cancha.
          </Text>
        </View>
      ) : null}

      {isSub ? (
        <>
          <Text style={styles.step}>Entra</Text>
          <PlayerGrid
            players={bench}
            selectedId={inId}
            onSelect={setInId}
            emptyText={
              withSubstitutes
                ? "No quedan suplentes. Solo pueden entrar los marcados como S en la alineación."
                : "Todos los jugadores del equipo ya están en la planilla."
            }
          />
        </>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  step: { fontSize: fontSize.small, fontWeight: "800", letterSpacing: 0.6, textTransform: "uppercase", color: colors.textMuted },
  alert: {
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningSurface,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  alertText: { fontSize: fontSize.small, fontWeight: "600", color: colors.warningText },
});
