import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import dayjs from "../../../../config/dayjs";
import { colors, fontSize, radius, spacing } from "../../../../config/theme";
import type { TimelineEntry, TimelineMarker, TimelineRow } from "../../domain/liveMatch";
import { BallGlyph, CardGlyph, SwapGlyph } from "./LiveGlyphs";
import { TEAM_TONES } from "./teamColors";

interface TimelineProps {
  rows: TimelineRow[];
  localName: string;
  visitName: string;
  onPress: (entry: TimelineEntry) => void;
}

const glyph = (entry: TimelineEntry) => {
  switch (entry.event.event_type) {
    case "goal":
      return <BallGlyph size={18} color={TEAM_TONES[entry.side].main} />;
    case "substitution":
      return <SwapGlyph size={18} color={colors.textMuted} />;
    case "yellow":
      return <CardGlyph kind="yellow" height={16} />;
    case "second_yellow":
      return <CardGlyph kind="double" height={16} />;
    default:
      return <CardGlyph kind="red" height={16} />;
  }
};

/** Íconos de los separadores (inicio, pausa, final). */
function MarkerGlyph({ id }: { id: TimelineMarker["id"] }) {
  const d =
    id === "half_time"
      ? "M9 6v12M15 6v12"
      : id === "end"
        ? "M5 21V4M5 4h11l-2 4 2 4H5"
        : "M8 5.5v13l10-6.5z";
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Path d={d} />
    </Svg>
  );
}

function EventContent({ entry, align }: { entry: TimelineEntry; align: "left" | "right" }) {
  const right = align === "right";
  return (
    <View style={[styles.content, right && styles.contentRight]}>
      <View style={[styles.titleRow, right && styles.titleRowRight]}>
        {glyph(entry)}
        <Text style={styles.title} numberOfLines={1}>
          {entry.title}
        </Text>
      </View>
      {entry.lines.map((line) => (
        <Text key={line} style={[styles.line, right && styles.textRight]} numberOfLines={1}>
          {line}
        </Text>
      ))}
    </View>
  );
}

/**
 * Planilla del partido como el acta en papel: el minuto al centro,
 * lo del local a la izquierda y lo de la visita a la derecha. Lo más reciente arriba.
 */
export default function Timeline({ rows, localName, visitName, onPress }: TimelineProps) {
  const hasEvents = rows.some((row) => row.kind === "event");

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={[styles.headerName, { color: TEAM_TONES.local.text }]} numberOfLines={1}>
          {localName}
        </Text>
        <View style={styles.axis} />
        <Text style={[styles.headerName, styles.textRight, { color: TEAM_TONES.visit.text }]} numberOfLines={1}>
          {visitName}
        </Text>
      </View>

      <View style={styles.list}>
        {!hasEvents ? <Text style={styles.empty}>Aún no hay incidencias. Usa los botones de cada equipo.</Text> : null}
        {rows.map((row) => {
          if (row.kind === "marker") {
            const { marker } = row;
            return (
              <View key={marker.id} style={styles.marker} accessible accessibilityLabel={`${marker.label}, ${dayjs(marker.at).format("HH:mm")}`}>
                <MarkerGlyph id={marker.id} />
                <Text style={styles.markerText}>
                  {marker.label} · {dayjs(marker.at).format("HH:mm")}
                </Text>
              </View>
            );
          }
          const { entry } = row;
          const tone = TEAM_TONES[entry.side];
          const team = entry.side === "local" ? localName : visitName;
          return (
            <Pressable
              key={entry.event.event_id}
              onPress={() => onPress(entry)}
              accessibilityRole="button"
              accessibilityLabel={`${entry.minuteLabel} ${entry.title}, ${entry.detail}, ${team}. Tocar para corregir.`}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.side}>{entry.side === "local" ? <EventContent entry={entry} align="left" /> : null}</View>
              <View style={[styles.minute, { backgroundColor: tone.soft }]}>
                <Text style={[styles.minuteText, { color: tone.text }]}>{entry.minuteLabel || "—"}</Text>
              </View>
              <View style={styles.side}>{entry.side === "visit" ? <EventContent entry={entry} align="right" /> : null}</View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const AXIS = 58;

const styles = StyleSheet.create({
  wrap: { gap: spacing.xs },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.sm },
  headerName: { flex: 1, fontSize: 12, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase" },
  axis: { width: AXIS },
  list: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  pressed: { backgroundColor: colors.neutralSoft },
  side: { flex: 1, minWidth: 0 },
  minute: { width: AXIS - 8, marginHorizontal: 4, paddingVertical: 4, borderRadius: 8, alignItems: "center" },
  minuteText: { fontSize: 15, fontWeight: "800", fontVariant: ["tabular-nums"] },
  content: { gap: 1, maxWidth: "100%" },
  contentRight: { alignItems: "flex-end" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%" },
  titleRowRight: { flexDirection: "row-reverse" },
  title: { flexShrink: 1, fontSize: 14, fontWeight: "700", color: colors.text },
  line: { fontSize: 13, color: colors.text },
  textRight: { textAlign: "right" },
  marker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.neutralSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
  markerText: { fontSize: 12, fontWeight: "600", color: colors.textMuted },
  empty: { fontSize: fontSize.small, color: colors.textMuted, textAlign: "center", padding: spacing.md },
});
