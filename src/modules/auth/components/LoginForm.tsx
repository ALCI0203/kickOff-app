import { useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, Text, type TextInput } from "react-native";

import Button from "../../../components/common/Button";
import { darkColors, fontSize } from "../../../config/theme";
import { toApiError } from "../../../utils/errorAxios";
import { useSlowNotice } from "../hooks/useSlowNotice";
import type { oAuthIn, oListInit } from "../interfaces/Auth.interfaces";
import { getListLeagueService } from "../services/auth.services";
import AuthField from "./AuthField";
import { ArrowRightIcon, EyeIcon, LockIcon, MailIcon } from "./AuthIcons";
import AuthLayout from "./AuthLayout";

interface LoginFormProps {
  onSuccess: (credentials: oAuthIn, leagues: oListInit[]) => void;
  onForgotPassword: () => void;
}

export default function LoginForm({ onSuccess, onForgotPassword }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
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
          console.log('aaaaaaaaaaaa');
              console.log(leagues)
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
    <AuthLayout showBrand title="¡Bienvenido a tu Liga!" description="Inicia sesión en tu cuenta">
      <AuthField
        label="Correo electrónico o usuario"
        icon={<MailIcon />}
        placeholder="ejemplo@correo.com"
        value={username}
        onChangeText={setUsername}
        editable={!submitting}
        autoComplete="username"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />

      <AuthField
        ref={passwordRef}
        label="Contraseña"
        icon={<LockIcon />}
        placeholder="Ingresa tu contraseña"
        value={password}
        onChangeText={setPassword}
        editable={!submitting}
        secureTextEntry={!showPassword}
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        action={
          <Pressable
            style={styles.toggle}
            onPress={() => setShowPassword((visible) => !visible)}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            <EyeIcon crossed={showPassword} />
          </Pressable>
        }
      />

      <Pressable style={styles.forgot} onPress={onForgotPassword} disabled={submitting} accessibilityRole="button">
        <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
      </Pressable>

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <Button
        title="Iniciar sesión"
        variant="accent"
        icon={<ArrowRightIcon />}
        onPress={handleSubmit}
        loading={submitting}
      />

      {slow ? (
        <Text style={styles.notice}>Conectando con el servidor… La primera vez puede tardar cerca de un minuto.</Text>
      ) : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  toggle: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  forgot: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center" },
  forgotText: { fontSize: fontSize.body, fontWeight: "700", color: darkColors.text },
  error: { fontSize: fontSize.body, color: darkColors.error },
  notice: { fontSize: fontSize.small, color: darkColors.textMuted, textAlign: "center" },
});
