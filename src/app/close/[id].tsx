import { useLocalSearchParams } from "expo-router";

import CloseScreen from "../../modules/matchSheet/components/close/CloseScreen";

export default function CloseRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CloseScreen calendarId={String(id ?? "")} />;
}
