// Farming tips per crop, from src/data/tips.json (Agriculture Department Punjab and IRRI advice).
import { useState } from "react";
import { ImageBackground, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import BackButton from "../components/BackButton";
import { TAB_BAR_SPACE } from "../components/TabBar";
import TIPS from "../data/tips.json";
import { useLanguage } from "../i18n";
import { colors, radius, shadow, spacing, type } from "../theme";

const CROPS = [
  { key: "wheat", image: require("../../assets/images/crop_wheat.jpg") },
  { key: "rice", image: require("../../assets/images/crop_rice.jpg") },
  { key: "cotton", image: require("../../assets/images/crop_cotton.jpg") },
];

// section key in tips.json -> icon and colour
const SECTIONS = {
  sowing: { icon: "calendar", tint: colors.primary },
  irrigation: { icon: "droplet", tint: "#2F6E9E" },
  fertilizer: { icon: "layers", tint: "#9A6A16" },
  heat: { icon: "thermometer", tint: "#B4552F" },
  pests: { icon: "shield", tint: "#6A4C93" },
};

function Section({ section, open, onToggle }) {
  const { t } = useLanguage();
  const { icon, tint } = SECTIONS[section.key];
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggle}
        style={styles.cardHead}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={[styles.cardIcon, { backgroundColor: `${tint}1A` }]}>
          <Feather name={icon} size={18} color={tint} />
        </View>
        <View style={styles.cardTitles}>
          <Text style={styles.cardTitle}>{t(`tips.sections.${section.key}`)}</Text>
          <Text style={styles.cardCount}>{t("tips.count", { count: section.tips.length })}</Text>
        </View>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.textMuted} />
      </Pressable>

      {open
        ? section.tips.map((tip, index) => (
            <View key={index} style={styles.tipRow}>
              <View style={[styles.tipNumber, { backgroundColor: `${tint}1A` }]}>
                <Text style={[styles.tipNumberText, { color: tint }]}>{index + 1}</Text>
              </View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))
        : null}
    </View>
  );
}

export default function TipsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [crop, setCrop] = useState("wheat");
  const data = TIPS[crop];
  // the first section starts open; the rest open with a tap
  const [openKeys, setOpenKeys] = useState([data.sections[0].key]);

  const chooseCrop = (key) => {
    setCrop(key);
    setOpenKeys([TIPS[key].sections[0].key]);
  };

  const toggle = (key) =>
    setOpenKeys((keys) => (keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]));

  const cropImage = CROPS.find((item) => item.key === crop).image;
  const tipTotal = data.sections.reduce((sum, section) => sum + section.tips.length, 0);

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground source={cropImage} style={styles.hero}>
          <LinearGradient
            colors={["rgba(6,28,17,0.8)", "rgba(6,28,17,0.25)", "rgba(6,28,17,0.9)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={{ paddingTop: insets.top + spacing.lg }}>
            <BackButton to="Home" style={styles.back} />
            <Text style={styles.overline}>{t("tips.overline")}</Text>
            <Text style={styles.title}>{t("tips.title")}</Text>
          </View>
          <View>
            <Text style={styles.heroCrop}>{t(`crops.${crop}`)}</Text>
            <View style={styles.heroMeta}>
              <View style={styles.heroChip}>
                <Feather name="sun" size={12} color={colors.textOnDark} />
                <Text style={styles.heroChipText}>{data.season}</Text>
              </View>
              <View style={styles.heroChip}>
                <Feather name="check-circle" size={12} color={colors.textOnDark} />
                <Text style={styles.heroChipText}>{t("tips.count", { count: tipTotal })}</Text>
              </View>
            </View>
          </View>
        </ImageBackground>

        <View style={styles.body}>
          <View style={styles.switcher} accessibilityRole="tablist">
            {CROPS.map(({ key }) => {
              const selected = key === crop;
              return (
                <Pressable
                  key={key}
                  onPress={() => chooseCrop(key)}
                  style={[styles.switch, selected && styles.switchSelected]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.switchText, selected && styles.switchTextSelected]}>{t(`crops.${key}`)}</Text>
                </Pressable>
              );
            })}
          </View>

          {data.sections.map((section) => (
            <Section
              key={`${crop}-${section.key}`}
              section={section}
              open={openKeys.includes(section.key)}
              onToggle={() => toggle(section.key)}
            />
          ))}

          <View style={styles.note}>
            <Feather name="info" size={16} color={colors.primaryDeep} />
            <Text style={styles.noteText}>{t("tips.note")}</Text>
          </View>

          <Text style={styles.sourcesTitle}>{t("tips.sources")}</Text>
          {data.sources.map((source) => (
            <Pressable
              key={source.url}
              onPress={() => Linking.openURL(source.url)}
              style={styles.source}
              accessibilityRole="link"
            >
              <Text style={styles.sourceText}>{source.name}</Text>
              <Feather name="external-link" size={14} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },

  hero: {
    height: 300,
    paddingHorizontal: spacing.xl,
    paddingBottom: 52,
    justifyContent: "space-between",
    backgroundColor: colors.primaryDeep,
  },
  back: { marginBottom: spacing.lg },
  overline: { ...type.overline, color: colors.textOnDark, textTransform: "uppercase" },
  title: { ...type.h1, color: colors.textOnDark, marginTop: 4 },
  heroCrop: { ...type.h2, fontSize: 24, lineHeight: 30, color: colors.textOnDark },
  heroMeta: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  heroChipText: { ...type.caption, fontSize: 12, color: colors.textOnDark },

  body: { paddingHorizontal: spacing.lg, marginTop: -28 },
  switcher: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    marginBottom: spacing.lg,
    ...shadow.floating,
  },
  switch: { flex: 1, paddingVertical: 13, borderRadius: radius.pill, alignItems: "center" },
  switchSelected: { backgroundColor: colors.primary },
  switchText: { ...type.title, fontSize: 17, lineHeight: 22, color: colors.textMuted },
  switchTextSelected: { color: colors.textOnDark },

  card: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  cardIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardTitles: { flex: 1 },
  cardTitle: { ...type.title, color: colors.text },
  cardCount: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },

  tipRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  tipNumber: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 1 },
  tipNumberText: { ...type.title, fontSize: 12, lineHeight: 15 },
  tipText: { ...type.caption, fontSize: 14, lineHeight: 21, color: colors.text, flex: 1 },

  note: {
    flexDirection: "row",
    gap: 10,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    marginTop: spacing.sm,
  },
  noteText: { ...type.caption, color: colors.primaryDeep, flex: 1 },

  sourcesTitle: { ...type.overline, color: colors.textMuted, textTransform: "uppercase", marginTop: spacing.xl },
  source: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sourceText: { ...type.caption, fontSize: 12, color: colors.textMuted, flex: 1 },
});
