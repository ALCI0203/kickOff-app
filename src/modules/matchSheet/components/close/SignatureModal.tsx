import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../../../components/common/Button";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import { ROLE_LABELS, type MatchSignature, type SignatureRole } from "../../domain/matchClose";
import SignaturePad from "./SignaturePad";

interface SignatureModalProps {
  role: SignatureRole | null;
  current?: MatchSignature;
  onSave: (signature: MatchSignature) => void;
  onClose: () => void;
}

/** Firma de una persona: nombre + firma con el dedo, o "Se negó a firmar" con el motivo. */
export default function SignatureModal({ role, current, onSave, onClose }: SignatureModalProps) {
  const [name, setName] = useState("");
  const [refused, setRefused] = useState(false);
  const [reason, setReason] = useState("");
  const [path, setPath] = useState("");
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    if (!role) return;
    setName(current?.signer_name ?? "");
    setRefused(current?.refused ?? false);
    setReason(current?.refused_reason ?? "");
    setPath(current?.svg_path ?? "");
    setSize({ width: current?.svg_width ?? 0, height: current?.svg_height ?? 0 });
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const onDraw = useCallback((d: string, width: number, height: number) => {
    setPath(d);
    setSize({ width, height });
  }, []);

  if (!role) return null;
  const nameOk = name.trim().length >= 2;
  const signed = path.length > 12;
  const ready = nameOk && (refused || signed);
  const hint = !nameOk ? "Escribe el nombre de quien firma." : !refused && !signed ? "Falta la firma." : null;

  const save = () =>
    onSave({
      role,
      signer_name: name.trim(),
      refused,
      refused_reason: refused ? reason.trim() || null : null,
      svg_path: refused ? null : path,
      svg_width: size.width,
      svg_height: size.height,
      signed_at: new Date().toISOString(),
    });

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.head}>
          <Text style={styles.title} accessibilityRole="header">
            Firma · {ROLE_LABELS[role]}
          </Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={10} style={styles.close}>
            <Text style={styles.closeText}>×</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          <Text style={styles.label}>Nombre</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Nombre y apellido"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            autoCapitalize="words"
            accessibilityLabel="Nombre de quien firma"
          />

          <View style={styles.refuseRow}>
            <Text style={styles.refuseText}>Se negó a firmar</Text>
            <Switch
              value={refused}
              onValueChange={setRefused}
              trackColor={{ true: colors.warning, false: colors.border }}
              accessibilityLabel="Se negó a firmar"
            />
          </View>

          {refused ? (
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Motivo (opcional)"
              placeholderTextColor={colors.textFaint}
              style={[styles.input, styles.reason]}
              multiline
              accessibilityLabel="Motivo por el que no firmó"
            />
          ) : (
            <>
              <SignaturePad value={path} onChange={onDraw} />
              <Pressable onPress={() => setPath("")} accessibilityRole="button" hitSlop={8} style={styles.clear}>
                <Text style={styles.clearText}>Borrar firma</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.footer}>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
          <Button title="Guardar firma" onPress={save} disabled={!ready} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.sm },
  title: { flex: 1, fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.neutralSoft },
  closeText: { fontSize: 22, lineHeight: 24, color: colors.textMuted },
  body: { flex: 1, paddingHorizontal: spacing.md, gap: spacing.sm },
  label: { fontSize: fontSize.small, fontWeight: "700", color: colors.textMuted },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: fontSize.body,
    color: colors.text,
  },
  reason: { minHeight: 96, paddingTop: spacing.sm, textAlignVertical: "top" },
  refuseRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.xs },
  refuseText: { fontSize: fontSize.body, color: colors.text },
  clear: { alignSelf: "flex-end", paddingVertical: spacing.xs },
  clearText: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
  footer: { padding: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  hint: { fontSize: fontSize.small, color: colors.textMuted },
});
