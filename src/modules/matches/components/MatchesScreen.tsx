import { useCallback, useMemo } from "react";
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "../../../components/common/EmptyState";
import dayjs from "../../../config/dayjs";
import { colors, fontSize, spacing } from "../../../config/theme";
import { useSlowNotice } from "../../../hooks/useSlowNotice";
import { useAppSelector } from "../../../store";
import { groupByDay } from "../domain/days";
import { useCalendar } from "../hooks/useCalendar";
import { useCalendarSelection } from "../hooks/useCalendarSelection";
import type { CalendarFullDetails } from "../interfaces/Calendar.interfaces";
import CalendarHeader from "./CalendarHeader";
import MatchCard from "./MatchCard";

export default function MatchesScreen() {
  const router = useRouter();
  const session = useAppSelector((state) => state.auth.session);
  const calendar = useCalendar();
  const selection = useCalendarSelection(calendar.stages, session?.championshipDay);
  const slow = useSlowNotice(calendar.status === "loading");

  const todayKey = dayjs().format("YYYY-MM-DD");
  const sections = useMemo(
    () => groupByDay(selection.round?.matches ?? [], todayKey),
    [selection.round, todayKey],
  );

  const openMatch = useCallback(
    (match: CalendarFullDetails) => router.push({ pathname: "/match/[id]", params: { id: match.calendar_id } }),
    [router],
  );

  const subtitle = [session?.categoryName, session?.championshipName].filter(Boolean).join(" · ");
  const updated = calendar.updatedAt ? dayjs(calendar.updatedAt).format("HH:mm") : null;

  if (calendar.status === "loading" || calendar.status === "idle") {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>{slow ? "Conectando con el servidor…" : "Cargando partidos…"}</Text>
      </SafeAreaView>
    );
  }

  if (calendar.status === "error") {
    return (
      <SafeAreaView style={[styles.safe, styles.centered]}>
        <EmptyState
          title="No se pudieron cargar los partidos"
          message={calendar.error ?? undefined}
          actionLabel="Reintentar"
          onAction={calendar.retry}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <CalendarHeader subtitle={subtitle} selection={selection} />

      <SectionList
        sections={sections}
        keyExtractor={(match) => match.calendar_id}
        renderItem={({ item }) => <MatchCard match={item} onPress={openMatch} />}
        renderSectionHeader={({ section }) => (
          <Text style={[styles.day, section.isToday && styles.today]} accessibilityRole="header">
            {section.title.toUpperCase()}
          </Text>
        )}
        ListHeaderComponent={
          calendar.offline ? (
            <Text style={styles.offline} accessibilityRole="alert">
              Sin conexión. Mostrando lo guardado{updated ? ` a las ${updated}` : ""}.
            </Text>
          ) : updated ? (
            <Text style={styles.updated}>Actualizado {updated} · desliza para actualizar</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <EmptyState
            title={calendar.stages.length ? "No hay partidos en esta jornada" : "Aún no hay partidos programados"}
            message="Cuando se programen, aparecerán aquí."
          />
        }
        ItemSeparatorComponent={() => <View style={styles.gap} />}
        SectionSeparatorComponent={() => <View style={styles.gap} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={calendar.refreshing}
            onRefresh={calendar.refresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.lg },
  loadingText: { fontSize: fontSize.body, color: colors.textMuted },
  list: { padding: spacing.md, paddingBottom: spacing.xl },
  gap: { height: spacing.sm + 2 },
  day: { fontSize: fontSize.small, fontWeight: "700", letterSpacing: 1, color: colors.textMuted },
  today: { color: colors.primary },
  updated: { marginBottom: spacing.sm, fontSize: 12, color: colors.textFaint },
  offline: {
    marginBottom: spacing.md,
    padding: spacing.sm + 4,
    borderRadius: 12,
    overflow: "hidden",
    fontSize: fontSize.small,
    fontWeight: "600",
    color: colors.warningText,
    backgroundColor: colors.warningSoft,
  },
});
