import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, radius, shadow, spacing, type } from "../theme";

const CROPS = [
  { key: "wheat", diseases: 3, image: require("../../assets/images/crop_wheat.jpg") },
  { key: "rice", diseases: 5, image: require("../../assets/images/crop_rice.jpg") },
  { key: "cotton", diseases: 3, image: require("../../assets/images/crop_cotton.jpg") },
];

function greetingKey(hour) {
  if (hour < 12) return "home.morning";
  if (hour < 17) return "home.afternoon";
  return "home.evening";
}

function ActionCard({ icon, iconSet = "feather", title, subtitle, onPress }) {
  const Icon = iconSet === "mci" ? MaterialCommunityIcons : Feather;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <View style={styles.actionTop}>
        <View style={styles.actionIcon}>
          <Icon name={icon} size={22} color={colors.primary} />
        </View>
        <View style={styles.actionArrow}>
          <Feather name="arrow-up-right" size={16} color={colors.text} />
        </View>
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

export default function HomeScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t, language } = useLanguage();
  const { user } = useSession();

  const now = new Date();
  const name = user?.name ? user.name.split(" ")[0] : t("home.guestName");
  const initial = (user?.name || user?.email || "F").charAt(0).toUpperCase();
  const date = now.toLocaleDateString(language === "ur" ? "ur-PK" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + spacing.lg }]}
        >
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.greeting}>{t(greetingKey(now.getHours()))},</Text>
              <Text style={styles.name} numberOfLines={1}>
                {name}
              </Text>
              <View style={styles.dateRow}>
                <Feather name="calendar" size={13} color={colors.textOnDarkMuted} />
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
        </LinearGradient>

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
              <Feather name="camera" size={16} color={colors.primaryDeep} />
              <Text style={styles.heroButtonText}>{t("home.heroButton")}</Text>
            </Pressable>
          </ImageBackground>

          <Text style={styles.sectionTitle}>{t("home.quickActions")}</Text>
          <View style={styles.actions}>
            <ActionCard
              icon="leaf-maple"
              iconSet="mci"
              title={t("home.detect")}
              subtitle={t("home.detectSub")}
              onPress={() => navigation.navigate("Scan")}
            />
            <ActionCard
              icon="sprout-outline"
              iconSet="mci"
              title={t("home.recommend")}
              subtitle={t("home.recommendSub")}
              onPress={() => navigation.navigate("Crops")}
            />
          </View>

          <Text style={styles.sectionTitle}>{t("home.crops")}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cropList}
        >
          {CROPS.map((crop) => (
            <ImageBackground
              key={crop.key}
              source={crop.image}
              style={styles.crop}
              imageStyle={styles.cropImage}
              resizeMode="cover"
            >
              <LinearGradient
                colors={["rgba(6,28,17,0)", "rgba(6,28,17,0.85)"]}
                locations={[0.35, 1]}
                style={[StyleSheet.absoluteFill, styles.cropImage]}
              />
              <Text style={styles.cropName}>{t(`crops.${crop.key}`)}</Text>
              <View style={styles.cropChip}>
                <Text style={styles.cropChipText}>{t("home.diseases", { count: crop.diseases })}</Text>
              </View>
            </ImageBackground>
          ))}
        </ScrollView>

        <View style={styles.body}>
          <View style={styles.tip}>
            <View style={styles.tipIcon}>
              <Feather name="sun" size={20} color={colors.primaryDeep} />
            </View>
            <View style={styles.tipText}>
              <Text style={styles.tipTitle}>{t("home.tipTitle")}</Text>
              <Text style={styles.tipBody}>{t("home.tipText")}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },

  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 96,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.lg },
  headerText: { flex: 1 },
  greeting: { ...type.body, fontSize: 16, color: colors.textOnDarkMuted },
  name: { ...type.h1, color: colors.textOnDark },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  date: { ...type.caption, color: colors.textOnDarkMuted },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...type.h2, color: colors.primaryDeep },

  body: { paddingHorizontal: spacing.xl },

  hero: {
    marginTop: -72,
    minHeight: 196,
    padding: spacing.xl,
    borderRadius: radius.lg,
    justifyContent: "center",
    backgroundColor: colors.primaryDeep,
    ...shadow.floating,
  },
  heroImage: { borderRadius: radius.lg },
  heroEyebrow: { ...type.overline, color: colors.accent },
  heroTitle: { ...type.h2, fontSize: 22, lineHeight: 28, color: colors.textOnDark, marginTop: 6, maxWidth: 220 },
  heroText: { ...type.caption, fontSize: 14, lineHeight: 20, color: colors.textOnDarkMuted, marginTop: 4, maxWidth: 220 },
  heroButton: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: spacing.lg,
    height: 42,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  heroButtonText: { ...type.label, color: colors.primaryDeep },

  sectionTitle: { ...type.h2, color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },

  actions: { flexDirection: "row", gap: spacing.md },
  action: {
    flex: 1,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  actionTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  actionArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: { ...type.title, color: colors.text, marginTop: spacing.lg },
  actionSubtitle: { ...type.caption, color: colors.textMuted, marginTop: 2 },

  cropList: { paddingHorizontal: spacing.xl, gap: spacing.md },
  crop: { width: 150, height: 190, padding: spacing.md, justifyContent: "flex-end" },
  cropImage: { borderRadius: radius.lg },
  cropName: { ...type.h2, color: colors.textOnDark },
  cropChip: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  cropChipText: { ...type.caption, fontSize: 12, color: colors.textOnDark },

  tip: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.xxl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  tipIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  tipText: { flex: 1 },
  tipTitle: { ...type.title, color: colors.primaryDeep },
  tipBody: { ...type.caption, fontSize: 14, lineHeight: 20, color: colors.text, marginTop: 2 },
});
