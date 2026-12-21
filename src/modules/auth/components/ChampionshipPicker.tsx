import { useState } from "react";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text } from "react-native";

import Button from "../../../components/common/Button";
import { darkColors, fontSize, spacing } from "../../../config/theme";
import { toApiError } from "../../../utils/errorAxios";
import { useSlowNotice } from "../hooks/useSlowNotice";
import type { oAuthIn, oListInit } from "../interfaces/Auth.interfaces";
import { signIn } from "../services/session";
import AuthLayout from "./AuthLayout";
import SelectField from "./SelectField";

interface ChampionshipPickerProps {
  credentials: oAuthIn;
  leagues: oListInit[];
  onBack: () => void;
}

export default function ChampionshipPicker({ credentials, leagues, onBack }: ChampionshipPickerProps) {
  const [leagueKey, setLeagueKey] = useState(leagues[0]?.league.key);
  const [categoryKey, setCategoryKey] = useState<string>();
  const [championshipKey, setChampionshipKey] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const slow = useSlowNotice(submitting);

  // Sin elección propia, cada lista toma su primera opción.
  const league = leagues.find((item) => item.league.key === leagueKey);
  const categories = league?.listCategories ?? [];
  const category = categories.find((item) => item.category.key === categoryKey) ?? categories[0];
  const championships = category?.listChampionships ?? [];
  const championship = championships.find((item) => item.key === championshipKey) ?? championships[0];

  async function handleSubmit() {
    if (submitting || !league || !category || !championship) return;
    setError("");
    setSubmitting(true);
    try {
      await signIn(credentials, { league: league.league, category: category.category, championship });
    } catch (cause: unknown) {
      setError(toApiError(cause).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Elige tu campeonato" description="Verás los partidos de este campeonato.">
      {league?.league_logo ? (
        <Image source={league.league_logo} style={styles.logo} contentFit="contain" accessibilityLabel={`Logo de ${league.league.label}`} />
      ) : null}

      <SelectField
        label="Liga"
        options={leagues.map((item) => item.league)}
        value={league?.league}
        emptyText="Sin ligas"
        disabled={submitting}
        onChange={(option) => {
          setLeagueKey(option.key);
          setCategoryKey(undefined);
          setChampionshipKey(undefined);
          setError("");
        }}
      />
      <SelectField
        label="Categoría"
        options={categories.map((item) => item.category)}
        value={category?.category}
        emptyText="Esta liga no tiene categorías"
        disabled={submitting}
        onChange={(option) => {
          setCategoryKey(option.key);
          setChampionshipKey(undefined);
          setError("");
        }}
      />
      <SelectField
        label="Campeonato"
        options={championships}
        value={championship}
        emptyText="No hay campeonatos disponibles"
        disabled={submitting}
        onChange={(option) => {
          setChampionshipKey(option.key);
          setError("");
        }}
      />

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button title="Ingresar" variant="accent" onPress={handleSubmit} loading={submitting} disabled={!championship} />

      {slow ? <Text style={styles.notice}>Conectando con el servidor…</Text> : null}

      <Pressable style={styles.back} onPress={onBack} disabled={submitting} accessibilityRole="button">
        <Text style={styles.backText}>Usar otra cuenta</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  logo: { width: 88, height: 88, alignSelf: "center" },
  error: { fontSize: fontSize.body, color: darkColors.error },
  notice: { fontSize: fontSize.small, color: darkColors.textMuted, textAlign: "center" },
  back: { minHeight: 44, alignItems: "center", justifyContent: "center", padding: spacing.sm },
  backText: { fontSize: fontSize.body, fontWeight: "600", color: darkColors.textMuted },
});
