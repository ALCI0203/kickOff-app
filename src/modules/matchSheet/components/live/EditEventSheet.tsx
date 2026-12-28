import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import BottomSheet from "../../../../components/common/BottomSheet";
import Button from "../../../../components/common/Button";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import type { TimelineEntry } from "../../domain/liveMatch";
import MinuteStepper from "./MinuteStepper";

interface EditEventSheetProps {
  entry: TimelineEntry | null;
  minutesPerHalf: number;
  /** Motivo por el que no se puede eliminar (o undefined). */
  blockReason?: string;
  /** Lo que también se borra al eliminar (o undefined). */
  warning?: string;
  readOnly: boolean;
  onSaveMinute: (eventId: string, minute: number) => void;
  onDelete: (eventId: string) => void;
  onClose: () => void;
}

/** Tocar una incidencia de la planilla: corregir el minuto o eliminarla. */
export default function EditEventSheet({
  entry,
  minutesPerHalf,
  blockReason,
  warning,
  readOnly,
  onSaveMinute,
  onDelete,
  onClose,
}: EditEventSheetProps) {
  const [minute, setMinute] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!entry) return;
    setMinute(entry.event.event_minute ?? 1);
    setConfirmDelete(false);
  }, [entry]);

  if (!entry) return null;
  const { event } = entry;
  const changed = minute !== event.event_minute;

  return (
    <BottomSheet
      visible
      title={`${entry.title}${entry.minuteLabel ? ` · ${entry.minuteLabel}` : ""}`}
      subtitle={entry.detail}
      onClose={onClose}
      footer={
        readOnly ? undefined : (
          <>
            <MinuteStepper value={minute} period={event.event_period} minutesPerHalf={minutesPerHalf} onChange={setMinute} />
            <Button title="Guardar minuto" disabled={!changed} onPress={() => onSaveMinute(event.event_id, minute)} />
            {blockReason ? null : confirmDelete ? (
              <Button title="Sí, eliminar" variant="danger" onPress={() => onDelete(event.event_id)} />
            ) : (
              <Button title="Eliminar" variant="danger" onPress={() => setConfirmDelete(true)} />
            )}
          </>
        )
      }
    >
      {readOnly ? <Text style={styles.text}>El acta ya está cerrada: solo se puede ver.</Text> : null}
      {!readOnly && blockReason ? (
        <View style={styles.box}>
          <Text style={styles.boxText}>{blockReason}</Text>
        </View>
      ) : null}
      {!readOnly && confirmDelete ? (
        <View style={styles.box} accessibilityLiveRegion="polite">
          <Text style={styles.boxText}>
            ¿Eliminar esta incidencia?{warning ? ` ${warning}` : ""} Si el jugador era otro, elimínala y regístrala de
            nuevo con el correcto.
          </Text>
        </View>
      ) : null}
      {!readOnly && !confirmDelete && !blockReason ? (
        <Text style={styles.text}>Corrige el minuto o elimínala si se registró por error.</Text>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: fontSize.body, color: colors.textMuted },
  box: {
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningSurface,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  boxText: { fontSize: fontSize.small, color: colors.warningText, lineHeight: 19 },
});
