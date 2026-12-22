import { ScrollView, StyleSheet, Text, View } from "react-native";

import EmptyState from "../../../components/common/EmptyState";
import { colors, fontSize, radius, spacing } from "../../../config/theme";
import { formatHour, formatLongDate, toDateKey } from "../domain/days";
import { getRescheduleNote, showsScore } from "../domain/matchState";
import { findMatchById } from "../domain/rounds";
import { useAppSelector } from "../../../store";
import StateBadge from "./StateBadge";
import TeamCrest from "./TeamCrest";

export default function MatchDetail({ calendarId }: { calendarId: string }) {
  const stages = useAppSelector((state) => state.calendar.stages);
  const found = findMatchById(stages, calendarId);

  if (!found) {
    return <EmptyState title="No encontramos este partido" message="Vuelve a la lista y actualízala." />;
  }

  const { match, serie, round } = found;
  const note = getRescheduleNote(match);
  const rows = [
    { label: "Fecha", value: formatLongDate(toDateKey(match.calendar_date)) },
    { label: "Hora", value: formatHour(match.calendar_hour) || "Por definir" },
    { label: "Estadio", value: match.stadium_name?.trim() || "Por definir" },
    { label: "Serie", value: `${serie.category_name} · Jornada ${round}` },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <StateBadge state={match.calendar_state} />
        <View style={styles.teams}>
          <View style={styles.team}>
            <TeamCrest name={match.team_nameL} logo={match.team_local_logo} size={64} />
            <Text style={styles.teamName}>{match.team_nameL}</Text>
            <Text style={styles.side}>Local</Text>
          </View>
          <Text style={styles.score}>
            {showsScore(match) ? `${match.calendar_goalloc} - ${match.calendar_goalvis}` : "vs"}
          </Text>
          <View style={styles.team}>
            <TeamCrest name={match.team_nameV} logo={match.team_visitor_logo} size={64} />
            <Text style={styles.teamName}>{match.team_nameV}</Text>
            <Text style={styles.side}>Visitante</Text>
          </View>
        </View>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>

      <View style={styles.card}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.value}>{row.value}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.soon}>
        Aquí registrarás la alineación, los goles, las tarjetas y los cambios. Llega en el siguiente módulo.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md },
  card: {
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  teams: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  team: { flex: 1, alignItems: "center", gap: spacing.xs },
  teamName: { fontSize: fontSize.body, fontWeight: "700", color: colors.text, textAlign: "center" },
  side: { fontSize: 12, color: colors.textMuted },
  score: { fontSize: 28, fontWeight: "900", color: colors.text },
  note: { fontSize: fontSize.small, color: colors.warningText },
  row: { alignSelf: "stretch", flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  label: { fontSize: fontSize.body, color: colors.textMuted },
  value: { flexShrink: 1, fontSize: fontSize.body, fontWeight: "600", color: colors.text, textAlign: "right" },
  soon: { fontSize: fontSize.small, color: colors.textMuted, textAlign: "center" },
});
