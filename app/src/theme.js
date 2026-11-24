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
  display: { fontFamily: fonts.bold, fontSize: 34, lineHeight: 40, letterSpacing: -0.6 },
  h1: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  h2: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.1 },
  title: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 1.2 },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };

// soft green band at the top of Home, Scan and Crops
export const header = {
  paddingHorizontal: spacing.xl,
  paddingBottom: spacing.xl,
  backgroundColor: colors.primarySoft,
  borderBottomLeftRadius: 28,
  borderBottomRightRadius: 28,
};

export const shadow = {
  card: Platform.select({
    ios: { shadowColor: "#0B2A1A", shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
    android: { elevation: 2 },
    default: {},
  }),
  floating: Platform.select({
    ios: { shadowColor: "#0B2A1A", shadowOpacity: 0.1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 6 },
    default: {},
  }),
};
