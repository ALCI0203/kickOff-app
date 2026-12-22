import { useState } from "react";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "../../../config/theme";

interface TeamCrestProps {
  name: string;
  logo?: string;
  size?: number;
  muted?: boolean;
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

/** Escudo del equipo; si no hay o no carga, sus iniciales. */
export default function TeamCrest({ name, logo, size = 32, muted = false }: TeamCrestProps) {
  const [failed, setFailed] = useState(false);
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (logo?.trim() && !failed) {
    return (
      <Image
        source={logo}
        style={[shape, styles.image]}
        contentFit="cover"
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
        accessible={false}
      />
    );
  }
  return (
    <View style={[shape, styles.fallback, muted && styles.fallbackMuted]} accessible={false}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }, muted && styles.initialsMuted]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.primarySoft },
  fallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  fallbackMuted: { backgroundColor: colors.neutralSoft },
  initials: { fontWeight: "700", color: colors.primary },
  initialsMuted: { color: colors.textMuted },
});
