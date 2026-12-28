import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import Button from "../../../components/common/Button";
import TopProgressBar from "../../../components/common/TopProgressBar";
import dayjs from "../../../config/dayjs";
import { colors, fontSize, radius, spacing } from "../../../config/theme";
import { useSlowNotice } from "../../../hooks/useSlowNotice";
import TeamCrest from "../../matches/components/TeamCrest";
import { MATCH_STATE } from "../../matches/domain/matchState";
import type { TeamSheet } from "../domain/matchSheet";
import { useMatchSheet } from "../hooks/useMatchSheet";
import MatchSheetSkeleton from "./MatchSheetSkeleton";
import SyncStatus from "./SyncStatus";

interface MatchSheetSectionProps {
  calendarId: string;
  /** Estado según la lista de partidos (por si aún no se preparó). */
  calendarState: number;
}

/** Bloque "Planilla del partido" en la ficha: preparar, ver cómo va la alineación y abrirla. */
export default function MatchSheetSection({ calendarId, calendarState }: MatchSheetSectionProps) {
  const matchSheet = useMatchSheet(calendarId);
  const { sheet, calendar, settings } = matchSheet;
  const slow = useSlowNotice(matchSheet.preparing);
  const state = calendar?.calendar_state ?? calendarState;
  const blocked = state === MATCH_STATE.SUSPENDED || state === MATCH_STATE.POSTPONED;

  if (matchSheet.loading) return null;

  if (!sheet || !calendar) {
    if (blocked) {
      return (
        <View style={styles.card}>
          <Text style={styles.title}>Planilla del partido</Text>
          <Text style={styles.text}>
            El partido está {state === MATCH_STATE.SUSPENDED ? "suspendido" : "pospuesto"}. Podrás prepararlo cuando
            vuelva a estar programado.
          </Text>
        </View>
      );
    }
    if (matchSheet.preparing) {
      return (
        <View style={styles.card} accessible accessibilityRole="progressbar" accessibilityLabel="Descargando jugadores">
          <Text style={styles.title}>Planilla del partido</Text>
          <MatchSheetSkeleton />
          <Text style={styles.note}>
            {slow ? "El servidor está despertando, puede tardar hasta un minuto…" : "Descargando jugadores…"}
          </Text>
        </View>
      );
    }
    return (
      <View style={styles.card}>
        <Text style={styles.title}>Planilla del partido</Text>
        <Text style={styles.text}>
          {state === MATCH_STATE.FINISHED
            ? "Descarga la planilla para ver la alineación de este partido."
            : "Descarga los jugadores de los dos equipos. Después podrás armar la alineación aunque no haya señal."}
        </Text>
        <Button
          title={state === MATCH_STATE.FINISHED ? "Ver planilla" : "Preparar partido"}
          onPress={matchSheet.prepare}
        />
        {matchSheet.prepareError ? <Text style={styles.error}>{matchSheet.prepareError}</Text> : null}
      </View>
    );
  }

  const max = settings.playersOnField;
  const teamLine = (name: string, logo: string, teamSheet?: TeamSheet) => {
    const starters = teamSheet?.starters.length ?? 0;
    return (
      <View style={styles.team} key={name}>
        <TeamCrest name={name} logo={logo} size={32} />
        <Text style={styles.teamName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[styles.teamCount, starters === max && styles.teamCountFull]}>
          {starters ? `${starters} de ${max}` : "Sin titulares"}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <TopProgressBar visible={matchSheet.preparing} label="Actualizando jugadores" />
      <View style={styles.headRow}>
        <Text style={styles.title}>Planilla del partido</Text>
        <Text style={styles.ready}>Lista sin señal</Text>
      </View>

      <View style={styles.teams}>
        {teamLine(calendar.team_local_name, calendar.team_logo_local, matchSheet.local)}
        {teamLine(calendar.team_visit_name, calendar.team_logo_visit, matchSheet.visit)}
      </View>

      {matchSheet.isLive ? (
        <SyncStatus
          sync={sheet.eventsSync}
          sending={matchSheet.sending}
          hasLineup
          labels={{ synced: "Planilla enviada", draft: "Hay cambios por enviar." }}
          onRetry={() => void matchSheet.sync()}
        />
      ) : (
        <SyncStatus
          sync={sheet.lineupSync}
          sending={matchSheet.sending}
          hasLineup={sheet.lineup.length > 0}
          onRetry={matchSheet.sendLineup}
        />
      )}

      {matchSheet.isLive || sheet.live ? (
        <Button
          title={matchSheet.isLive ? "Ir al partido en vivo" : "Ver planilla del partido"}
          onPress={() => router.push({ pathname: "/live/[id]", params: { id: calendarId } })}
        />
      ) : (
        <Button
          title={matchSheet.editable ? "Alineación" : "Ver alineación"}
          onPress={() => router.push({ pathname: "/lineup/[id]", params: { id: calendarId } })}
        />
      )}

      <View style={styles.footRow}>
        <Text style={styles.note}>Descargada {dayjs(sheet.preparedAt).format("D MMM, HH:mm")}</Text>
        <Pressable
          onPress={matchSheet.prepare}
          disabled={matchSheet.preparing}
          accessibilityRole="button"
          accessibilityLabel="Actualizar jugadores"
          hitSlop={8}
        >
          <Text style={styles.link}>{matchSheet.preparing ? "Actualizando…" : "Actualizar jugadores"}</Text>
        </Pressable>
      </View>
      {matchSheet.prepareError ? <Text style={styles.error}>{matchSheet.prepareError}</Text> : null}


    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  headRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  title: { fontSize: fontSize.subtitle, fontWeight: "700", color: colors.text },
  ready: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: "hidden",
  },
  text: { fontSize: fontSize.body, color: colors.textMuted },
  teams: { gap: spacing.sm },
  team: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  teamName: { flex: 1, fontSize: fontSize.body, fontWeight: "600", color: colors.text },
  teamCount: { fontSize: fontSize.small, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  teamCountFull: { color: colors.primary, fontWeight: "700" },
  footRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  note: { flexShrink: 1, fontSize: 12, color: colors.textMuted },
  link: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
  error: { fontSize: fontSize.small, color: colors.error },
});
