import { Alert, StyleSheet, Text, View } from "react-native";

import Button from "../../components/common/Button";
import Screen from "../../components/common/Screen";
import { colors, fontSize, radius, spacing } from "../../config/theme";
import { signOut } from "../../modules/auth/services/session";
import { useAppSelector } from "../../store";

export default function ProfileTab() {
  const session = useAppSelector((state) => state.auth.session);

  const rows = [
    { label: "Usuario", value: session?.fullName },
    { label: "Liga", value: session?.leagueName },
    { label: "Categoría", value: session?.categoryName },
    { label: "Campeonato", value: session?.championshipName },
  ];

  function confirmSignOut() {
    Alert.alert("Cerrar sesión", "Necesitarás conexión a internet para volver a entrar.", [
      { text: "Cancelar", style: "cancel" },
      { text: "Cerrar sesión", style: "destructive", onPress: () => void signOut() },
    ]);
  }

  return (
    <Screen title="Perfil" description="Tus datos y el campeonato activo.">
      <View style={styles.card}>
        {rows.map((row) => (
          <View key={row.label} style={styles.row}>
            <Text style={styles.label}>{row.label}</Text>
            <Text style={styles.value}>{row.value || "—"}</Text>
          </View>
        ))}
      </View>
      <Button title="Cerrar sesión" variant="danger" onPress={confirmSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
    padding: spacing.md,
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  row: { gap: spacing.xs },
  label: { fontSize: fontSize.small, color: colors.textMuted },
  value: { fontSize: fontSize.body, fontWeight: "600", color: colors.text },
});
