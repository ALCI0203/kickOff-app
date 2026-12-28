import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontSize, radius, spacing } from "../../config/theme";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Acción que borra algo: el botón va en rojo. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmación corta antes de algo que no se deshace fácil (pitar, terminar, eliminar). */
export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancelar",
  danger,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Cancelar" />
        <View style={styles.box} accessibilityViewIsModal accessibilityRole="alert">
          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          <View style={styles.actions}>
            <Pressable onPress={onCancel} style={[styles.button, styles.cancel]} accessibilityRole="button">
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={[styles.button, danger ? styles.danger : styles.confirm]}
              accessibilityRole="button"
            >
              <Text style={styles.confirmText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  backdrop: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: "rgba(8, 30, 22, 0.5)" },
  box: { width: "100%", maxWidth: 400, gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  title: { fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  message: { fontSize: fontSize.body, color: colors.textMuted, lineHeight: 22 },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  button: { flex: 1, minHeight: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  cancel: { backgroundColor: colors.neutralSoft },
  confirm: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.error },
  cancelText: { fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  confirmText: { fontSize: fontSize.body, fontWeight: "700", color: colors.surface },
});
