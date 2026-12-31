import { useLocalSearchParams } from "expo-router";

import DebtScreen from "../../modules/matchSheet/components/debt/DebtScreen";

/** /debt/{calendar_id}?team={team_id} */
export default function DebtRoute() {
  const { id, team } = useLocalSearchParams<{ id: string; team: string }>();
  return <DebtScreen calendarId={String(id ?? "")} teamId={String(team ?? "")} />;
}
