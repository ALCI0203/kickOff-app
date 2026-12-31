import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import BottomSheet from "../../../../components/common/BottomSheet";
import Button from "../../../../components/common/Button";
import ConfirmDialog from "../../../../components/common/ConfirmDialog";
import EmptyState from "../../../../components/common/EmptyState";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import TeamCrest from "../../../matches/components/TeamCrest";
import { buildTimeline, type TimelineEntry } from "../../domain/liveMatch";
import {
  closeBlockReason,
  requiredRoles,
  ROLE_LABELS,
  type MatchResult,
  type MatchSignature,
  type SignatureRole,
} from "../../domain/matchClose";
import { computeScore } from "../../domain/matchSheet";
import { useMatchSheet } from "../../hooks/useMatchSheet";
import { TEAM_TONES } from "../live/teamColors";
import SignatureModal from "./SignatureModal";

/** Acta del partido: revisar, observaciones, partido no terminado, firmas y cierre. */
export default function CloseScreen({ calendarId }: { calendarId: string }) {
  const match = useMatchSheet(calendarId);
  const { sheet, calendar, settings, state, close, closed } = match;
  const [signing, setSigning] = useState<SignatureRole | null>(null);
  const [resultOpen, setResultOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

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
    return <EmptyState title="Primero prepara el partido" message="Vuelve a la ficha del partido." actionLabel="Volver" onAction={() => router.back()} />;
  }
  if (match.phase !== "finished" && !closed) {
    return (
      <EmptyState
        title="El partido no ha terminado"
        message="Termina el partido en la pantalla en vivo para revisar y cerrar el acta."
        actionLabel="Volver"
        onAction={() => router.back()}
      />
    );
  }

  const score = computeScore(state.events, calendar.team_local_id, calendar.team_visit_id);
  const roles = requiredRoles(settings.signaturesInReport);
  const blocked = closeBlockReason(close, settings.signaturesInReport);
  const teamName = (teamId?: string) => (teamId === calendar.team_local_id ? calendar.team_local_name : calendar.team_visit_name);
  const resultLabel =
    close.result === "no_show"
      ? close.teamForfeit
        ? `No se presentó ${teamName(close.teamForfeit)}`
        : "No se presentó un equipo"
      : close.result === "abandoned"
        ? "Partido abandonado"
        : "Final";

  /* ---------- Resumen por equipo ---------- */
  const teamBlock = (side: "local" | "visit") => {
    const teamId = side === "local" ? calendar.team_local_id : calendar.team_visit_id;
    const sheetOf = side === "local" ? match.local : match.visit;
    const entries = timeline.filter((entry) => entry.side === side).reverse();
    const group = (types: string[]) => entries.filter((entry) => types.includes(entry.event.event_type));
    const line = (entry: TimelineEntry) => (
      <Text key={entry.event.event_id} style={styles.item}>
        <Text style={styles.itemMinute}>{entry.minuteLabel || "—"} </Text>
        {entry.title === "Gol" ? "" : `${entry.title} · `}
        {entry.lines.join(" · ")}
      </Text>
    );
    const played = (sheetOf?.starters.length ?? 0) + (sheetOf?.changes.length ?? 0);
    const sections: [string, TimelineEntry[]][] = [
      ["Goles", group(["goal"])],
      ["Tarjetas", group(["yellow", "second_yellow", "red"])],
      ["Cambios", group(["substitution"])],
    ];
    return (
      <View style={styles.team} key={teamId}>
        <View style={styles.teamHead}>
          <TeamCrest name={teamName(teamId)} logo={side === "local" ? calendar.team_logo_local : calendar.team_logo_visit} size={28} />
          <Text style={[styles.teamName, { color: TEAM_TONES[side].text }]} numberOfLines={1}>
            {teamName(teamId)}
          </Text>
          <Text style={styles.played}>Jugaron {played}</Text>
        </View>
        {sections.map(([title, list]) =>
          list.length ? (
            <View key={title} style={styles.group}>
              <Text style={styles.groupTitle}>{title}</Text>
              {list.map(line)}
            </View>
          ) : null,
        )}
        {!entries.length ? <Text style={styles.muted}>Sin goles, tarjetas ni cambios.</Text> : null}
      </View>
    );
  };

  /* ---------- Firmas ---------- */
  const signatureRow = (role: SignatureRole) => {
    const signature: MatchSignature | undefined = close.signatures[role];
    const status = signature ? (signature.refused ? `Se negó a firmar · ${signature.signer_name}` : signature.signer_name) : "Falta firmar";
    return (
      <View key={role} style={styles.signRow}>
        <View style={styles.signText}>
          <Text style={styles.signRole}>{ROLE_LABELS[role]}</Text>
          <Text style={[styles.signStatus, !signature && styles.signMissing]} numberOfLines={1}>
            {status}
          </Text>
        </View>
        {signature?.svg_path && signature.svg_width ? (
          <Svg width={72} height={36} viewBox={`0 0 ${signature.svg_width} ${signature.svg_height}`}>
            <Path d={signature.svg_path} stroke={colors.text} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
        {!closed ? (
          <Pressable onPress={() => setSigning(role)} accessibilityRole="button" accessibilityLabel={`${signature ? "Cambiar" : "Firmar"}: ${ROLE_LABELS[role]}`} style={styles.signButton}>
            <Text style={styles.signButtonText}>{signature ? "Cambiar" : "Firmar"}</Text>
          </Pressable>
        ) : null}
      </View>
    );
  };

  /* ---------- Estado del envío del acta ---------- */
  const sendState = () => {
    if (match.sending) return { tone: styles.stateInfo, title: "Enviando el acta…", text: "", retry: false };
    switch (sheet.closeSync.status) {
      case "synced":
        return { tone: styles.stateOk, title: "Acta enviada", text: "El resultado ya está en el sistema.", retry: false };
      case "error":
        return { tone: styles.stateError, title: "No se pudo enviar el acta", text: sheet.closeSync.message ?? "", retry: true };
      default:
        return {
          tone: styles.stateWait,
          title: "Acta cerrada · en espera de señal",
          text: "Se enviará sola al volver la conexión. No cierres sesión hasta que diga «Acta enviada».",
          retry: true,
        };
    }
  };

  const setResult = (result: MatchResult, teamForfeit?: string) => match.updateClose({ result, teamForfeit });

  return (
    <SafeAreaView style={styles.safe} edges={["bottom", "left", "right"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.board}>
          <Text style={styles.boardLabel}>{resultLabel}</Text>
          <View style={styles.boardRow}>
            <Text style={styles.boardTeam} numberOfLines={2}>{calendar.team_local_name}</Text>
            <Text style={styles.boardScore}>
              {score.local} - {score.visit}
            </Text>
            <Text style={styles.boardTeam} numberOfLines={2}>{calendar.team_visit_name}</Text>
          </View>
        </View>

        {closed ? (
          <View style={[styles.state, sendState().tone]} accessibilityLiveRegion="polite">
            <Text style={styles.stateTitle}>{sendState().title}</Text>
            {sendState().text ? <Text style={styles.stateText}>{sendState().text}</Text> : null}
            {sendState().retry && !match.sending ? (
              <Pressable onPress={() => void match.retry()} accessibilityRole="button" hitSlop={8}>
                <Text style={styles.link}>Reintentar</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <Pressable onPress={() => router.back()} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.link}>Corregir algo en la planilla</Text>
          </Pressable>
        )}

        <Text style={styles.section}>Revisa el acta</Text>
        {teamBlock("local")}
        {teamBlock("visit")}

        <Text style={styles.section}>Observaciones</Text>
        <TextInput
          value={close.observations}
          onChangeText={(observations) => match.updateClose({ observations })}
          editable={!closed}
          placeholder="Opcional: lesiones, incidentes, retrasos…"
          placeholderTextColor={colors.textFaint}
          multiline
          style={styles.observations}
          accessibilityLabel="Observaciones del vocal"
        />
        {!closed ? (
          <Pressable onPress={() => setResultOpen(true)} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.linkMuted}>
              {close.result === "normal" ? "El partido no se terminó" : `Cambiar: ${resultLabel.toLowerCase()}`}
            </Text>
          </Pressable>
        ) : null}

        {roles.length ? (
          <>
            <Text style={styles.section}>Firmas</Text>
            <View style={styles.signList}>{roles.map(signatureRow)}</View>
          </>
        ) : null}
      </ScrollView>

      {!closed ? (
        <View style={styles.footer}>
          {blocked ? <Text style={styles.blocked}>{blocked}</Text> : null}
          <Button title="Cerrar el acta" onPress={() => setConfirm(true)} disabled={Boolean(blocked)} />
        </View>
      ) : null}

      <SignatureModal
        role={signing}
        current={signing ? close.signatures[signing] : undefined}
        onSave={(signature) => {
          match.saveSignature(signature);
          setSigning(null);
        }}
        onClose={() => setSigning(null)}
      />

      <BottomSheet visible={resultOpen} title="¿Cómo terminó el partido?" onClose={() => setResultOpen(false)}>
        {[
          { key: "normal" as const, label: "Se jugó completo" },
          { key: "no_show_local" as const, label: `No se presentó ${calendar.team_local_name}` },
          { key: "no_show_visit" as const, label: `No se presentó ${calendar.team_visit_name}` },
          { key: "abandoned" as const, label: "Se abandonó a mitad del partido" },
        ].map((option) => {
          const selected =
            option.key === "normal"
              ? close.result === "normal"
              : option.key === "abandoned"
                ? close.result === "abandoned"
                : close.result === "no_show" &&
                  close.teamForfeit === (option.key === "no_show_local" ? calendar.team_local_id : calendar.team_visit_id);
          return (
            <Pressable
              key={option.key}
              onPress={() =>
                option.key === "normal"
                  ? setResult("normal")
                  : option.key === "abandoned"
                    ? setResult("abandoned")
                    : setResult("no_show", option.key === "no_show_local" ? calendar.team_local_id : calendar.team_visit_id)
              }
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
        {close.result === "no_show" ? (
          <Text style={styles.muted}>El equipo que no se presentó pierde el partido según las reglas del campeonato.</Text>
        ) : null}
        {close.result === "abandoned" ? (
          <TextInput
            value={close.abandonReason ?? ""}
            onChangeText={(abandonReason) => match.updateClose({ abandonReason })}
            placeholder="Motivo del abandono (opcional)"
            placeholderTextColor={colors.textFaint}
            multiline
            style={styles.observations}
            accessibilityLabel="Motivo del abandono"
          />
        ) : null}
        <Button title="Listo" onPress={() => setResultOpen(false)} />
      </BottomSheet>

      <ConfirmDialog
        visible={confirm}
        title="¿Cerrar el acta?"
        message="Después ya no se podrá editar en la app; solo desde la web. Si no hay señal, se enviará sola al volver la conexión."
        confirmLabel="Cerrar el acta"
        onConfirm={() => {
          setConfirm(false);
          match.closeMatch();
        }}
        onCancel={() => setConfirm(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  board: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.primary },
  boardLabel: { alignSelf: "center", fontSize: fontSize.small, fontWeight: "700", color: colors.accent },
  boardRow: { flexDirection: "row", alignItems: "center" },
  boardTeam: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.surface, textAlign: "center" },
  boardScore: { minWidth: 110, fontSize: 40, fontWeight: "800", color: colors.surface, textAlign: "center", fontVariant: ["tabular-nums"] },
  section: { fontSize: fontSize.subtitle, fontWeight: "800", color: colors.text, marginTop: spacing.xs },
  team: { gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  teamHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  teamName: { flex: 1, fontSize: fontSize.body, fontWeight: "800" },
  played: { fontSize: 12, color: colors.textMuted },
  group: { gap: 2 },
  groupTitle: { fontSize: 12, fontWeight: "800", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.4 },
  item: { fontSize: fontSize.small, color: colors.text },
  itemMinute: { fontWeight: "800", fontVariant: ["tabular-nums"] },
  muted: { fontSize: fontSize.small, color: colors.textMuted },
  observations: {
    minHeight: 96,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    fontSize: fontSize.body,
    color: colors.text,
    textAlignVertical: "top",
  },
  link: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
  linkMuted: { fontSize: fontSize.small, fontWeight: "700", color: colors.textMuted, textDecorationLine: "underline" },
  signList: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  signRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  signText: { flex: 1, gap: 2 },
  signRole: { fontSize: 12, fontWeight: "800", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.4 },
  signStatus: { fontSize: fontSize.body, color: colors.text },
  signMissing: { color: colors.warningText },
  signButton: { minHeight: 40, paddingHorizontal: spacing.md, borderRadius: 20, borderWidth: 1, borderColor: colors.border, justifyContent: "center" },
  signButtonText: { fontSize: fontSize.small, fontWeight: "700", color: colors.primary },
  footer: { gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  blocked: { fontSize: fontSize.small, color: colors.warningText },
  option: { minHeight: 52, justifyContent: "center", paddingHorizontal: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  optionSelected: { borderColor: colors.primary, borderWidth: 2, backgroundColor: colors.primarySoft },
  optionText: { fontSize: fontSize.body, color: colors.text },
  optionTextSelected: { fontWeight: "700", color: colors.primary },
  state: { gap: 4, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  stateOk: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  stateInfo: { backgroundColor: colors.neutralSoft, borderColor: colors.neutralSoft },
  stateWait: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder },
  stateError: { backgroundColor: colors.warningSurface, borderColor: colors.error },
  stateTitle: { fontSize: fontSize.body, fontWeight: "800", color: colors.text },
  stateText: { fontSize: fontSize.small, color: colors.text },
});
