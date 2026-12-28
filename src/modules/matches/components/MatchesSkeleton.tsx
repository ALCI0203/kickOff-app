import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Skeleton from "../../../components/common/Skeleton";
import { colors, fontSize, radius, spacing } from "../../../config/theme";

/** Forma de la pantalla Partidos mientras llega el calendario por primera vez. */
export default function MatchesSkeleton({ slow }: { slow: boolean }) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View
        style={styles.content}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={slow ? "Conectando con el servidor" : "Cargando partidos"}
      >
        <View style={styles.header}>
          <View style={styles.titles}>
            <Skeleton width={150} height={26} radius={8} />
            <Skeleton width={190} height={13} />
          </View>
          <Skeleton width={84} height={36} radius={18} />
        </View>

        <View style={styles.chips}>
          <Skeleton width={86} height={34} radius={17} />
          <Skeleton width={86} height={34} radius={17} />
        </View>

        <View style={styles.stepper}>
          <Skeleton width={44} height={44} radius={22} />
          <Skeleton width={120} height={20} />
          <Skeleton width={44} height={44} radius={22} />
        </View>

        <Skeleton width={70} height={12} style={styles.day} />
        {[0, 1, 2].map((key) => (
          <View key={key} style={styles.card}>
            <Skeleton width={84} height={20} radius={10} style={styles.center} />
            <View style={styles.teams}>
              <View style={styles.team}>
                <Skeleton width={44} height={44} radius={22} />
                <Skeleton width={80} height={14} />
              </View>
              <Skeleton width={28} height={18} />
              <View style={styles.team}>
                <Skeleton width={44} height={44} radius={22} />
                <Skeleton width={80} height={14} />
              </View>
            </View>
            <Skeleton width={170} height={12} style={styles.center} />
          </View>
        ))}

        {slow ? (
          <Text style={styles.slow}>Conectando con el servidor… La primera vez puede tardar cerca de un minuto.</Text>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  titles: { gap: spacing.sm },
  chips: { flexDirection: "row", gap: spacing.sm },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  day: { marginTop: spacing.xs },
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  center: { alignSelf: "center" },
  teams: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  team: { alignItems: "center", gap: spacing.sm, width: 110 },
  slow: { fontSize: fontSize.small, color: colors.textMuted, textAlign: "center" },
});
