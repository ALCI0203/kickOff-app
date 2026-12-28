import { useLocalSearchParams } from "expo-router";

import LineupScreen from "../../modules/matchSheet/components/LineupScreen";

export default function LineupRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LineupScreen calendarId={String(id ?? "")} />;
}
