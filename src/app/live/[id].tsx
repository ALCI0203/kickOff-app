import { useLocalSearchParams } from "expo-router";

import LiveScreen from "../../modules/matchSheet/components/live/LiveScreen";

export default function LiveRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LiveScreen calendarId={String(id ?? "")} />;
}
