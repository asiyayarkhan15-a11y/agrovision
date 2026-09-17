import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, radius, shadow, spacing, type } from "../theme";
import appConfig from "../../app.json";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
];

export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t, language, setLanguage } = useLanguage();
  const session = useSession();
  const user = session.user;

  const displayName = user?.name || user?.email || t("profile.guest");
  const subtitle = user?.name ? user.email : user?.email ? null : t("profile.guestSub");

  const logOut = async () => {
    await session.logOut();
    navigation.getParent()?.reset({ index: 0, routes: [{ name: "Welcome" }] });
  };

  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar style="dark" />
      <Text style={styles.heading}>{t("profile.title")}</Text>

      <View style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{displayName.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.userText}>
          <Text style={styles.userName} numberOfLines={1}>
            {displayName}
          </Text>
          {subtitle ? <Text style={styles.userSub}>{subtitle}</Text> : null}
        </View>
      </View>

      <View style={styles.group}>
        <View style={styles.row}>
          <View style={styles.rowIcon}>
            <Feather name="globe" size={18} color={colors.primary} />
          </View>
          <Text style={styles.rowLabel}>{t("profile.language")}</Text>
          <View style={styles.segment}>
            {LANGUAGES.map((l) => (
              <Pressable
                key={l.code}
                onPress={() => setLanguage(l.code)}
                style={[styles.segmentItem, language === l.code && styles.segmentActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: language === l.code }}
              >
                <Text style={[styles.segmentText, language === l.code && styles.segmentTextActive]}>{l.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.separator} />

        <View style={styles.row}>
          <View style={styles.rowIcon}>
            <Feather name="info" size={18} color={colors.primary} />
          </View>
          <View style={styles.rowTextBlock}>
            <Text style={styles.rowLabel}>{t("profile.about")}</Text>
            <Text style={styles.rowSub}>{t("profile.version", { version: appConfig.expo.version })}</Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={logOut}
        style={({ pressed }) => [styles.logout, pressed && { opacity: 0.85 }]}
        accessibilityRole="button"
      >
        <Feather name="log-out" size={18} color={colors.danger} />
        <Text style={styles.logoutText}>{t("profile.logout")}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.xl },
  heading: { ...type.h1, color: colors.text },

  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...type.h1, color: colors.primaryDeep },
  userText: { flex: 1 },
  userName: { ...type.h2, color: colors.textOnDark },
  userSub: { ...type.caption, color: colors.textOnDarkMuted, marginTop: 2 },

  group: {
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.lg },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextBlock: { flex: 1 },
  rowLabel: { ...type.title, color: colors.text, flex: 1 },
  rowSub: { ...type.caption, color: colors.textMuted },
  separator: { height: 1, backgroundColor: colors.border },

  segment: { flexDirection: "row", padding: 3, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted },
  segmentItem: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: radius.pill },
  segmentActive: { backgroundColor: colors.primary },
  segmentText: { ...type.label, fontSize: 13, color: colors.textMuted },
  segmentTextActive: { color: colors.textOnDark },

  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 56,
    marginTop: spacing.xl,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: "#F1D5D2",
    backgroundColor: "#FDF4F3",
  },
  logoutText: { ...type.title, color: colors.danger },
});
