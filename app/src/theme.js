// One place for every colour, font, size and shadow used in the app.
import { Platform } from "react-native";

export const colors = {
  primary: "#0E5B34",
  primaryDeep: "#08391F",
  primarySoft: "#E4F0E6",
  accent: "#A6D95F",
  accentDeep: "#7DB43A",

  background: "#F4F7F2",
  surface: "#FFFFFF",
  surfaceMuted: "#EDF2EC",
  border: "#E1E8E2",

  text: "#10201A",
  textMuted: "#6A7A70",
  textOnDark: "#FFFFFF",
  textOnDarkMuted: "rgba(255,255,255,0.78)",

  glass: "rgba(255,255,255,0.14)",
  glassBorder: "rgba(255,255,255,0.28)",
  overlay: "rgba(6,28,17,0.92)",

  warning: "#E3A13B",
  danger: "#D4473F",
};

export const fonts = {
  regular: "Outfit_400Regular",
  medium: "Outfit_500Medium",
  semibold: "Outfit_600SemiBold",
  bold: "Outfit_700Bold",
};

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 40, lineHeight: 46, letterSpacing: -0.8 },
  h1: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4 },
  h2: { fontFamily: fonts.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.4 },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 };

export const shadow = {
  card: Platform.select({
    ios: { shadowColor: "#0B2A1A", shadowOpacity: 0.08, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 4 },
    default: {},
  }),
  floating: Platform.select({
    ios: { shadowColor: "#0B2A1A", shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 10 } },
    android: { elevation: 12 },
    default: {},
  }),
};
