import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Image, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { colors, darkColors, fontSize, spacing } from "../../config/theme";
import { useReducedMotion } from "../../hooks/useReducedMotion";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface LogoLoaderProps {
  size?: number;
  /** dark: sobre la cancha verde (acceso). light: sobre fondo claro. */
  tone?: "dark" | "light";
  /** Espera antes de aparecer: si todo responde rápido, no se ve. */
  delayMs?: number;
  message?: string;
}

// Longitudes aproximadas de cada trazo (un poco más largas que el trazo real).
const SHIELD = 300;
const BALL = 110;
const PATCH = 70;

/**
 * Espera con marca: se dibuja un escudo con un balón y termina mostrando el logo.
 * Mientras siga la espera, el logo "respira". Con "reducir movimiento" se muestra quieto.
 */
export default function LogoLoader({ size = 96, tone = "dark", delayMs = 0, message }: LogoLoaderProps) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(delayMs === 0);
  const draw = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => setShown(true), delayMs);
    return () => clearTimeout(timer);
  }, [shown, delayMs]);

  useEffect(() => {
    if (!shown) return;
    if (reduced) {
      reveal.setValue(1);
      return;
    }
    const animation = Animated.sequence([
      Animated.timing(draw, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
      Animated.timing(reveal, { toValue: 1, duration: 350, useNativeDriver: false }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(breathe, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
          Animated.timing(breathe, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        ]),
      ),
    ]);
    animation.start();
    return () => animation.stop();
  }, [shown, reduced, draw, reveal, breathe]);

  if (!shown) return <View style={{ width: size, height: size }} />;

  const stroke = tone === "dark" ? colors.accent : colors.primary;
  const textColor = tone === "dark" ? darkColors.textMuted : colors.textMuted;
  const offset = (length: number, from: number, to: number) =>
    draw.interpolate({ inputRange: [0, from, to, 1], outputRange: [length, length, 0, 0] });
  const scale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });
  const sketchOpacity = reveal.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });

  return (
    <View style={styles.wrap} accessible accessibilityRole="progressbar" accessibilityLabel={message ?? "Cargando"}>
      <Animated.View style={{ width: size, height: size, transform: [{ scale }] }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: sketchOpacity }]}>
          <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
            <AnimatedPath
              d="M50 6 L86 18 V48 C86 70 70 86 50 94 C30 86 14 70 14 48 V18 Z"
              stroke={stroke}
              strokeWidth={3}
              strokeLinejoin="round"
              strokeDasharray={`${SHIELD} ${SHIELD}`}
              strokeDashoffset={offset(SHIELD, 0, 0.6)}
            />
            <AnimatedCircle
              cx={50}
              cy={50}
              r={16}
              rotation={-90}
              origin="50, 50"
              stroke={stroke}
              strokeWidth={3}
              strokeDasharray={`${BALL} ${BALL}`}
              strokeDashoffset={offset(BALL, 0.35, 0.8)}
            />
            <AnimatedPath
              d="M50 41 L58 47 L55 57 H45 L42 47 Z"
              stroke={stroke}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeDasharray={`${PATCH} ${PATCH}`}
              strokeDashoffset={offset(PATCH, 0.65, 1)}
            />
          </Svg>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.logoBox, { opacity: reveal }]}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={{ width: size, height: size, borderRadius: size / 2 }}
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      </Animated.View>
      {message ? <Text style={[styles.message, { color: textColor }]}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", gap: spacing.md },
  logoBox: { alignItems: "center", justifyContent: "center" },
  message: { maxWidth: 280, fontSize: fontSize.small, textAlign: "center" },
});
