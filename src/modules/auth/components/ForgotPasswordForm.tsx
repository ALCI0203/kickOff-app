import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";

import Button from "../../../components/common/Button";
import { colors, darkColors, fontSize, spacing } from "../../../config/theme";
import { toApiError } from "../../../utils/errorAxios";
import { useSlowNotice } from "../../../hooks/useSlowNotice";
import { sendResetEmailService } from "../services/passwordReset";
import AuthField from "./AuthField";
import { ArrowLeftIcon, ArrowRightIcon, MailIcon } from "./AuthIcons";
import AuthLayout from "./AuthLayout";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ForgotPasswordFormProps {
  onBack: () => void;
}

export default function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const slow = useSlowNotice(submitting);

  async function handleSubmit() {
    if (submitting) return;
    const address = email.trim();
    setError("");
    setSuccess("");
    if (!EMAIL_PATTERN.test(address)) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await sendResetEmailService(address);
      setSuccess(response?.message || "Te enviamos un enlace. Revisa tu correo, también la carpeta de spam.");
    } catch (cause: unknown) {
      setError(toApiError(cause).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      showBrand
      title="¿Olvidaste tu contraseña?"
      description="Ingresa tu correo y te enviaremos un enlace para crear una nueva contraseña."
    >
      <AuthField
        label="Correo electrónico"
        icon={<MailIcon />}
        placeholder="ejemplo@correo.com"
        value={email}
        onChangeText={setEmail}
        editable={!submitting}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
      />

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {success ? (
        <Text style={styles.success} accessibilityRole="alert">
          {success}
        </Text>
      ) : null}

      <Button
        title={success ? "Enviar de nuevo" : "Enviar enlace"}
        variant="accent"
        icon={<ArrowRightIcon />}
        onPress={handleSubmit}
        loading={submitting}
      />

      {slow ? <Text style={styles.notice}>Esto está tardando un poco más de lo normal…</Text> : null}

      <Pressable style={styles.back} onPress={onBack} accessibilityRole="button">
        <ArrowLeftIcon />
        <Text style={styles.backText}>Volver a iniciar sesión</Text>
      </Pressable>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  error: { fontSize: fontSize.body, color: darkColors.error },
  success: { fontSize: fontSize.body, fontWeight: "600", color: colors.accent },
  notice: { fontSize: fontSize.small, color: darkColors.textMuted, textAlign: "center" },
  back: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    padding: spacing.sm,
  },
  backText: { fontSize: fontSize.body, fontWeight: "700", color: darkColors.text },
});
