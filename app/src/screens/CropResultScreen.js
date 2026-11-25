import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { recommendCrop } from "../api/client";
import { saveRecommendation } from "../api/history";
import Button from "../components/Button";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, radius, shadow, spacing, type } from "../theme";

export default function CropResultScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { soil } = route.params;
  const { user } = useSession();
  const canSave = Boolean(user && !user.isGuest);

  const [state, setState] = useState({ status: "loading" });

  const load = useCallback(() => {
    let active = true;
    setState({ status: "loading" });
    recommendCrop(soil)
      .then((data) => {
        if (canSave) saveRecommendation(soil, data);
        if (active) setState({ status: "done", data });
      })
      .catch((error) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
  }, [soil, canSave]);

  useEffect(load, [load]);

  const [best, ...others] = state.data?.recommendations ?? [];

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
          style={[styles.header, { paddingTop: insets.top + spacing.sm }]}
        >
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.back}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t("result.edit")}
          >
            <Feather name="chevron-left" size={22} color={colors.textOnDark} />
          </Pressable>
          <Text style={styles.title}>{t("result.title")}</Text>
        </LinearGradient>

        {state.status === "loading" ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>{t("result.loading")}</Text>
            <Text style={styles.loadingNote}>{t("result.loadingNote")}</Text>
          </View>
        ) : null}

        {state.status === "error" ? (
          <View style={styles.body}>
            <View style={styles.errorCard}>
              <View style={styles.errorIcon}>
                <Feather name="wifi-off" size={24} color={colors.danger} />
              </View>
              <Text style={styles.errorTitle}>{t("result.errorTitle")}</Text>
              <Text style={styles.errorText}>{state.error.message}</Text>
              <Button label={t("result.retry")} icon="refresh-cw" onPress={load} style={styles.errorButton} />
              <Button label={t("result.edit")} variant="outline" onPress={() => navigation.goBack()} />
            </View>
          </View>
        ) : null}

        {state.status === "done" ? (
          <View style={styles.body}>
            <View style={styles.bestCard}>
              <LinearGradient
                colors={[colors.primary, colors.primaryDeep]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.bestLabel}>{t("result.bestMatch")}</Text>
              <View style={styles.bestRow}>
                <View style={styles.bestIcon}>
                  <MaterialCommunityIcons name="sprout" size={26} color={colors.textOnDark} />
                </View>
                <View style={styles.bestText}>
                  <Text style={styles.bestName}>{t(`crops.${best.crop}`)}</Text>
                  <Text style={styles.bestConfidence}>{t("result.match", { value: best.confidence })}</Text>
                </View>
              </View>
              <View style={styles.bestBarTrack}>
                <View style={[styles.bestBarFill, { width: `${Math.max(4, best.confidence)}%` }]} />
              </View>
            </View>

            {others.length ? (
              <>
                <Text style={styles.sectionTitle}>{t("result.others")}</Text>
                <View style={styles.card}>
                  {others.map((item, index) => (
                    <View key={item.crop} style={[styles.otherRow, index > 0 && styles.otherRowDivider]}>
                      <Text style={styles.otherName}>{t(`crops.${item.crop}`)}</Text>
                      <View style={styles.otherBarTrack}>
                        <View style={[styles.otherBarFill, { width: `${Math.max(4, item.confidence)}%` }]} />
                      </View>
                      <Text style={styles.otherValue}>{item.confidence}%</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {state.data.warnings?.length ? (
              <View style={styles.warningCard}>
                <View style={styles.warningHead}>
                  <Feather name="alert-triangle" size={18} color="#9A6A16" />
                  <Text style={styles.warningTitle}>{t("result.warningsTitle")}</Text>
                </View>
                <Text style={styles.warningText}>{t("result.warningsText")}</Text>
                {state.data.warnings.map((w) => (
                  <Text key={w.field} style={styles.warningItem}>
                    •{" "}
                    {t("result.warningField", {
                      field: t(`soil.${w.field}`),
                      value: w.value,
                      min: w.min,
                      max: w.max,
                    })}
                  </Text>
                ))}
              </View>
            ) : null}

            <Button
              label={t("result.edit")}
              variant="outline"
              icon="edit-3"
              onPress={() => navigation.goBack()}
              style={styles.editButton}
            />
            <Text style={styles.model}>{t("result.model", { version: state.data.model_version })}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },

  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 56,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { ...type.h1, color: colors.textOnDark, marginTop: spacing.lg },

  body: { paddingHorizontal: spacing.lg, marginTop: -32 },
  centered: { alignItems: "center", paddingHorizontal: spacing.xl, paddingTop: 72 },
  loadingText: { ...type.h2, color: colors.text, marginTop: spacing.lg },
  loadingNote: { ...type.caption, color: colors.textMuted, marginTop: 6, textAlign: "center" },

  bestCard: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    overflow: "hidden",
    backgroundColor: colors.primary,
    ...shadow.floating,
  },
  bestLabel: { ...type.overline, color: colors.accent },
  bestRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.md },
  bestIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  bestText: { flex: 1 },
  bestName: { ...type.h1, color: colors.textOnDark },
  bestConfidence: { ...type.label, color: colors.textOnDarkMuted, marginTop: 2 },
  bestBarTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.22)",
    marginTop: spacing.lg,
    overflow: "hidden",
  },
  bestBarFill: { height: "100%", borderRadius: 4, backgroundColor: colors.textOnDark },

  sectionTitle: { ...type.h2, color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  otherRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  otherRowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  otherName: { ...type.title, color: colors.text, width: 100 },
  otherBarTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: "hidden" },
  otherBarFill: { height: "100%", borderRadius: 4, backgroundColor: colors.primary },
  otherValue: { ...type.label, color: colors.textMuted, width: 48, textAlign: "right" },

  warningCard: {
    marginTop: spacing.xl,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: "#FBF3E4",
    borderWidth: 1,
    borderColor: "#EFDCB8",
  },
  warningHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  warningTitle: { ...type.title, color: "#7A5310" },
  warningText: { ...type.caption, color: "#7A5310", marginTop: 6 },
  warningItem: { ...type.caption, color: "#7A5310", marginTop: 4 },

  errorCard: {
    padding: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: "center",
    ...shadow.card,
  },
  errorIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FDF4F3",
    alignItems: "center",
    justifyContent: "center",
  },
  errorTitle: { ...type.h2, color: colors.text, marginTop: spacing.lg, textAlign: "center" },
  errorText: { ...type.body, color: colors.textMuted, marginTop: 6, textAlign: "center" },
  errorButton: { alignSelf: "stretch", marginTop: spacing.xl, marginBottom: spacing.md },

  editButton: { marginTop: spacing.xl },
  model: { ...type.caption, fontSize: 11, color: colors.textMuted, textAlign: "center", marginTop: spacing.md },
});
