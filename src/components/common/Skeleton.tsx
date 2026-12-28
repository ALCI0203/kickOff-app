import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors } from "../../config/theme";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

const DURATION = 1300;

/**
 * Bloque gris con la forma del contenido que todavía no llega, con un brillo que lo recorre.
 * Con "reducir movimiento" queda quieto.
 */
export default function Skeleton({ width = "100%", height = 14, radius = 6, style }: SkeletonProps) {
  const reduced = useReducedMotion();
  const [blockWidth, setBlockWidth] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || !blockWidth) return;
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: DURATION,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      progress.setValue(0);
    };
  }, [reduced, blockWidth, progress]);

  const shineWidth = Math.max(blockWidth * 0.6, 80);
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-shineWidth, blockWidth] });

  return (
    <View
      style={[styles.block, { width, height, borderRadius: radius }, style]}
      onLayout={(event) => setBlockWidth(event.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {!reduced && blockWidth ? (
        <Animated.View style={[StyleSheet.absoluteFill, { width: shineWidth, transform: [{ translateX }] }]}>
          <LinearGradient
            colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.65)", "rgba(255,255,255,0)"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { overflow: "hidden", backgroundColor: colors.neutralSoft },
});
