import { useState } from "react";
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import CropDiseasesSheet from "../components/CropDiseasesSheet";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, header as headerBand, radius, shadow, spacing, type } from "../theme";

// labels are the disease model's classes (healthy left out), see docs/API_CONTRACT.md
const CROPS = [
  {
    key: "wheat",
    image: require("../../assets/images/crop_wheat.jpg"),
    labels: ["wheat_leaf_rust", "wheat_stripe_rust", "wheat_septoria"],
  },
  {
    key: "rice",
    image: require("../../assets/images/crop_rice.jpg"),
    labels: ["rice_bacterial_leaf_blight", "rice_brown_spot", "rice_leaf_blast", "rice_leaf_scald", "rice_narrow_brown_spot"],
  },
  {
    key: "cotton",
    image: require("../../assets/images/crop_cotton.jpg"),
    labels: ["cotton_bacterial_blight", "cotton_curl_virus", "cotton_fusarium_wilt"],
  },
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// "Tuesday, 24 November 2026", built by hand: Android's date formatting can drop the month name
function formatDate(d) {
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function greetingKey(hour) {
  if (hour < 12) return "home.morning";
  if (hour < 17) return "home.afternoon";
  return "home.evening";
}

function ActionRow({ icon, iconSet = "feather", title, subtitle, onPress, divider }) {
  const Icon = iconSet === "mci" ? MaterialCommunityIcons : Feather;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, divider && styles.actionDivider, pressed && styles.actionPressed]}
      accessibilityRole="button"
    >
      <View style={styles.actionIcon}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.actionText}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionSubtitle}>{subtitle}</Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useSession();
  const [openCrop, setOpenCrop] = useState(null);

  const scanCrop = (crop) => {
    setOpenCrop(null);
    navigation.navigate("Scan", { screen: "ScanLeaf", params: { crop } });
  };

  const now = new Date();
  const name = user?.name ? user.name.split(" ")[0] : t("home.guestName");
  const initial = (user?.name || user?.email || "F").charAt(0).toUpperCase();
  const date = formatDate(now);

  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.greeting} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {t(greetingKey(now.getHours()))},
              </Text>
              <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {name}
              </Text>
              <View style={styles.dateRow}>
                <Feather name="calendar" size={15} color={colors.primary} />
                <Text style={styles.date}>{date}</Text>
              </View>
            </View>
            <Pressable
              onPress={() => navigation.navigate("Profile")}
              style={styles.avatar}
              accessibilityRole="button"
              accessibilityLabel={t("tabs.profile")}
            >
              <Text style={styles.avatarText}>{initial}</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.body}>
          <ImageBackground
            source={require("../../assets/images/field.jpg")}
            style={styles.hero}
            imageStyle={styles.heroImage}
            resizeMode="cover"
          >
            <LinearGradient
              colors={["rgba(6,28,17,0.92)", "rgba(6,28,17,0.55)", "rgba(6,28,17,0.1)"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[StyleSheet.absoluteFill, styles.heroImage]}
            />
            <Text style={styles.heroEyebrow}>{t("home.heroEyebrow")}</Text>
            <Text style={styles.heroTitle}>{t("home.heroTitle")}</Text>
            <Text style={styles.heroText}>{t("home.heroText")}</Text>
            <Pressable
              onPress={() => navigation.navigate("Scan")}
              style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Feather name="camera" size={16} color={colors.primary} />
              <Text style={styles.heroButtonText}>{t("home.heroButton")}</Text>
            </Pressable>
          </ImageBackground>

          <Text style={styles.sectionTitle}>{t("home.quickActions")}</Text>
          <View style={styles.actions}>
            <ActionRow
              icon="leaf-maple"
              iconSet="mci"
              title={t("home.detect")}
              subtitle={t("home.detectSub")}
              onPress={() => navigation.navigate("Scan")}
            />
            <ActionRow
              icon="sprout-outline"
              iconSet="mci"
              title={t("home.recommend")}
              subtitle={t("home.recommendSub")}
              onPress={() => navigation.navigate("Crops")}
              divider
            />
            <ActionRow
              icon="book-open"
              title={t("tips.title")}
              subtitle={t("home.tipsSub")}
              onPress={() => navigation.navigate("Tips")}
              divider
            />
          </View>

          <Text style={styles.sectionTitle}>{t("home.crops")}</Text>
          <Text style={styles.sectionHint}>{t("home.cropsHint")}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cropList}
        >
          {CROPS.map((crop) => (
            <Pressable
              key={crop.key}
              onPress={() => setOpenCrop(crop)}
              style={({ pressed }) => pressed && styles.pressed}
              accessibilityRole="button"
              accessibilityLabel={t(`crops.${crop.key}`)}
            >
              <ImageBackground source={crop.image} style={styles.crop} imageStyle={styles.cropImage} resizeMode="cover">
                <LinearGradient
                  colors={["rgba(6,28,17,0)", "rgba(6,28,17,0.85)"]}
                  locations={[0.35, 1]}
                  style={[StyleSheet.absoluteFill, styles.cropImage]}
                />
                <View style={styles.cropOpen}>
                  <Feather name="chevron-up" size={14} color={colors.textOnDark} />
                </View>
                <Text style={styles.cropName}>{t(`crops.${crop.key}`)}</Text>
                <View style={styles.cropChip}>
                  <Text style={styles.cropChipText}>{t("home.diseases", { count: crop.labels.length })}</Text>
                </View>
              </ImageBackground>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.body}>
          <View style={styles.tip}>
            <Feather name="info" size={18} color={colors.primary} style={styles.tipIcon} />
            <View style={styles.tipText}>
              <Text style={styles.tipTitle}>{t("home.tipTitle")}</Text>
              <Text style={styles.tipBody}>{t("home.tipText")}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <CropDiseasesSheet crop={openCrop} onClose={() => setOpenCrop(null)} onScan={scanCrop} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.9 },

  header: headerBand,
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.lg },
  headerText: { flex: 1 },
  greeting: { ...type.h2, fontSize: 20, lineHeight: 26, fontFamily: type.label.fontFamily, color: colors.text },
  name: { ...type.h1, fontSize: 30, lineHeight: 36, color: colors.text, marginTop: 2 },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.sm },
  date: { ...type.label, fontSize: 15, lineHeight: 20, color: colors.textMuted },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...type.h2, fontSize: 20, color: colors.textOnDark },

  body: { paddingHorizontal: spacing.lg },

  hero: {
    marginTop: spacing.xl,
    minHeight: 184,
    padding: spacing.xl,
    borderRadius: radius.lg,
    justifyContent: "center",
    backgroundColor: colors.primaryDeep,
    ...shadow.floating,
  },
  heroImage: { borderRadius: radius.lg },
  heroEyebrow: { ...type.overline, color: colors.textOnDark },
  heroTitle: { ...type.h2, fontSize: 20, lineHeight: 26, color: colors.textOnDark, marginTop: 6, maxWidth: 230 },
  heroText: { ...type.caption, color: colors.textOnDarkMuted, marginTop: 4, maxWidth: 230 },
  heroButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.lg,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  heroButtonText: { ...type.label, color: colors.primary },

  sectionTitle: { ...type.h2, fontSize: 20, lineHeight: 26, color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },
  sectionHint: { ...type.caption, color: colors.textMuted, marginTop: -spacing.sm, marginBottom: spacing.md },

  actions: { borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden", ...shadow.card },
  action: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: 14, paddingHorizontal: spacing.lg },
  actionDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  actionPressed: { backgroundColor: colors.surfaceMuted },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { flex: 1 },
  actionTitle: { ...type.title, color: colors.text },
  actionSubtitle: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },

  cropList: { paddingHorizontal: spacing.lg, gap: spacing.md },
  crop: { width: 140, height: 168, padding: spacing.md, justifyContent: "flex-end" },
  cropImage: { borderRadius: radius.md },
  cropOpen: {
    position: "absolute",
    top: spacing.sm,
    right: spacing.sm,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  cropName: { ...type.title, fontSize: 16, color: colors.textOnDark },
  cropChip: { marginTop: 2 },
  cropChipText: { ...type.caption, fontSize: 12, color: colors.textOnDarkMuted },

  tip: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.xxl,
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  tipIcon: { marginTop: 1 },
  tipText: { flex: 1 },
  tipTitle: { ...type.title, color: colors.text },
  tipBody: { ...type.caption, color: colors.textMuted, marginTop: 2 },
});
