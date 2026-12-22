import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Rect, Stop } from "react-native-svg";

import { darkColors } from "../../../config/theme";

const line = { fill: "none", stroke: darkColors.text, strokeOpacity: 0.12, strokeWidth: 2 } as const;

/** Cancha inclinada con degradado verde, como en el login de la web. Solo decora. */
export default function PitchBackground() {
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.base]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="grass" x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={darkColors.gradientStart} />
            <Stop offset="0.45" stopColor={darkColors.background} />
            <Stop offset="1" stopColor={darkColors.gradientEnd} />
          </LinearGradient>
        </Defs>
        <Rect width={390} height={844} fill="url(#grass)" />
        <G transform="rotate(-24 195 422)">
          <Rect x={-55} y={-60} width={500} height={964} {...line} />
          <Line x1={-55} y1={422} x2={445} y2={422} {...line} />
          <Circle cx={195} cy={422} r={128} {...line} />
          <Rect x={55} y={-60} width={280} height={150} {...line} />
          <Rect x={55} y={754} width={280} height={150} {...line} />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: darkColors.background, pointerEvents: "none" },
});
