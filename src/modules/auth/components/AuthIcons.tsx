import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

import { colors, darkColors } from "../../../config/theme";

const outline = {
  fill: "none",
  stroke: darkColors.text,
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function MailIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect x={3} y={5} width={18} height={14} rx={1.5} {...outline} />
      <Path d="M3.5 6.5 12 13l8.5-6.5" {...outline} />
    </Svg>
  );
}

export function LockIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Rect x={4.5} y={11} width={15} height={9.5} rx={1.5} {...outline} />
      <Path d="M8 11V7.5a4 4 0 0 1 8 0V11M12 14.5V17" {...outline} />
    </Svg>
  );
}

export function EyeIcon({ crossed }: { crossed: boolean }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...outline} />
      <Circle cx={12} cy={12} r={3} {...outline} />
      {crossed ? <Line x1={4} y1={20} x2={20} y2={4} {...outline} /> : null}
    </Svg>
  );
}

export function ChevronDownIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="m6 9 6 6 6-6" {...outline} strokeWidth={2} />
    </Svg>
  );
}

/** Para el botón lima */
export function ArrowRightIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path d="M4 12h16M14 6l6 6-6 6" {...outline} stroke={colors.text} strokeWidth={2} />
    </Svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path d="M20 12H4M10 6l-6 6 6 6" {...outline} strokeWidth={2} />
    </Svg>
  );
}
