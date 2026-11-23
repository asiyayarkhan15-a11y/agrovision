import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { checkHealth, clearSavedBaseUrl, getBaseUrl, setBaseUrl } from "../api/client";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, fonts, radius, shadow, spacing, type } from "../theme";
import appConfig from "../../app.json";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "ur", label: "اردو" },
];

// the backend runs on the laptop; this row shows the address in use and can test or change it
function ServerRow() {
  const { t } = useLanguage();
  const [url, setUrl] = useState(getBaseUrl());
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(url);
  const [status, setStatus] = useState(null); // null | "testing" | "ok" | "fail"

  const save = async () => {
    setUrl(await setBaseUrl(draft));
    setEditing(false);
    setStatus(null);
  };

  const reset = async () => {
    const detected = await clearSavedBaseUrl();
    setUrl(detected);
    setDraft(detected);
    setEditing(false);
    setStatus(null);
  };

  const test = async () => {
    setStatus("testing");
    try {
      await checkHealth(8000);
      setStatus("ok");
    } catch {
      setStatus("fail");
    }
  };

  return (
    <View style={styles.serverRow}>
      <View style={styles.row}>
        <View style={styles.rowIcon}>
          <Feather name="server" size={18} color={colors.primary} />
        </View>
        <View style={styles.rowTextBlock}>
          <Text style={styles.rowLabel}>{t("profile.server")}</Text>
          <Text style={styles.rowSub} numberOfLines={1}>
            {url}
          </Text>
        </View>
        <Pressable onPress={() => setEditing((e) => !e)} hitSlop={8} accessibilityRole="button">
          <Text style={styles.link}>{t("profile.serverEdit")}</Text>
        </Pressable>
      </View>

      {editing ? (
        <View style={styles.serverEdit}>
          <TextInput
            style={styles.serverInput}
            value={draft}
            onChangeText={setDraft}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder={t("profile.serverHint")}
            placeholderTextColor="#A3AFA7"
          />
          <View style={styles.serverButtons}>
            <Pressable onPress={save} style={styles.serverSave} accessibilityRole="button">
              <Text style={styles.serverSaveText}>{t("profile.serverSave")}</Text>
            </Pressable>
            <Pressable onPress={reset} style={styles.serverGhost} accessibilityRole="button">
              <Text style={styles.link}>{t("profile.serverReset")}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <Pressable onPress={test} style={styles.testRow} accessibilityRole="button">
        {status === "testing" ? <ActivityIndicator size="small" color={colors.primary} /> : null}
        {status === "ok" ? <Feather name="check-circle" size={16} color={colors.primary} /> : null}
        {status === "fail" ? <Feather name="alert-circle" size={16} color={colors.danger} /> : null}
        {!status ? <Feather name="activity" size={16} color={colors.primary} /> : null}
        <Text
          style={[
            styles.testText,
            status === "fail" && { color: colors.danger },
            status === "ok" && { color: colors.primary },
          ]}
        >
          {status === "ok"
            ? t("profile.serverOk")
            : status === "fail"
              ? t("profile.serverFail")
              : status === "testing"
                ? t("profile.serverTesting")
                : t("profile.serverTest")}
        </Text>
      </Pressable>
    </View>
  );
}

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
      contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE }}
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

        <ServerRow />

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
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { ...type.h2, color: colors.textOnDark },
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
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTextBlock: { flex: 1 },
  rowLabel: { ...type.title, color: colors.text, flex: 1 },
  rowSub: { ...type.caption, color: colors.textMuted },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },

  serverRow: { paddingBottom: spacing.md },
  link: { ...type.label, color: colors.primary },
  serverEdit: { gap: spacing.sm, paddingBottom: spacing.sm },
  serverInput: {
    height: 46,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.border,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
  },
  serverButtons: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  serverSave: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  serverSaveText: { ...type.label, color: colors.textOnDark },
  serverGhost: { paddingVertical: 8, paddingHorizontal: 10 },
  testRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  testText: { ...type.caption, color: colors.primaryDeep, flex: 1 },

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
    height: 52,
    marginTop: spacing.xl,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "#F1D5D2",
    backgroundColor: "#FDF4F3",
  },
  logoutText: { ...type.title, color: colors.danger },
});
