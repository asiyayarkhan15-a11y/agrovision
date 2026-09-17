// Placeholder for tabs that are built later in docs/PLAN.md (Crops: Day 5-6, Scan: Day 8-9, Tips: Day 16).
import { StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { colors, radius, shadow, spacing, type } from "../theme";

const CONTENT = {
  Crops: { icon: "sprout-outline", set: MaterialCommunityIcons, title: "soon.cropsTitle", text: "soon.cropsText" },
  Scan: { icon: "camera", set: Feather, title: "soon.scanTitle", text: "soon.scanText" },
  Tips: { icon: "book-open", set: Feather, title: "soon.tipsTitle", text: "soon.tipsText" },
};

export default function ComingSoonScreen({ route }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { icon, set: Icon, title, text } = CONTENT[route.name];

  return (
    <View style={[styles.fill, { paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE + insets.bottom }]}>
      <StatusBar style="dark" />
      <Text style={styles.heading}>{t(title)}</Text>

      <View style={styles.card}>
        <View style={styles.iconRing}>
          <View style={styles.icon}>
            <Icon name={icon} size={30} color={colors.primary} />
          </View>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{t("soon.badge")}</Text>
        </View>
        <Text style={styles.title}>{t(title)}</Text>
        <Text style={styles.text}>{t(text)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.xl },
  heading: { ...type.h1, color: colors.text },
  card: {
    flex: 1,
    marginTop: spacing.xl,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.card,
  },
  iconRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    marginTop: spacing.xl,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: "#F6EEDC",
  },
  badgeText: { ...type.overline, color: "#9A6A16" },
  title: { ...type.h2, color: colors.text, marginTop: spacing.md, textAlign: "center" },
  text: { ...type.body, color: colors.textMuted, marginTop: spacing.sm, textAlign: "center", maxWidth: 300 },
});
