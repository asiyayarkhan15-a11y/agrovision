import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import SwipeButton from "../components/SwipeButton";
import { useLanguage } from "../i18n";
import { colors, radius, spacing, type } from "../theme";

export default function WelcomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  return (
    <ImageBackground source={require("../../assets/images/welcome.jpg")} style={styles.fill} resizeMode="cover">
      <StatusBar style="light" />
      <LinearGradient
        colors={["rgba(6,28,17,0.55)", "rgba(6,28,17,0)", "rgba(6,28,17,0.35)", colors.overlay]}
        locations={[0, 0.28, 0.55, 0.9]}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.content, { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.xl }]}>
        <View style={styles.brandRow}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={24} color={colors.primaryDeep} />
          </View>
          <Text style={styles.brand}>{t("welcome.brand")}</Text>
        </View>

        <View>
          <View style={styles.eyebrow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrowText}>{t("welcome.eyebrow")}</Text>
          </View>
          <Text style={styles.titleLine}>{t("welcome.titleLine")}</Text>
          <Text style={styles.title}>
            {t("welcome.titleStart")}
            <Text style={styles.titleAccent}>{t("welcome.titleEnd")}</Text>
          </Text>
          <Text style={styles.subtitle}>{t("welcome.subtitle")}</Text>

          <SwipeButton label={t("welcome.swipe")} onComplete={() => navigation.navigate("Auth")} />
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.primaryDeep },
  content: { flex: 1, paddingHorizontal: spacing.xl, justifyContent: "space-between" },

  brandRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { ...type.h1, fontSize: 26, lineHeight: 32, color: colors.textOnDark, letterSpacing: 0.3 },

  eyebrow: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    marginBottom: spacing.lg,
  },
  eyebrowDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  eyebrowText: { ...type.overline, color: colors.textOnDark },
  // both title lines use the same bold font; only the size differs
  titleLine: { ...type.display, fontSize: 28, lineHeight: 34, color: colors.textOnDark, textAlign: "center" },
  title: { ...type.display, fontSize: 42, lineHeight: 48, color: colors.textOnDark, textAlign: "center" },
  titleAccent: { color: colors.accent },
  subtitle: {
    ...type.body,
    color: colors.textOnDarkMuted,
    textAlign: "center",
    alignSelf: "center",
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
    maxWidth: 340,
  },
});
