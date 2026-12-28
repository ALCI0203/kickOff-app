import { useEffect, useState } from "react";
import Svg, { Path } from "react-native-svg";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, darkColors, fontSize, radius, spacing } from "../../../../config/theme";
import TeamCrest from "../../../matches/components/TeamCrest";
import { clockLabel, type LiveClock, type LivePhase } from "../../domain/liveMatch";
import type { SyncState } from "../../services/matchSheetRepository";
import { TEAM_TONES, type TeamSide } from "./teamColors";

interface ScoreboardProps {
  local: { name: string; logo: string; goals: number };
  visit: { name: string; logo: string; goals: number };
  live?: LiveClock;
  phase: LivePhase;
  minutesPerHalf: number;
  sync: SyncState;
  sending: boolean;
  onRetry: () => void;
  /** Control del tiempo (Terminar 1er tiempo, Iniciar 2º tiempo, Terminar partido). */
  periodAction?: { label: string; icon: "pause" | "play" | "flag"; onPress: () => void } | null;
}

const PERIOD_ICONS = { pause: "M9 6v12M15 6v12", play: "M8 5.5v13l10-6.5z", flag: "M5 21V4M5 4h11l-2 4 2 4H5" };

/** Reloj que se actualiza cada segundo (solo este texto se vuelve a dibujar). */
function ClockText({ live, minutesPerHalf }: { live?: LiveClock; minutesPerHalf: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const label = clockLabel(live, now, minutesPerHalf);
  return (
    <View style={styles.clock} accessible accessibilityLabel={`${label.period} ${label.minute}`}>
      <Text style={styles.period}>{label.period}</Text>
      {label.minute ? <Text style={styles.minute}>{label.minute}</Text> : null}
    </View>
  );
}

function SyncLine({ sync, sending, onRetry }: { sync: SyncState; sending: boolean; onRetry: () => void }) {
  if (sending) {
    return (
      <View style={styles.syncRow} accessibilityLiveRegion="polite">
        <ActivityIndicator size="small" color={colors.accent} />
        <Text style={styles.syncText}>Enviando…</Text>
      </View>
    );
  }
  const unsent = sync.unsent ?? 0;
  const pendingText = `${unsent || 1} ${unsent === 1 || !unsent ? "cambio" : "cambios"} por enviar`;
  const view =
    sync.status === "synced"
      ? { dot: colors.accent, text: "Todo enviado" }
      : sync.status === "error"
        ? { dot: darkColors.error, text: sync.message || "No se pudo enviar" }
        : { dot: "#ffcf5c", text: sync.status === "pending" ? `Sin señal · ${pendingText}` : pendingText };
  return (
    <View style={styles.syncRow} accessibilityLiveRegion="polite">
      <View style={[styles.dot, { backgroundColor: view.dot }]} />
      <Text style={styles.syncText} numberOfLines={2}>
        {view.text}
      </Text>
      {sync.status === "pending" || sync.status === "error" ? (
        <Pressable onPress={onRetry} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.retry}>Reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** La boleta del partido: marcador grande, reloj y estado del envío. */
export default function Scoreboard({
  local,
  visit,
  live,
  phase,
  minutesPerHalf,
  sync,
  sending,
  onRetry,
  periodAction,
}: ScoreboardProps) {
  const team = (data: ScoreboardProps["local"], side: TeamSide) => (
    <View style={styles.team}>
      <TeamCrest name={data.name} logo={data.logo} size={44} />
      <Text style={styles.teamName} numberOfLines={2}>
        {data.name}
      </Text>
      <View style={[styles.teamLine, { backgroundColor: TEAM_TONES[side].onDark }]} />
    </View>
  );

  return (
    <View style={styles.board}>
      <View style={styles.row}>
        {team(local, "local")}
        <View style={styles.center}>
          <Text
            style={styles.score}
            accessibilityLabel={`${local.name} ${local.goals}, ${visit.name} ${visit.goals}`}
            accessibilityLiveRegion="polite"
          >
            {local.goals} - {visit.goals}
          </Text>
          {phase === "not_started" ? <Text style={styles.period}>Sin iniciar</Text> : <ClockText live={live} minutesPerHalf={minutesPerHalf} />}
          {periodAction ? (
            <Pressable
              onPress={periodAction.onPress}
              accessibilityRole="button"
              accessibilityLabel={periodAction.label}
              hitSlop={6}
              style={({ pressed }) => [styles.periodButton, pressed && styles.periodButtonPressed]}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                <Path d={PERIOD_ICONS[periodAction.icon]} />
              </Svg>
              <Text style={styles.periodButtonText}>{periodAction.label}</Text>
            </Pressable>
          ) : null}
        </View>
        {team(visit, "visit")}
      </View>
      <SyncLine sync={sync} sending={sending} onRetry={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: darkColors.background,
  },
  row: { flexDirection: "row", alignItems: "center" },
  team: { flex: 1, alignItems: "center", gap: spacing.xs },
  teamName: { fontSize: 14, fontWeight: "700", color: darkColors.text, textAlign: "center" },
  teamLine: { width: 28, height: 3, borderRadius: 2, marginTop: 2 },
  periodButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.sm,
    minHeight: 36,
    paddingHorizontal: spacing.md - 4,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  periodButtonPressed: { backgroundColor: "rgba(211, 250, 115, 0.15)" },
  periodButtonText: { fontSize: 13, fontWeight: "700", color: colors.accent },
  center: { alignItems: "center", minWidth: 150 },
  score: { fontSize: 44, fontWeight: "800", color: darkColors.text, fontVariant: ["tabular-nums"] },
  clock: { flexDirection: "row", alignItems: "baseline", gap: spacing.sm },
  period: { fontSize: fontSize.small, fontWeight: "600", color: darkColors.textMuted },
  minute: { fontSize: 20, fontWeight: "800", color: colors.accent, fontVariant: ["tabular-nums"] },
  syncRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  syncText: { flex: 1, fontSize: fontSize.small, color: darkColors.textMuted },
  retry: { fontSize: fontSize.small, fontWeight: "800", color: colors.accent },
});
