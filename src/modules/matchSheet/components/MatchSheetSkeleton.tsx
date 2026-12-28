import { StyleSheet, View } from "react-native";

import Skeleton from "../../../components/common/Skeleton";
import { spacing } from "../../../config/theme";

/** Forma de la planilla (dos equipos y el botón) mientras se descargan los jugadores. */
export default function MatchSheetSkeleton() {
  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[0, 1].map((key) => (
        <View key={key} style={styles.team}>
          <Skeleton width={32} height={32} radius={16} />
          <Skeleton height={14} style={styles.name} />
          <Skeleton width={56} height={12} />
        </View>
      ))}
      <Skeleton width={180} height={12} />
      <Skeleton height={48} radius={12} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  team: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  name: { flex: 1 },
});
