import { useLocalSearchParams } from "expo-router";
import { StyleSheet, View } from "react-native";

import { colors } from "../../config/theme";
import MatchDetail from "../../modules/matches/components/MatchDetail";

export default function MatchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <View style={styles.screen}>
      <MatchDetail calendarId={String(id ?? "")} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
