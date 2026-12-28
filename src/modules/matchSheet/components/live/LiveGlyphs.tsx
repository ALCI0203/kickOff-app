import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { CARD_RED, CARD_YELLOW } from "./cardColors";

/** Balón simple (toma el color que se le pase). */
export function BallGlyph({ size = 18, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9.2} stroke={color} strokeWidth={1.8} />
      <Path d="M12 7.6 15.9 10.4 14.4 15H9.6L8.1 10.4Z" fill={color} />
      <Path d="M12 7.6V2.9M15.9 10.4l4.4-1.5M14.4 15l2.7 3.8M9.6 15l-2.7 3.8M8.1 10.4 3.7 8.9" stroke={color} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

/** Flechas de cambio (sale / entra). */
export function SwapGlyph({ size = 18, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M7 4v14M7 18l-3-3M7 18l3-3" />
      <Path d="M17 20V6M17 6l-3 3M17 6l3 3" />
    </Svg>
  );
}

/** Tarjeta: amarilla, roja o doble (amarilla delante de una roja). */
export function CardGlyph({ kind, height = 18 }: { kind: "yellow" | "red" | "double"; height?: number }) {
  const width = Math.round(height * 0.72);
  if (kind === "double") {
    return (
      <View style={{ width: width + 5, height: height + 3 }}>
        <View style={{ position: "absolute", right: 0, top: 0, width, height, borderRadius: 2, backgroundColor: CARD_RED }} />
        <View
          style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            width,
            height,
            borderRadius: 2,
            backgroundColor: CARD_YELLOW,
            borderWidth: 1,
            borderColor: "#ffffff",
          }}
        />
      </View>
    );
  }
  return <View style={{ width, height, borderRadius: 2, backgroundColor: kind === "red" ? CARD_RED : CARD_YELLOW }} />;
}
