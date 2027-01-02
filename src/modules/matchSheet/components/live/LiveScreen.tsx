import { Stack, router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import BottomSheet from "../../../../components/common/BottomSheet";
import Button from "../../../../components/common/Button";
import ConfirmDialog from "../../../../components/common/ConfirmDialog";
import EmptyState from "../../../../components/common/EmptyState";
import TopProgressBar from "../../../../components/common/TopProgressBar";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import { chargesOf, formatMoney, teamDebtTotal } from "../../domain/debts";
import {
  buildTimeline,
  buildTimelineRows,
  currentPeriod,
  onFieldRows,
  removalBlockReason,
  removalWarning,
  type TimelineEntry,
} from "../../domain/liveMatch";
import { computeScore, fullName, type TeamSheet } from "../../domain/matchSheet";
import { liveSyncOf, useMatchSheet } from "../../hooks/useMatchSheet";
import EditEventSheet from "./EditEventSheet";
import EventSheet, { type EventSheetResult, type LiveAction } from "./EventSheet";
import type { GridPlayer } from "./PlayerGrid";
import Scoreboard from "./Scoreboard";
import TeamActions from "./TeamActions";
import Timeline from "./Timeline";

type Confirm = "half" | "end" | null;

/** Partido en vivo: boleta, botones por equipo y la planilla de lo que va pasando. */
export default function LiveScreen({ calendarId }: { calendarId: string }) {
  const match = useMatchSheet(calendarId, undefined, { autoRefresh: true });
  const { sheet, calendar, settings, phase, state } = match;
  const [open, setOpen] = useState<{ action: LiveAction; teamId: string; minute: number } | null>(null);
  const [editing, setEditing] = useState<TimelineEntry | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [debtNotice, setDebtNotice] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const timeline = useMemo(
    () => (calendar ? buildTimeline(state, calendar.team_local_id, settings.minutesPerHalf) : []),
    [state, calendar, settings.minutesPerHalf],
  );

  if (match.loading) {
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
        message="En la ficha del partido toca «Preparar partido»."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  if (phase === "not_started") {
    return (
      <EmptyState
        title="El partido aún no empieza"
        message="Arma la alineación y toca «Pitar el inicio»."
        actionLabel="Ir a la alineación"
        onAction={() => router.replace({ pathname: "/lineup/[id]", params: { id: calendarId } })}
      />
    );
  }

  const readOnly = !match.isLive;
  const score = computeScore(state.events, calendar.team_local_id, calendar.team_visit_id);
  const teamName = (teamId: string) => (teamId === calendar.team_local_id ? calendar.team_local_name : calendar.team_visit_name);
  const teamSheet = (teamId: string): TeamSheet => (teamId === calendar.team_local_id ? match.local! : match.visit!);

  const onField = (teamId: string): GridPlayer[] =>
    onFieldRows(teamSheet(teamId)).map((row) => ({
      player_id: row.player.player_id,
      dorsal: row.player.data_player_dorsal,
      lastName: row.player.player_last_name || row.player.player_name,
      booked: Boolean(row.yellow && !row.secondYellow),
    }));

  const bench = (teamId: string): GridPlayer[] => {
    if (settings.withSubstitutes) {
      return teamSheet(teamId).substitutes.map((row) => ({
        player_id: row.player.player_id,
        dorsal: row.player.data_player_dorsal,
        lastName: row.player.player_last_name || row.player.player_name,
      }));
    }
    const inSheet = new Set(state.lineup.map((player) => player.player_id));
    return match
      .candidates(teamId)
      .filter((candidate) => !inSheet.has(candidate.player.player_id))
      .map((candidate) => ({
        player_id: candidate.player.player_id,
        dorsal: candidate.player.data_player_dorsal,
        lastName: candidate.player.player_last_name || candidate.player.player_name,
        disabled: candidate.suspended,
        note: candidate.suspended ? "Sancionado" : undefined,
      }));
  };

  const openDebt = (teamId: string) =>
    router.push({ pathname: "/debt/[id]", params: { id: calendarId, team: teamId } });

  const openAction = (teamId: string, action: LiveAction) =>
    setOpen({ action, teamId, minute: match.minuteNow() });

  const confirmAction = ({ playerId, inId, minute }: EventSheetResult) => {
    if (!open) return;
    const player = state.lineup.find((item) => item.player_id === playerId);
    if (open.action === "goal") match.addGoal(playerId, minute);
    if (open.action === "substitution" && inId) match.addSubstitution(open.teamId, playerId, inId, minute);
    if (open.action === "yellow" || open.action === "red") {
      const expelled = match.addCard(playerId, open.action, minute);
      if (expelled && player) setNotice(`Expulsado: #${player.data_player_dorsal} ${fullName(player)}`);
    }
    setOpen(null);
  };

  const rows = buildTimelineRows(timeline, sheet.live);
  const last = state.events[state.events.length - 1];
  const lastEntry = last ? timeline.find((entry) => entry.event.event_id === last.event_id) : undefined;

  const periodAction = readOnly
    ? null
    : phase === "first"
      ? { label: "Terminar 1er tiempo", icon: "pause" as const, onPress: () => setConfirm("half") }
      : phase === "half_time"
        ? { label: "Iniciar 2º tiempo", icon: "play" as const, onPress: match.startSecondHalf }
        : phase === "second"
          ? { label: "Terminar partido", icon: "flag" as const, onPress: () => setConfirm("end") }
          : null;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <Stack.Screen
        options={{
          headerRight: readOnly
            ? undefined
            : () => (
                <Pressable
                  onPress={() => router.push({ pathname: "/lineup/[id]", params: { id: calendarId } })}
                  accessibilityRole="button"
                  accessibilityLabel="Alineación: sumar jugadores que llegaron"
                  hitSlop={8}
                  style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
                >
                  <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Circle cx={9} cy={8} r={3.5} />
                    <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M19 8v6M16 11h6" />
                  </Svg>
                  <Text style={styles.headerButtonText}>Alineación</Text>
                </Pressable>
              ),
        }}
      />
      <TopProgressBar visible={match.updating} label="Actualizando la planilla" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={match.refreshing}
            onRefresh={() => void match.refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Scoreboard
          local={{ name: calendar.team_local_name, logo: calendar.team_logo_local, goals: score.local }}
          visit={{ name: calendar.team_visit_name, logo: calendar.team_logo_visit, goals: score.visit }}
          live={sheet.live}
          phase={phase}
          minutesPerHalf={settings.minutesPerHalf}
          sync={liveSyncOf(sheet)}
          sending={match.sending}
          onRetry={() => void match.retry()}
          periodAction={periodAction}
        />

        {sheet.live?.estimated && !readOnly ? (
          <Text style={styles.closed}>
            El partido ya estaba en juego cuando se descargó: el reloj es aproximado. Revisa los minutos al registrar.
          </Text>
        ) : null}

        {readOnly ? (
          <View style={styles.closedBox}>
            <Text style={styles.closed}>El acta está cerrada: la planilla solo se puede ver.</Text>
            {match.closed ? (
              <Button title="Ver el acta" onPress={() => router.push({ pathname: "/close/[id]", params: { id: calendarId } })} />
            ) : null}
          </View>
        ) : phase !== "finished" ? null : (
          <View style={styles.finished}>
            <Text style={styles.finishedTitle}>Partido terminado</Text>
            <Text style={styles.finishedText}>Revisa la planilla, anota observaciones, firmen y cierra el acta.</Text>
            <Button title="Revisar el acta" onPress={() => router.push({ pathname: "/close/[id]", params: { id: calendarId } })} />
          </View>
        )}

        {!readOnly ? (
          <View style={styles.teams}>
            <TeamActions
              name={calendar.team_local_name}
              side="local"
              disabled={false}
              starters={match.local?.starters.length ?? 0}
              maxStarters={settings.playersOnField}
              onAction={(action) => openAction(calendar.team_local_id, action)}
              debt={teamDebtTotal(match.debts, calendar.team_local_id) || undefined}
              onDebt={() => openDebt(calendar.team_local_id)}
            />
            <TeamActions
              name={calendar.team_visit_name}
              side="visit"
              disabled={false}
              starters={match.visit?.starters.length ?? 0}
              maxStarters={settings.playersOnField}
              onAction={(action) => openAction(calendar.team_visit_id, action)}
              debt={teamDebtTotal(match.debts, calendar.team_visit_id) || undefined}
              onDebt={() => openDebt(calendar.team_visit_id)}
            />
          </View>
        ) : null}

        <View style={styles.sheetHead}>
          <Text style={styles.sheetTitle}>Planilla del partido</Text>
          {!readOnly && lastEntry ? (
            <Pressable
              onPress={() => match.removeEvent(lastEntry.event.event_id)}
              accessibilityRole="button"
              accessibilityLabel={`Deshacer lo último: ${lastEntry.title}, ${lastEntry.detail}`}
              hitSlop={8}
              style={styles.undo}
            >
              <Text style={styles.undoText}>Deshacer lo último</Text>
            </Pressable>
          ) : null}
        </View>
        <Timeline
          rows={rows}
          localName={calendar.team_local_name}
          visitName={calendar.team_visit_name}
          onPress={setEditing}
        />
      </ScrollView>

      {notice ? (
        <View style={styles.toast} accessibilityLiveRegion="assertive" pointerEvents="none">
          <Text style={styles.toastText}>{notice}</Text>
        </View>
      ) : null}

      <EventSheet
        action={open?.action ?? null}
        teamName={open ? teamName(open.teamId) : ""}
        onField={open ? onField(open.teamId) : []}
        bench={open?.action === "substitution" ? bench(open.teamId) : []}
        withSubstitutes={settings.withSubstitutes}
        defaultMinute={open?.minute ?? 1}
        period={currentPeriod(phase)}
        minutesPerHalf={settings.minutesPerHalf}
        onConfirm={confirmAction}
        onClose={() => setOpen(null)}
      />

      <EditEventSheet
        entry={editing}
        minutesPerHalf={settings.minutesPerHalf}
        blockReason={editing ? removalBlockReason(state, editing.event.event_id) : undefined}
        warning={editing ? removalWarning(state, editing.event.event_id) : undefined}
        readOnly={readOnly}
        onSaveMinute={(eventId, minute) => {
          match.setEventMinute(eventId, minute);
          setEditing(null);
        }}
        onDelete={(eventId) => {
          match.removeEvent(eventId);
          setEditing(null);
        }}
        onClose={() => setEditing(null)}
      />

      <BottomSheet
        visible={debtNotice}
        title="Deuda pendiente"
        subtitle="Aprovecha el entretiempo para cobrar."
        onClose={() => setDebtNotice(false)}
        footer={<Button title="Entendido" onPress={() => setDebtNotice(false)} />}
      >
        <View style={styles.debtList}>
          {[
            { id: calendar.team_local_id, name: calendar.team_local_name },
            { id: calendar.team_visit_id, name: calendar.team_visit_name },
          ].map((team) => {
            const total = teamDebtTotal(match.debts, team.id);
            if (!total) return null;
            const count = chargesOf(match.debts, team.id).length;
            return (
              <View key={team.id} style={styles.debtRow}>
                <View style={styles.debtInfo}>
                  <Text style={styles.debtTeam} numberOfLines={1}>{team.name}</Text>
                  <Text style={styles.debtAmount}>
                    Debe {formatMoney(total)} · {count} {count === 1 ? "cargo" : "cargos"}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setDebtNotice(false);
                    openDebt(team.id);
                  }}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.debtButton, pressed && { opacity: 0.7 }]}
                >
                  <Text style={styles.debtButtonText}>Ver detalle</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={confirm === "half"}
        title="¿Terminar el 1er tiempo?"
        message="El reloj se detiene hasta que inicies el 2º tiempo."
        confirmLabel="Sí, terminar"
        onConfirm={() => {
          match.endFirstHalf();
          setConfirm(null);
          // Aviso de deuda al terminar el 1er tiempo (para cobrar en el entretiempo).
          if (
            teamDebtTotal(match.debts, calendar.team_local_id) ||
            teamDebtTotal(match.debts, calendar.team_visit_id)
          )
            setDebtNotice(true);
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        visible={confirm === "end"}
        title="¿Terminar el partido?"
        message="El reloj se detiene. Podrás seguir corrigiendo la planilla antes de cerrar el acta."
        confirmLabel="Sí, terminar"
        danger
        onConfirm={() => {
          match.endMatch();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  teams: { flexDirection: "row", gap: spacing.md },
  closedBox: { gap: spacing.sm },
  debtList: { gap: spacing.sm },
  debtRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warningBorder,
    backgroundColor: colors.warningSurface,
  },
  debtInfo: { flex: 1, gap: 2 },
  debtTeam: { fontSize: fontSize.body, fontWeight: "800", color: colors.text },
  debtAmount: { fontSize: fontSize.small, fontWeight: "700", color: colors.warningText },
  debtButton: { minHeight: 40, justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.warningBorder },
  debtButtonText: { fontSize: fontSize.small, fontWeight: "800", color: colors.warningText },
  headerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerButtonPressed: { backgroundColor: colors.primarySoft },
  headerButtonText: { fontSize: 14, fontWeight: "700", color: colors.primary },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.xs },
  sheetTitle: { fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text },
  undo: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  undoText: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
  closed: {
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.neutralSoft,
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
  finished: {
    gap: 4,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  finishedTitle: { fontSize: fontSize.body, fontWeight: "800", color: colors.primary },
  finishedText: { fontSize: fontSize.small, color: colors.text },
  toast: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.error,
  },
  toastText: { fontSize: fontSize.body, fontWeight: "700", color: colors.surface, textAlign: "center" },
});