import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../../../components/common/Button";
import ConfirmDialog from "../../../../components/common/ConfirmDialog";
import EmptyState from "../../../../components/common/EmptyState";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import TeamCrest from "../../../matches/components/TeamCrest";
import { chargesOf, formatMoney, parseMoney, pendingOf, teamDebtTotal } from "../../domain/debts";
import { useMatchSheet, type PayDebtResult } from "../../hooks/useMatchSheet";

interface Line {
  checked: boolean;
  text: string;
}

const toText = (value: number) => value.toFixed(2).replace(".", ",");

/** Deuda de un equipo: cargos pendientes y cobro en la cancha (pago completo o abono). Necesita señal. */
export default function DebtScreen({ calendarId, teamId }: { calendarId: string; teamId: string }) {
  const match = useMatchSheet(calendarId);
  const { sheet, calendar } = match;
  const charges = useMemo(() => chargesOf(match.debts, teamId), [match.debts, teamId]);
  const total = teamDebtTotal(match.debts, teamId);
  const [lines, setLines] = useState<Record<string, Line>>({});
  const [confirm, setConfirm] = useState(false);
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<PayDebtResult | null>(null);

  // Al abrir (o al cambiar la deuda): todos marcados con el pendiente completo.
  useEffect(() => {
    setLines(Object.fromEntries(charges.map((charge) => [charge.payments_id, { checked: true, text: toText(pendingOf(charge)) }])));
  }, [charges]);

  if (match.loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (!sheet || !calendar) {
    return <EmptyState title="Primero prepara el partido" message="Vuelve a la ficha del partido." actionLabel="Volver" onAction={() => router.back()} />;
  }

  const isLocal = teamId === calendar.team_local_id;
  const teamName = isLocal ? calendar.team_local_name : calendar.team_visit_name;
  const logo = isLocal ? calendar.team_logo_local : calendar.team_logo_visit;

  const values = charges.map((charge) => {
    const pending = pendingOf(charge);
    const line = lines[charge.payments_id];
    const value = line?.checked ? parseMoney(line.text) : 0;
    const invalid = Boolean(line?.checked) && (Number.isNaN(value) || value <= 0 || value > pending + 0.004);
    return { charge, pending, value: Number.isNaN(value) ? 0 : value, invalid };
  });
  const toPay = Math.round(values.reduce((sum, line) => sum + (line.invalid ? 0 : line.value), 0) * 100) / 100;
  const anyInvalid = values.some((line) => line.invalid);

  const setLine = (id: string, patch: Partial<Line>) =>
    setLines((current) => ({ ...current, [id]: { ...current[id], ...patch } }));

  const pay = async () => {
    setConfirm(false);
    setPaying(true);
    const outcome = await match.payDebt(
      values.filter((line) => line.value > 0 && !line.invalid).map((line) => ({ payments_id: line.charge.payments_id, value: line.value })),
    );
    setResult(outcome);
    setPaying(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <TeamCrest name={teamName} logo={logo} size={40} />
          <View style={styles.headText}>
            <Text style={styles.team} numberOfLines={1}>{teamName}</Text>
            <Text style={styles.total}>{total > 0 ? `Debe ${formatMoney(total)}` : "Sin deuda pendiente"}</Text>
          </View>
        </View>

        {result?.paid ? (
          <View style={styles.done} accessibilityLiveRegion="polite">
            <Text style={styles.doneTitle}>Pago registrado · {formatMoney(result.paid)}</Text>
            <Text style={styles.doneText}>Ya está en Tesorería.</Text>
          </View>
        ) : null}

        {result?.error ? (
          <View style={styles.errorBox} accessibilityLiveRegion="polite">
            <Text style={styles.errorTitle}>{result.paid ? "Parte del pago no se registró" : "El pago no se registró"}</Text>
            <Text style={styles.doneText}>{result.error}</Text>
          </View>
        ) : null}

        {!charges.length ? (
          <Text style={styles.muted}>Este equipo no tiene cargos pendientes.</Text>
        ) : (
          <>
            <Text style={styles.section}>Cargos pendientes</Text>
            <View style={styles.list}>
              {values.map(({ charge, pending, invalid }) => {
                const line = lines[charge.payments_id] ?? { checked: true, text: "" };
                const concept = charge.payments_observation || "Cargo";
                return (
                  <View key={charge.payments_id} style={styles.row}>
                    <Pressable
                      onPress={() => setLine(charge.payments_id, { checked: !line.checked })}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: line.checked }}
                      accessibilityLabel={`Cobrar ${concept}`}
                      hitSlop={8}
                      style={[styles.check, line.checked && styles.checkOn]}
                    >
                      {line.checked ? <Text style={styles.checkMark}>✓</Text> : null}
                    </Pressable>
                    <View style={styles.rowText}>
                      <Text style={styles.concept} numberOfLines={2}>{concept}</Text>
                      <Text style={styles.meta}>
                        Valor {formatMoney(charge.payments_value)} · Pendiente {formatMoney(pending)}
                      </Text>
                      {invalid ? <Text style={styles.error}>Monto entre $0,01 y {formatMoney(pending)}</Text> : null}
                    </View>
                    <TextInput
                      value={line.text}
                      onChangeText={(text) => setLine(charge.payments_id, { text, checked: true })}
                      keyboardType="decimal-pad"
                      editable={line.checked && !paying}
                      style={[styles.amount, !line.checked && styles.amountOff, invalid && styles.amountInvalid]}
                      accessibilityLabel={`Monto a cobrar de ${concept}`}
                    />
                  </View>
                );
              })}
            </View>
            <Text style={styles.muted}>Para un abono, escribe un monto menor al pendiente. El cobro necesita señal.</Text>
          </>
        )}
      </ScrollView>

      {charges.length ? (
        <View style={styles.footer}>
          <View style={styles.footerRow}>
            <Text style={styles.footerLabel}>Total a cobrar</Text>
            <Text style={styles.footerTotal}>{formatMoney(toPay)}</Text>
          </View>
          <Button
            title={paying ? "Registrando…" : "Registrar pago"}
            onPress={() => setConfirm(true)}
            loading={paying}
            disabled={paying || toPay <= 0 || anyInvalid}
          />
        </View>
      ) : null}

      <ConfirmDialog
        visible={confirm}
        title={`¿Registrar el pago de ${formatMoney(toPay)}?`}
        message={`Se registra como cobrado en efectivo a ${teamName}. Revisa el monto antes de confirmar.`}
        confirmLabel="Registrar pago"
        onConfirm={() => void pay()}
        onCancel={() => setConfirm(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  headText: { flex: 1, gap: 2 },
  team: { fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  total: { fontSize: fontSize.body, fontWeight: "700", color: colors.warningText },
  done: { gap: 2, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  doneTitle: { fontSize: fontSize.body, fontWeight: "800", color: colors.primary },
  doneText: { fontSize: fontSize.small, color: colors.text },
  errorBox: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.error, backgroundColor: colors.surface },
  errorTitle: { fontSize: fontSize.body, fontWeight: "800", color: colors.error },
  section: { fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  list: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  check: { width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkMark: { color: colors.surface, fontWeight: "800" },
  rowText: { flex: 1, gap: 2 },
  concept: { fontSize: fontSize.body, fontWeight: "600", color: colors.text },
  meta: { fontSize: 12, color: colors.textMuted },
  error: { fontSize: 12, color: colors.error },
  amount: {
    width: 92,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: "right",
    fontSize: fontSize.body,
    fontWeight: "700",
    color: colors.text,
    backgroundColor: colors.surface,
  },
  amountOff: { opacity: 0.4 },
  amountInvalid: { borderColor: colors.error },
  muted: { fontSize: fontSize.small, color: colors.textMuted },
  footer: { gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  footerLabel: { fontSize: fontSize.body, color: colors.text },
  footerTotal: { fontSize: 22, fontWeight: "800", color: colors.text, fontVariant: ["tabular-nums"] },
});