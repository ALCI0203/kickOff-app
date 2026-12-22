import type { ReactNode } from "react";
import { Image } from "expo-image";
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors, darkColors, fontSize, spacing } from "../../../config/theme";
import PitchBackground from "./PitchBackground";

const SMALL_SCREEN_HEIGHT = 700;

interface AuthLayoutProps {
  title: string;
  description: string;
  /** Muestra el nombre KICKOFF debajo del logo */
  showBrand?: boolean;
  children: ReactNode;
}

export default function AuthLayout({ title, description, showBrand = false, children }: AuthLayoutProps) {
  const { height } = useWindowDimensions();
  const small = height < SMALL_SCREEN_HEIGHT;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <PitchBackground />
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView
            contentContainerStyle={[styles.content, small && styles.contentSmall]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.brand}>
              <Image source={require("@/assets/images/logo.png")} style={[styles.logo, small && styles.logoSmall]} accessibilityLabel="Logo de KickOff" />
              {showBrand ? (
                <>
                  <Text style={styles.brandName}>KICKOFF</Text>
                  <Text style={styles.brandTag}>FÚTBOL BARRIAL</Text>
                </>
              ) : null}
              <View style={styles.accentLine} />
            </View>

            <View style={styles.form}>
              <View style={styles.header}>
                <Text style={styles.title} accessibilityRole="header">
                  {title}
                </Text>
                <Text style={styles.description}>{description}</Text>
              </View>
              {children}
            </View>

            <View style={styles.motto}>
              <View style={styles.mottoRing}>
                <View style={styles.mottoDot} />
              </View>
              <Text style={styles.mottoText}>TU BARRIO. TU EQUIPO. TU PASIÓN.</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: darkColors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "space-between",
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  contentSmall: { paddingTop: spacing.md, paddingBottom: spacing.md, gap: spacing.md },
  brand: { alignItems: "center", gap: spacing.sm },
  logo: { width: 84, height: 84, borderRadius: 42 },
  logoSmall: { width: 64, height: 64, borderRadius: 32 },
  // El margen compensa el espacio que letterSpacing deja al final
  brandName: { marginLeft: 6, fontSize: 28, fontWeight: "900", letterSpacing: 6, color: darkColors.text },
  brandTag: { marginLeft: 4, fontSize: fontSize.small, fontWeight: "500", letterSpacing: 4, color: darkColors.text },
  accentLine: { width: 36, height: 3, borderRadius: 2, backgroundColor: colors.accent },
  form: { gap: spacing.md },
  header: { alignItems: "center", gap: spacing.xs, marginBottom: spacing.sm },
  title: { fontSize: fontSize.title, fontWeight: "700", textAlign: "center", color: darkColors.text },
  description: { fontSize: fontSize.body, textAlign: "center", color: darkColors.text },
  motto: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  mottoRing: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  mottoDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent },
  mottoText: { flexShrink: 1, fontSize: 12, letterSpacing: 1.5, color: darkColors.text },
});
