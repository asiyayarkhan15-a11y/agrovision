import { ImageBackground, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, Ionicons } from "@expo/vector-icons";
import SwipeButton from "../components/SwipeButton";
import { useLanguage } from "../i18n";
import { colors, radius, spacing, type } from "../theme";

function FeatureTag({ icon, title, value, style }) {
  return (
    <View style={[styles.tag, style]}>
      <View style={styles.tagIcon}>
        <Feather name={icon} size={15} color={colors.primaryDeep} />
      </View>
      <View>
        <Text style={styles.tagTitle}>{title}</Text>
        <Text style={styles.tagValue}>{value}</Text>
      </View>
    </View>
  );
}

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
            <Ionicons name="leaf" size={18} color={colors.primaryDeep} />
          </View>
          <Text style={styles.brand}>{t("welcome.brand")}</Text>
        </View>

        <View style={styles.tags}>
          <FeatureTag icon="camera" title={t("welcome.tagDisease")} value={t("welcome.tagDiseaseValue")} />
          <FeatureTag
            icon="bar-chart-2"
            title={t("welcome.tagCrops")}
            value={t("welcome.tagCropsValue")}
            style={styles.tagRight}
          />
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

  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { ...type.title, fontSize: 18, color: colors.textOnDark, letterSpacing: 0.3 },

  tags: { gap: 14, marginTop: "auto", marginBottom: 36 },
  tag: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: radius.pill,
    backgroundColor: "rgba(10,40,24,0.45)",
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  tagRight: { alignSelf: "flex-end" },
  tagIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  tagTitle: { ...type.caption, fontSize: 12, lineHeight: 15, color: colors.textOnDarkMuted },
  tagValue: { ...type.label, color: colors.textOnDark },

  eyebrow: {
    alignSelf: "flex-start",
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
  titleLine: { ...type.h1, fontSize: 30, color: colors.textOnDark },
  title: { ...type.display, fontSize: 46, lineHeight: 52, color: colors.textOnDark },
  titleAccent: { color: colors.accent },
  subtitle: {
    ...type.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.textOnDarkMuted,
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
    maxWidth: 340,
  },
});
