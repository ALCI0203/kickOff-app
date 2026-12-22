import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fontSize, radius, spacing } from "../../../config/theme";
import { formatHour } from "../domain/days";
import { getRescheduleNote, getStateInfo, hasPenalties, isBye, MATCH_STATE, showsScore } from "../domain/matchState";
import type { CalendarFullDetails } from "../interfaces/Calendar.interfaces";
import StateBadge from "./StateBadge";
import TeamCrest from "./TeamCrest";

interface MatchCardProps {
  match: CalendarFullDetails;
  onPress: (match: CalendarFullDetails) => void;
}

const placeText = (match: CalendarFullDetails) =>
  [formatHour(match.calendar_hour) || "Hora por definir", match.stadium_name?.trim() || "Estadio por definir"].join(" · ");

function ByeCard({ match }: { match: CalendarFullDetails }) {
  return (
    <View style={[styles.card, styles.byeCard]} accessible accessibilityLabel={`${match.team_nameL} descansa en esta jornada`}>
      <TeamCrest name={match.team_nameL} logo={match.team_local_logo} muted />
      <Text style={styles.byeName} numberOfLines={1}>
        {match.team_nameL}
      </Text>
      <Text style={styles.byeLabel}>Descansa</Text>
    </View>
  );
}

function MatchCard({ match, onPress }: MatchCardProps) {
  if (isBye(match)) return <ByeCard match={match} />;

  const state = match.calendar_state;
  const live = state === MATCH_STATE.LIVE;
  const finished = state === MATCH_STATE.FINISHED;
  const warning = getStateInfo(state).tone === "warning";
  const note = getRescheduleNote(match);
  const score = showsScore(match) ? `${match.calendar_goalloc ?? 0} - ${match.calendar_goalvis ?? 0}` : null;
  const penalties = score && hasPenalties(match) ? `(${match.calendar_goalloc_penal} - ${match.calendar_goalvis_penal} pen.)` : null;

  const description = [
    `${match.team_nameL} contra ${match.team_nameV}`,
    score ? `marcador ${score}` : null,
    getStateInfo(state).label,
    placeText(match),
    note,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Pressable
      onPress={() => onPress(match)}
      style={({ pressed }) => [
        styles.card,
        live && styles.liveCard,
        warning && styles.warningCard,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={description}
      accessibilityHint="Abre el partido"
    >
      <View style={styles.top}>
        <Text style={styles.place} numberOfLines={1}>
          {placeText(match)}
        </Text>
        <StateBadge state={state} />
      </View>

      <View style={styles.teams}>
        <View style={styles.team}>
          <TeamCrest name={match.team_nameL} logo={match.team_local_logo} muted={finished} />
          <Text style={styles.teamName} numberOfLines={2}>
            {match.team_nameL}
          </Text>
        </View>
        <View style={styles.center}>
          {score ? (
            <Text style={[styles.score, finished && styles.scoreMuted]}>{score}</Text>
          ) : (
            <Text style={styles.versus}>vs</Text>
          )}
          {penalties ? <Text style={styles.penalties}>{penalties}</Text> : null}
        </View>
        <View style={[styles.team, styles.teamRight]}>
          <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={2}>
            {match.team_nameV}
          </Text>
          <TeamCrest name={match.team_nameV} logo={match.team_visitor_logo} muted={finished} />
        </View>
      </View>

      {note ? <Text style={styles.note}>{note}</Text> : null}
    </Pressable>
  );
}

export default memo(MatchCard);

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm + 2,
    padding: spacing.md - 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  liveCard: { borderWidth: 2, borderColor: colors.primary },
  warningCard: { borderColor: colors.warningBorder, backgroundColor: colors.warningSurface },
  pressed: { opacity: 0.75 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  place: { flex: 1, fontSize: fontSize.small, color: colors.textMuted },
  teams: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  team: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  teamRight: { justifyContent: "flex-end" },
  teamName: { flexShrink: 1, fontSize: 15, fontWeight: "700", color: colors.text },
  teamNameRight: { textAlign: "right" },
  center: { alignItems: "center", minWidth: 56 },
  score: { fontSize: 22, fontWeight: "900", letterSpacing: 1, color: colors.text },
  scoreMuted: { fontSize: 20, color: colors.textMuted },
  versus: { fontSize: 14, fontWeight: "700", color: colors.textFaint },
  penalties: { fontSize: 11, color: colors.textMuted },
  note: { fontSize: fontSize.small, color: colors.warningText },
  byeCard: { flexDirection: "row", alignItems: "center", borderStyle: "dashed", backgroundColor: colors.background },
  byeName: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.textMuted },
  byeLabel: { fontSize: fontSize.small, fontWeight: "700", color: colors.textMuted },
});
