import { useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors, fontSize, radius } from "../../../../config/theme";

interface SignaturePadProps {
  /** Trazo guardado (d de un <path>). */
  value: string;
  onChange: (path: string, width: number, height: number) => void;
  disabled?: boolean;
}

/**
 * Recuadro para firmar con el dedo. Guarda el trazo como texto (el `d` de un <path> SVG):
 * pesa poco, viaja sin señal y la web lo puede dibujar igual.
 */
export default function SignaturePad({ value, onChange, disabled }: SignaturePadProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pathRef = useRef(value);
  const [draft, setDraft] = useState(value);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          pathRef.current = `${pathRef.current} M${Math.round(locationX)} ${Math.round(locationY)}`.trim();
          setDraft(pathRef.current);
        },
        onPanResponderMove: (event) => {
          const { locationX, locationY } = event.nativeEvent;
          pathRef.current = `${pathRef.current} L${Math.round(locationX)} ${Math.round(locationY)}`;
          setDraft(pathRef.current);
        },
        onPanResponderRelease: () => onChange(pathRef.current, size.width, size.height),
      }),
    [disabled, onChange, size.width, size.height],
  );

  // Si desde afuera se borra la firma ("Borrar firma"), se borra el trazo.
  const previousValue = useRef(value);
  useEffect(() => {
    if (previousValue.current !== "" && value === "") {
      pathRef.current = "";
      setDraft("");
    }
    previousValue.current = value;
  }, [value]);

  return (
    <View
      style={[styles.pad, disabled && styles.padDisabled]}
      onLayout={(event) => setSize({ width: Math.round(event.nativeEvent.layout.width), height: Math.round(event.nativeEvent.layout.height) })}
      accessibilityLabel="Recuadro para firmar con el dedo"
      {...responder.panHandlers}
    >
      {!draft ? (
        <Text style={styles.placeholder} pointerEvents="none">
          Firma aquí con el dedo
        </Text>
      ) : null}
      <View style={styles.line} pointerEvents="none" />
      {size.width > 0 ? (
        <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill} pointerEvents="none">
          {draft ? (
            <Path d={draft} stroke={colors.text} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: {
    height: 200,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  padDisabled: { opacity: 0.4 },
  placeholder: { fontSize: fontSize.body, color: colors.textFaint },
  line: { position: "absolute", left: 24, right: 24, bottom: 44, height: 1, backgroundColor: colors.border },
});
