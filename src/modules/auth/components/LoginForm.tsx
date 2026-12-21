import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import Button from "../../../components/common/Button";
import { darkColors, fontSize, radius, spacing } from "../../../config/theme";
import { toApiError } from "../../../utils/errorAxios";
import { useSlowNotice } from "../hooks/useSlowNotice";
import type { oAuthIn, oListInit } from "../interfaces/Auth.interfaces";
import { getListLeagueService } from "../services/auth.services";
import AuthLayout from "./AuthLayout";

interface LoginFormProps {
  onSuccess: (credentials: oAuthIn, leagues: oListInit[]) => void;
}

export default function LoginForm({ onSuccess }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const slow = useSlowNotice(submitting);

  async function handleSubmit() {
    if (submitting) return;
    if (!username.trim() || !password) {
      setError("Ingresa tu usuario y tu contraseña.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const credentials = { username: username.trim(), password };
      const leagues = await getListLeagueService(credentials);
      if (!Array.isArray(leagues) || leagues.length === 0) {
        setError("Tu cuenta no tiene ligas disponibles. Contacta al administrador.");
        return;
      }
      onSuccess(credentials, leagues);
    } catch (cause: unknown) {
      const { status, message } = toApiError(cause);
      setError(status === 401 ? "Usuario o contraseña incorrectos." : message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="KickOff" description="Ingresa para registrar tus partidos.">
      <View style={styles.field}>
        <Text style={styles.label}>Usuario</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          editable={!submitting}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          accessibilityLabel="Usuario"
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Contraseña</Text>
        <View style={styles.passwordRow}>
          <TextInput
            ref={passwordRef}
            style={styles.passwordInput}
            value={password}
            onChangeText={setPassword}
            editable={!submitting}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Contraseña"
          />
          <Pressable
            style={styles.toggle}
            onPress={() => setShowPassword((visible) => !visible)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            <Text style={styles.toggleText}>{showPassword ? "Ocultar" : "Mostrar"}</Text>
          </Pressable>
        </View>
      </View>

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button title="Continuar" variant="accent" onPress={handleSubmit} loading={submitting} />

      {slow ? (
        <Text style={styles.notice}>Conectando con el servidor… La primera vez puede tardar cerca de un minuto.</Text>
      ) : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { fontSize: fontSize.body, fontWeight: "600", color: darkColors.textMuted },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.body,
    color: darkColors.text,
    backgroundColor: darkColors.field,
    borderWidth: 1,
    borderColor: darkColors.border,
    borderRadius: radius.md,
  },
  passwordRow: {
    flexDirection: "row",
    backgroundColor: darkColors.field,
    borderWidth: 1,
    borderColor: darkColors.border,
    borderRadius: radius.md,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.body,
    color: darkColors.text,
  },
  toggle: { minHeight: 48, paddingHorizontal: spacing.md, justifyContent: "center" },
  toggleText: { fontSize: fontSize.small, fontWeight: "600", color: darkColors.textMuted },
  error: { fontSize: fontSize.body, color: darkColors.error },
  notice: { fontSize: fontSize.small, color: darkColors.textMuted, textAlign: "center" },
});
