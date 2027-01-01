import { router } from "expo-router";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "../../../../components/common/EmptyState";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import TeamCrest from "../../../matches/components/TeamCrest";
import { debtOf, formatMoney } from "../../domain/debts";
import { useMatchSheet } from "../../hooks/useMatchSheet";

/** Deuda de un equipo: solo el total pendiente (el detalle y los cobros están en la web, Tesorería). */
export default function DebtScreen({ calendarId, teamId }: { calendarId: string; teamId: string }) {
  const match = useMatchSheet(calendarId);
  const { sheet, calendar } = match;
  const debt = debtOf(match.debts, teamId);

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

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <TeamCrest name={teamName} logo={logo} size={40} />
          <Text style={styles.team} numberOfLines={2}>{teamName}</Text>
        </View>

        <View style={[styles.card, debt ? styles.cardDebt : styles.cardOk]}>
          <Text style={styles.label}>{debt ? "Deuda pendiente" : "Sin deuda pendiente"}</Text>
          {debt ? <Text style={styles.total}>{formatMoney(debt.payments_value)}</Text> : null}
        </View>

        <Text style={styles.muted}>El detalle de los cargos y los pagos se registran en la web, en Tesorería.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  team: { flex: 1, fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  card: { gap: 4, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1, alignItems: "center" },
  cardDebt: { borderColor: colors.warningText, backgroundColor: colors.surface },
  cardOk: { borderColor: colors.border, backgroundColor: colors.primarySoft },
  label: { fontSize: fontSize.body, fontWeight: "700", color: colors.text },
  total: { fontSize: 34, fontWeight: "800", color: colors.warningText, fontVariant: ["tabular-nums"] },
  muted: { fontSize: fontSize.small, color: colors.textMuted, textAlign: "center" },
});