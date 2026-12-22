import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import ChipGroup from "../../../components/common/ChipGroup";
import OptionSheet from "../../../components/common/OptionSheet";
import { colors, fontSize, spacing } from "../../../config/theme";
import type { useCalendarSelection } from "../hooks/useCalendarSelection";
import RoundStepper from "./RoundStepper";

interface CalendarHeaderProps {
  subtitle: string;
  selection: ReturnType<typeof useCalendarSelection>;
}

const roundSummary = (total: number, pending: number) => {
  if (total === 0) return "Sin partidos";
  const matches = `${total} ${total === 1 ? "partido" : "partidos"}`;
  return pending === 0 ? `${matches} · todos jugados` : `${matches} · ${pending} por jugar`;
};

export default function CalendarHeader({ subtitle, selection }: CalendarHeaderProps) {
  const [stageSheet, setStageSheet] = useState(false);
  const { stages, stage, series, serie, groups, group, round } = selection;
  const stageLabel = stage ? `Fase ${stage.calendar_stage}` : "";
  const playable = round?.matches.filter((match) => match.team_nameV?.trim()).length ?? 0;

  return (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.titles}>
          <Text style={styles.title} accessibilityRole="header">
            Partidos
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
        {stages.length > 1 ? (
          <Pressable
            style={styles.stageButton}
            onPress={() => setStageSheet(true)}
            accessibilityRole="button"
            accessibilityLabel={`${stageLabel}. Cambiar fase`}
          >
            <Text style={styles.stageText}>{stageLabel}</Text>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="m6 9 6 6 6-6" fill="none" stroke={colors.textMuted} strokeWidth={2} strokeLinecap="round" />
            </Svg>
          </Pressable>
        ) : null}
      </View>

      {series.length > 1 ? (
        <ChipGroup
          label="Serie"
          options={series.map((item) => ({ key: item.stage_category_id, label: item.category_name }))}
          selectedKey={serie?.stage_category_id}
          onSelect={selection.selectSerie}
        />
      ) : null}

      {groups.length > 0 ? (
        <ChipGroup
          label="Grupo"
          options={groups.map((item) => ({ key: item, label: `Grupo ${item}` }))}
          selectedKey={group}
          onSelect={selection.selectGroup}
        />
      ) : null}

      {round ? (
        <RoundStepper
          title={round.title}
          summary={roundSummary(playable, round.pending)}
          isCurrent={selection.isCurrentRound}
          hasPrevious={selection.hasPrevious}
          hasNext={selection.hasNext}
          onPrevious={selection.goPrevious}
          onNext={selection.goNext}
          onCurrent={selection.goToCurrent}
        />
      ) : null}

      <OptionSheet
        visible={stageSheet}
        title="Fase"
        options={stages.map((item) => ({ key: String(item.calendar_stage), label: `Fase ${item.calendar_stage}` }))}
        selectedKey={stage ? String(stage.calendar_stage) : undefined}
        onSelect={(key) => selection.selectStage(Number(key))}
        onClose={() => setStageSheet(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.md - 2,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm + 4,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  titles: { flex: 1, gap: 2 },
  title: { fontSize: fontSize.title, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: 14, color: colors.textMuted },
  stageButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stageText: { fontSize: 14, fontWeight: "500", color: colors.text },
});
