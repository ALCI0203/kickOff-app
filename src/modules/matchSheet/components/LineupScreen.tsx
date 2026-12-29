import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Button from "../../../components/common/Button";
import ConfirmDialog from "../../../components/common/ConfirmDialog";
import EmptyState from "../../../components/common/EmptyState";
import { colors, fontSize, radius, spacing } from "../../../config/theme";
import TeamCrest from "../../matches/components/TeamCrest";
import { MATCH_STATE } from "../../matches/domain/matchState";
import { startBlockReason } from "../domain/liveMatch";
import { currentChoices, hasEvents, type LineupCandidate, type LineupChoice, type TeamSheet } from "../domain/matchSheet";
import { useMatchSheet } from "../hooks/useMatchSheet";
import LineupRow from "./LineupRow";
import SyncStatus from "./SyncStatus";

type Side = "local" | "visit";

/** Alineación de los dos equipos, como la planilla de papel: una fila por jugador. */
export default function LineupScreen({ calendarId }: { calendarId: string }) {
  const matchSheet = useMatchSheet(calendarId);
  const { sheet, calendar, settings, editable, completing } = matchSheet;
  /** Se puede tocar T / – (antes de pitar, o para completar con el partido en juego). */
  const canEdit = editable || completing;
  const [side, setSide] = useState<Side>("local");
  const [confirmStart, setConfirmStart] = useState(false);

  const teamId = side === "local" ? calendar?.team_local_id : calendar?.team_visit_id;
  const teamSheet: TeamSheet | undefined = side === "local" ? matchSheet.local : matchSheet.visit;
  const candidates = useMemo(() => (teamId ? matchSheet.candidates(teamId) : []), [teamId, matchSheet]);
  const choices = useMemo(() => (teamSheet ? currentChoices(teamSheet) : {}), [teamSheet]);

  /**
   * Quién no se mueve desde aquí: los que entraron o salieron en un cambio y, con el partido
   * en juego, los que empezaron el partido o ya tienen goles o tarjetas.
   */
  const startersAtStart = sheet?.live?.startersAtStart;
  const locked = useMemo(() => {
    const reasons = new Map<string, string>();
    teamSheet?.changes.forEach((row) => reasons.set(row.player.player_id, "Entró en un cambio"));
    teamSheet?.starters.filter((row) => row.subOut).forEach((row) => reasons.set(row.player.player_id, "Salió en un cambio"));
    if (completing) {
      const atStart = new Set(startersAtStart ?? []);
      teamSheet?.starters.forEach((row) => {
        const id = row.player.player_id;
        if (reasons.has(id)) return;
        if (atStart.has(id)) reasons.set(id, "Empezó el partido");
        else if (hasEvents(row)) reasons.set(id, "Tiene goles o tarjetas");
      });
    }
    return reasons;
  }, [teamSheet, completing, startersAtStart]);

  const starters = teamSheet?.starters.length ?? 0;
  const substitutes = teamSheet?.substitutes.length ?? 0;
  const max = settings.playersOnField;
  const startersFull = starters >= max;

  const onChange = useCallback(
    (playerId: string, choice: LineupChoice) => {
      if (teamId) matchSheet.setChoice(teamId, playerId, choice);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teamId, matchSheet.setChoice],
  );

  const renderItem = useCallback(
    ({ item }: { item: LineupCandidate }) => {
      const id = item.player.player_id;
      const reason = locked.get(id);
      return (
        <LineupRow
          candidate={item}
          choice={reason === "Entró en un cambio" ? "-" : (choices[id] ?? "-")}
          withSubstitutes={settings.withSubstitutes}
          startersFull={startersFull}
          readOnly={!canEdit}
          lockedReason={reason}
          onChange={onChange}
        />
      );
    },
    [choices, locked, settings.withSubstitutes, startersFull, canEdit, onChange],
  );

  if (matchSheet.loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!sheet || !calendar) {
    return (
      <EmptyState
        title="Primero prepara el partido"
        message="En la ficha del partido toca «Preparar partido» para descargar los jugadores."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  const countFor = (teamSheetFor?: TeamSheet) => teamSheetFor?.starters.length ?? 0;
  const teams: { key: Side; name: string; logo: string; count: number }[] = [
    { key: "local", name: calendar.team_local_name, logo: calendar.team_logo_local, count: countFor(matchSheet.local) },
    { key: "visit", name: calendar.team_visit_name, logo: calendar.team_logo_visit, count: countFor(matchSheet.visit) },
  ];
  const hasLineup = sheet.lineup.length > 0;
  const startBlocked = startBlockReason(
    { name: calendar.team_local_name, starters: countFor(matchSheet.local) },
    { name: calendar.team_visit_name, starters: countFor(matchSheet.visit) },
    settings.minimumToStart,
  );
  const lockedMessage =
    calendar.calendar_state === MATCH_STATE.LIVE
      ? "El partido ya empezó: los cambios de jugadores se registran en vivo."
      : calendar.calendar_state === MATCH_STATE.FINISHED
        ? "Partido finalizado: la alineación solo se ve."
        : "Este partido no se puede editar en su estado actual.";

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {teams.map((team) => {
          const selected = team.key === side;
          return (
            <Pressable
              key={team.key}
              onPress={() => setSide(team.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={`${team.name}, ${team.count} de ${max} titulares`}
              style={[styles.tab, selected && styles.tabSelected]}
            >
              <TeamCrest name={team.name} logo={team.logo} size={28} />
              <View style={styles.tabText}>
                <Text style={[styles.tabName, selected && styles.tabNameSelected]} numberOfLines={1}>
                  {team.name}
                </Text>
                <Text style={[styles.tabCount, team.count === max && styles.tabCountFull]}>
                  {team.count} de {max}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {completing ? (
        <Text style={styles.completing}>
          Partido en juego: marca T a los que llegaron, hasta {max} titulares. Los que empezaron no se pueden quitar.
        </Text>
      ) : !editable ? (
        <Text style={styles.locked}>{lockedMessage}</Text>
      ) : (
        <View style={styles.hintRow}>
          <Text style={styles.hint}>
            {settings.withSubstitutes
              ? "Toca T para titular, S para suplente y – para los que no juegan."
              : `Toca T para los que inician el partido (máximo ${max}).`}
          </Text>
          <View style={styles.soon} accessible accessibilityLabel="Escanear carnés, próximamente">
            <Text style={styles.soonText}>Escanear carnés · Próximamente</Text>
          </View>
        </View>
      )}

      <FlatList
        data={candidates}
        keyExtractor={(item) => item.player.player_id}
        renderItem={renderItem}
        extraData={choices}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState title="Sin jugadores" message="Este equipo no tiene jugadores registrados. Agrégalos en la web." />
        }
      />

      <View style={styles.footer}>
        <View style={styles.footerTop}>
          <Text style={styles.count} accessibilityLiveRegion="polite">
            Titulares {starters} de {max}
            {settings.withSubstitutes ? ` · Suplentes ${substitutes}` : ""}
          </Text>
          {startersFull && canEdit ? <Text style={styles.full}>Completo</Text> : null}
        </View>
        <SyncStatus
          sync={sheet.lineupSync}
          sending={matchSheet.sending}
          hasLineup={hasLineup}
          onRetry={matchSheet.sendLineup}
        />
        {canEdit && sheet.lineupSync.status === "draft" ? (
          <Button title="Guardar alineación" onPress={matchSheet.sendLineup} loading={matchSheet.sending} />
        ) : editable ? (
          <>
            {startBlocked ? <Text style={styles.blocked}>{startBlocked}</Text> : null}
            <Button title="Pitar el inicio" onPress={() => setConfirmStart(true)} disabled={Boolean(startBlocked) || matchSheet.sending} />
          </>
        ) : matchSheet.isLive ? (
          <Button
            title="Volver al partido"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace({ pathname: "/live/[id]", params: { id: calendarId } })
            }
          />
        ) : null}
      </View>

      <ConfirmDialog
        visible={confirmStart}
        title="¿Pitar el inicio?"
        message="Empieza a correr el reloj. Después la alineación ya no se puede cambiar: los movimientos de jugadores se registran como cambios."
        confirmLabel="Pitar el inicio"
        onConfirm={() => {
          setConfirmStart(false);
          matchSheet.startMatch();
          router.replace({ pathname: "/live/[id]", params: { id: calendarId } });
        }}
        onCancel={() => setConfirmStart(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, paddingBottom: spacing.sm },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 56,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tabSelected: { borderColor: colors.primary, borderWidth: 2 },
  tabText: { flex: 1 },
  tabName: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
  tabNameSelected: { color: colors.text, fontWeight: "700" },
  tabCount: { fontSize: 12, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  tabCountFull: { color: colors.primary, fontWeight: "700" },
  hintRow: { gap: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  hint: { fontSize: fontSize.small, color: colors.textMuted },
  soon: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
  },
  soonText: { fontSize: 12, color: colors.textMuted },
  locked: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.warningSurface,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    fontSize: fontSize.small,
    color: colors.warningText,
  },
  list: { paddingBottom: spacing.md },
  footer: {
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  footerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  count: { fontSize: fontSize.body, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  full: { fontSize: 12, fontWeight: "700", color: colors.primary },
  blocked: { fontSize: fontSize.small, color: colors.warningText },
  completing: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    fontSize: fontSize.small,
    color: colors.text,
  },
});