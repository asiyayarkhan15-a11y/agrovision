// My history: the logged-in farmer's saved leaf scans and crop recommendations (Supabase).
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { loadHistory } from "../api/history";
import BackButton from "../components/BackButton";
import Button from "../components/Button";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, header as headerBand, radius, shadow, spacing, type } from "../theme";

const CROP_IMAGES = {
  wheat: require("../../assets/images/crop_wheat.jpg"),
  rice: require("../../assets/images/crop_rice.jpg"),
  cotton: require("../../assets/images/crop_cotton.jpg"),
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "25 Nov 2026, 10:42 am"
function formatDate(iso) {
  const d = new Date(iso);
  const h = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${((h + 11) % 12) + 1}:${minutes} ${h < 12 ? "am" : "pm"}`;
}

function scanTitle(scan, t) {
  if (scan.status === "not_leaf") return t("history.notLeaf");
  if (scan.status === "wrong_crop") return t("history.wrongCrop");
  if (scan.status === "unclear_image") return t("history.unclear");
  if (scan.status === "not_confident") return t("history.notSure");
  return t(`diseases.${scan.disease}`);
}

function scanColor(scan) {
  if (scan.status !== "ok") return "#9A6A16";
  return scan.disease?.endsWith("_healthy") ? colors.primary : "#B4552F";
}

function ScanCard({ scan }) {
  const { t } = useLanguage();
  return (
    <View style={styles.card}>
      <Image source={CROP_IMAGES[scan.crop]} style={styles.cardImage} />
      <View style={styles.cardText}>
        <View style={styles.titleRow}>
          <View style={[styles.dot, { backgroundColor: scanColor(scan) }]} />
          <Text style={styles.cardTitle} numberOfLines={1}>
            {scanTitle(scan, t)}
          </Text>
        </View>
        <Text style={styles.cardSub}>
          {t(`crops.${scan.crop}`)}
          {scan.status === "ok" ? `  ·  ${t("history.confidence", { value: scan.confidence })}` : ""}
        </Text>
        <Text style={styles.cardDate}>{formatDate(scan.created_at)}</Text>
      </View>
    </View>
  );
}

function CropCard({ item }) {
  const { t } = useLanguage();
  const others = item.recommendations.slice(1).map((r) => t(`crops.${r.crop}`));
  return (
    <View style={styles.card}>
      <View style={styles.cropIcon}>
        <MaterialCommunityIcons name="sprout" size={24} color={colors.primary} />
      </View>
      <View style={styles.cardText}>
        <Text style={styles.cardTitle}>{t(`crops.${item.top_crop}`)}</Text>
        <Text style={styles.cardSub}>
          N {item.nitrogen} · P {item.phosphorus} · K {item.potassium} · pH {item.ph}
        </Text>
        {others.length ? <Text style={styles.cardSub}>{t("history.also", { crops: others.join(", ") })}</Text> : null}
        <Text style={styles.cardDate}>{formatDate(item.created_at)}</Text>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user } = useSession();
  const isGuest = !user || user.isGuest;

  const [tab, setTab] = useState("scans");
  const [state, setState] = useState({ status: "loading" });

  const load = useCallback(() => {
    if (isGuest) return;
    setState({ status: "loading" });
    loadHistory()
      .then((data) => setState({ status: "done", data }))
      .catch((error) => setState({ status: "error", error }));
  }, [isGuest]);

  useEffect(load, [load]);

  const items = state.data ? (tab === "scans" ? state.data.scans : state.data.recommendations) : [];

  return (
    <View style={styles.fill}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }} showsVerticalScrollIndicator={false}>
        <View style={[styles.header, { paddingTop: insets.top + spacing.lg }]}>
          <BackButton dark style={styles.back} />
          <Text style={styles.title}>{t("history.title")}</Text>
          <Text style={styles.subtitle}>{t("history.subtitle")}</Text>
        </View>

        <View style={styles.body}>
          {isGuest ? (
            <View style={styles.message}>
              <Feather name="lock" size={24} color={colors.primary} />
              <Text style={styles.messageTitle}>{t("history.guestTitle")}</Text>
              <Text style={styles.messageText}>{t("history.guestText")}</Text>
            </View>
          ) : (
            <>
              <View style={styles.switcher}>
                {["scans", "crops"].map((key) => (
                  <Pressable
                    key={key}
                    onPress={() => setTab(key)}
                    style={[styles.switch, tab === key && styles.switchSelected]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab === key }}
                  >
                    <Text style={[styles.switchText, tab === key && styles.switchTextSelected]}>
                      {t(key === "scans" ? "history.tabScans" : "history.tabCrops")}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {state.status === "loading" ? <ActivityIndicator size="large" color={colors.primary} style={styles.loading} /> : null}

              {state.status === "error" ? (
                <View style={styles.message}>
                  <Feather name="wifi-off" size={24} color={colors.danger} />
                  <Text style={styles.messageTitle}>{t("history.errorTitle")}</Text>
                  <Text style={styles.messageText}>{state.error.message}</Text>
                  <Button label={t("history.retry")} icon="refresh-cw" onPress={load} style={styles.retry} />
                </View>
              ) : null}

              {state.status === "done" && items.length === 0 ? (
                <View style={styles.message}>
                  <Feather name="clock" size={24} color={colors.primary} />
                  <Text style={styles.messageText}>{t(tab === "scans" ? "history.emptyScans" : "history.emptyCrops")}</Text>
                </View>
              ) : null}

              {state.status === "done"
                ? items.map((item) =>
                    tab === "scans" ? <ScanCard key={item.id} scan={item} /> : <CropCard key={item.id} item={item} />
                  )
                : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  header: headerBand,
  back: { marginBottom: spacing.lg },
  title: { ...type.h1, fontSize: 28, lineHeight: 34, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted, marginTop: 4 },

  body: { paddingHorizontal: spacing.lg, marginTop: spacing.xl },
  switcher: {
    flexDirection: "row",
    padding: 4,
    gap: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    marginBottom: spacing.lg,
    ...shadow.card,
  },
  switch: { flex: 1, paddingVertical: 11, borderRadius: radius.pill, alignItems: "center" },
  switchSelected: { backgroundColor: colors.primary },
  switchText: { ...type.title, color: colors.textMuted },
  switchTextSelected: { color: colors.textOnDark },

  loading: { marginTop: spacing.xxl },

  card: {
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  cardImage: { width: 64, height: 64, borderRadius: radius.md },
  cropIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardText: { flex: 1, justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  cardTitle: { ...type.title, fontSize: 16, color: colors.text, flexShrink: 1 },
  cardSub: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  cardDate: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: 4 },

  message: {
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  messageTitle: { ...type.title, fontSize: 16, color: colors.text, textAlign: "center" },
  messageText: { ...type.caption, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: "center" },
  retry: { marginTop: spacing.md, alignSelf: "stretch" },
});