import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import dayjs from "../../../config/dayjs";
import { colors, fontSize, spacing } from "../../../config/theme";
import type { LineupSync } from "../services/matchSheetRepository";

interface SyncStatusProps {
  sync: LineupSync;
  sending: boolean;
  /** false: todavía no hay nadie en la alineación */
  hasLineup: boolean;
  onRetry?: () => void;
  /** Textos propios (p. ej. para la planilla en vivo). */
  labels?: { synced?: string; draft?: string };
}

/** Una línea que dice si la alineación ya está en el servidor. */
export default function SyncStatus({ sync, sending, hasLineup, onRetry, labels }: SyncStatusProps) {
  if (sending) {
    return (
      <View style={styles.row} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.muted}>Enviando…</Text>
      </View>
    );
  }

  const time = sync.sentAt ? dayjs(sync.sentAt).format("HH:mm") : null;
  const view = (() => {
    switch (sync.status) {
      case "draft":
        return { dot: colors.warning, text: labels?.draft ?? "Guardada en el teléfono. Falta enviarla.", tone: styles.warning };
      case "pending":
        return { dot: colors.warning, text: "Sin señal: se enviará al volver a esta pantalla.", tone: styles.warning, retry: true };
      case "error":
        return { dot: colors.error, text: sync.message || "No se pudo enviar.", tone: styles.error, retry: true };
      default:
        return hasLineup
          ? { dot: colors.success, text: `${labels?.synced ?? "Alineación enviada"}${time ? ` · ${time}` : ""}`, tone: styles.success }
          : { dot: colors.border, text: "Aún no hay alineación.", tone: styles.muted };
    }
  })();

  return (
    <View style={styles.row} accessibilityLiveRegion="polite">
      <View style={[styles.dot, { backgroundColor: view.dot }]} />
      <Text style={[styles.text, view.tone]}>{view.text}</Text>
      {view.retry && onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.link}>Reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, fontSize: fontSize.small },
  muted: { flex: 1, fontSize: fontSize.small, color: colors.textMuted },
  success: { color: colors.success, fontWeight: "600" },
  warning: { color: colors.warningText },
  error: { color: colors.error },
  link: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
});
