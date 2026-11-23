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

  const now = new Date();
  const name = user?.name ? user.name.split(" ")[0] : t("home.guestName");
  const initial = (user?.name || user?.email || "F").charAt(0).toUpperCase();
  // short form ("Tue, 24 Nov") so the name beside it has room
  const date = now.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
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
              <Text style={styles.greeting} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {t(greetingKey(now.getHours()))},
              </Text>
              <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {name}
              </Text>
            </View>
            <View style={styles.headerSide}>
              <View style={styles.dateRow}>
                <Feather name="calendar" size={17} color={colors.textOnDark} />
                <Text style={styles.date}>{date}</Text>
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
            <Feather name="info" size={18} color={colors.primary} style={styles.tipIcon} />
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
  pressed: { opacity: 0.9 },

  header: { paddingHorizontal: spacing.xl, paddingBottom: 88 },
  headerRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.lg },
  headerText: { flex: 1 },
  greeting: { ...type.h2, fontSize: 23, lineHeight: 29, fontFamily: type.label.fontFamily, color: colors.textOnDark },
  name: { ...type.h1, fontSize: 28, lineHeight: 34, color: colors.textOnDark, marginTop: 2 },
  headerSide: { alignItems: "flex-end", gap: spacing.md },
  dateRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  date: { ...type.title, fontSize: 17, lineHeight: 22, color: colors.textOnDark },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...type.title, color: colors.textOnDark },

  body: { paddingHorizontal: spacing.lg },

  hero: {
    marginTop: -64,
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
