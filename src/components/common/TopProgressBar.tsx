import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { colors } from "../../config/theme";
import { useReducedMotion } from "../../hooks/useReducedMotion";

interface TopProgressBarProps {
  /** true mientras algo carga con la pantalla ya visible */
  visible: boolean;
  label?: string;
}

const HEIGHT = 3;

/**
 * Barra fina arriba del contenido: indica que se está actualizando sin tapar nada.
 * Se coloca como primer hijo de un contenedor; queda encima, pegada al borde superior.
 */
export default function TopProgressBar({ visible, label = "Actualizando" }: TopProgressBarProps) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const opacity = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, { toValue: visible ? 1 : 0, duration: 200, useNativeDriver: true }).start();
  }, [visible, opacity]);

  useEffect(() => {
    if (!visible || reduced || !width) return;
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      progress.setValue(0);
    };
  }, [visible, reduced, width, progress]);

  const segment = Math.max(width * 0.35, 60);
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [-segment, width] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.track, { opacity }]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="progressbar"
      accessibilityLabel={visible ? label : undefined}
      accessibilityElementsHidden={!visible}
    >
      {reduced ? (
        <View style={[styles.bar, styles.full]} />
      ) : (
        <Animated.View style={[styles.bar, { width: segment, transform: [{ translateX }] }]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: HEIGHT,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
    zIndex: 10,
  },
  bar: { height: HEIGHT, borderRadius: HEIGHT, backgroundColor: colors.primary },
  full: { width: "100%", opacity: 0.6 },
});
