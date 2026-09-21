import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { detectDisease } from "../api/client";
import Button from "../components/Button";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { colors, radius, shadow, spacing, type } from "../theme";

// status -> how the result card looks
const TONES = {
  healthy: { bg: colors.primary, icon: "check-circle", accent: colors.accent },
  disease: { bg: "#B4552F", icon: "alert-octagon", accent: "#FFC98A" },
  unsure: { bg: "#9A6A16", icon: "help-circle", accent: "#F6D488" },
};

const TREATMENT_SECTIONS = [
  { key: "organic", icon: "feather", tint: colors.primary },
  { key: "chemical", icon: "droplet", tint: "#B4552F" },
  { key: "prevention", icon: "shield", tint: "#9A6A16" },
];

// organic / chemical / preventive advice from backend/data/treatments.json
function Treatment({ treatment }) {
  const { t } = useLanguage();
  return (
    <View style={styles.treatmentWrap}>
      <Text style={styles.sectionTitle}>{t("diagnosis.treatmentTitle")}</Text>

      {treatment.symptoms ? (
        <View style={styles.symptomCard}>
          <View style={styles.treatmentHead}>
            <Feather name="eye" size={16} color={colors.primaryDeep} />
            <Text style={styles.treatmentHeadText}>{t("diagnosis.symptoms")}</Text>
          </View>
          <Text style={styles.symptomText}>{treatment.symptoms}</Text>
        </View>
      ) : null}

      {TREATMENT_SECTIONS.map(({ key, icon, tint }) =>
        treatment[key]?.length ? (
          <View key={key} style={styles.card}>
            <View style={styles.treatmentHead}>
              <View style={[styles.treatmentIcon, { backgroundColor: `${tint}1A` }]}>
                <Feather name={icon} size={15} color={tint} />
              </View>
              <Text style={[styles.treatmentHeadText, { color: tint }]}>{t(`diagnosis.${key}`)}</Text>
            </View>
            {treatment[key].map((line, index) => (
              <View key={index} style={styles.bulletRow}>
                <View style={[styles.bullet, { backgroundColor: tint }]} />
                <Text style={styles.bulletText}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null
      )}

      <Text style={styles.disclaimer}>{t("diagnosis.disclaimer")}</Text>
      {treatment.source?.name ? (
        <Text style={styles.source}>{t("diagnosis.sourceLabel", { name: treatment.source.name })}</Text>
      ) : null}
    </View>
  );
}

export default function DiseaseResultScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { photo, crop } = route.params;

  const [state, setState] = useState({ status: "loading" });

  const load = useCallback(() => {
    let active = true;
    setState({ status: "loading" });
    detectDisease(photo, crop)
      .then((data) => active && setState({ status: "done", data }))
      .catch((error) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
  }, [photo, crop]);

  useEffect(load, [load]);

  const data = state.data;
  const prediction = data?.prediction;
  const isHealthy = prediction?.is_healthy;
  const unsure = data && data.status !== "ok";
  const tone = unsure ? TONES.unsure : isHealthy ? TONES.healthy : TONES.disease;

  const headline = () => {
    if (data.status === "unclear_image") return { title: t("diagnosis.unclearTitle"), text: t("diagnosis.unclearText") };
    if (data.status === "not_confident")
      return { title: t("diagnosis.notConfidentTitle"), text: t("diagnosis.notConfidentText") };
    if (isHealthy) return { title: t("diagnosis.healthyTitle"), text: t("diagnosis.healthyText") };
    return { title: t(`diseases.${prediction.label}`), text: t("diagnosis.diseaseFound") };
  };

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.photoWrap}>
          <Image source={{ uri: photo }} style={styles.photo} />
          <LinearGradient
            colors={["rgba(6,28,17,0.75)", "rgba(6,28,17,0.1)", "rgba(6,28,17,0.85)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.photoTop, { paddingTop: insets.top + spacing.sm }]}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.back}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("diagnosis.retake")}
            >
              <Feather name="chevron-left" size={22} color={colors.textOnDark} />
            </Pressable>
            <View style={styles.cropChip}>
              <Text style={styles.cropChipText}>{t(`crops.${crop}`)}</Text>
            </View>
          </View>
          <Text style={styles.photoTitle}>{t("diagnosis.title")}</Text>
        </View>

        {state.status === "loading" ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>{t("diagnosis.loading")}</Text>
            <Text style={styles.loadingNote}>{t("diagnosis.loadingNote")}</Text>
          </View>
        ) : null}

        {state.status === "error" ? (
          <View style={styles.body}>
            <View style={styles.errorCard}>
              <View style={styles.errorIcon}>
                <Feather name="wifi-off" size={24} color={colors.danger} />
              </View>
              <Text style={styles.errorTitle}>{t("diagnosis.errorTitle")}</Text>
              <Text style={styles.errorText}>{state.error.message}</Text>
              <Button label={t("diagnosis.retry")} icon="refresh-cw" onPress={load} style={styles.errorButton} />
              <Button label={t("diagnosis.retake")} variant="outline" onPress={() => navigation.goBack()} />
            </View>
          </View>
        ) : null}

        {state.status === "done" ? (
          <View style={styles.body}>
            <View style={[styles.resultCard, { backgroundColor: tone.bg }]}>
              <View style={[styles.resultIcon, { backgroundColor: tone.accent }]}>
                <Feather name={tone.icon} size={26} color={colors.primaryDeep} />
              </View>
              <Text style={styles.resultTitle}>{headline().title}</Text>
              <Text style={styles.resultText}>{headline().text}</Text>
              {data.status === "ok" ? (
                <View style={styles.confidenceRow}>
                  <View style={styles.confidenceTrack}>
                    <View
                      style={[
                        styles.confidenceFill,
                        { width: `${Math.max(4, prediction.confidence)}%`, backgroundColor: tone.accent },
                      ]}
                    />
                  </View>
                  <Text style={styles.confidenceValue}>
                    {t("diagnosis.confidence", { value: prediction.confidence })}
                  </Text>
                </View>
              ) : null}
            </View>

            {data.top3?.length ? (
              <>
                <Text style={styles.sectionTitle}>{t("diagnosis.others")}</Text>
                <View style={styles.card}>
                  {data.top3.map((item, index) => (
                    <View key={item.label} style={[styles.row, index > 0 && styles.rowDivider]}>
                      <Text style={styles.rowName} numberOfLines={1}>
                        {t(`diseases.${item.label}`)}
                      </Text>
                      <View style={styles.rowTrack}>
                        <View style={[styles.rowFill, { width: `${Math.max(4, item.confidence)}%` }]} />
                      </View>
                      <Text style={styles.rowValue}>{item.confidence}%</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            {data.treatment ? <Treatment treatment={data.treatment} /> : null}

            <Button
              label={t("diagnosis.retake")}
              variant="outline"
              icon="camera"
              onPress={() => navigation.goBack()}
              style={styles.retake}
            />
            <Text style={styles.model}>{t("diagnosis.model", { version: data.model_version })}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },

  photoWrap: { height: 280, backgroundColor: colors.primaryDeep },
  photo: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  photoTop: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  cropChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
  },
  cropChipText: { ...type.label, color: colors.textOnDark },
  photoTitle: {
    ...type.h1,
    color: colors.textOnDark,
    position: "absolute",
    left: spacing.lg,
    bottom: spacing.xxl + spacing.md,
  },

  body: { paddingHorizontal: spacing.lg, marginTop: -28 },
  centered: { alignItems: "center", paddingHorizontal: spacing.xl, paddingTop: 48 },
  loadingText: { ...type.h2, color: colors.text, marginTop: spacing.lg },
  loadingNote: { ...type.caption, color: colors.textMuted, marginTop: 6, textAlign: "center" },

  resultCard: { padding: spacing.xl, borderRadius: radius.lg, ...shadow.floating },
  resultIcon: { width: 54, height: 54, borderRadius: 27, alignItems: "center", justifyContent: "center" },
  resultTitle: { ...type.h1, fontSize: 26, lineHeight: 32, color: colors.textOnDark, marginTop: spacing.lg },
  resultText: { ...type.body, color: colors.textOnDarkMuted, marginTop: 6 },
  confidenceRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  confidenceTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" },
  confidenceFill: { height: "100%", borderRadius: 4 },
  confidenceValue: { ...type.label, color: colors.textOnDark },

  sectionTitle: { ...type.h2, color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowName: { ...type.label, color: colors.text, width: 120 },
  rowTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: "hidden" },
  rowFill: { height: "100%", borderRadius: 4, backgroundColor: colors.primary },
  rowValue: { ...type.label, color: colors.textMuted, width: 48, textAlign: "right" },

  treatmentWrap: { marginTop: spacing.sm },
  symptomCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.md,
  },
  symptomText: { ...type.caption, fontSize: 14, lineHeight: 20, color: colors.primaryDeep, marginTop: 8 },
  treatmentHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  treatmentHeadText: { ...type.title, fontSize: 15, color: colors.primaryDeep },
  treatmentIcon: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  bulletRow: { flexDirection: "row", gap: 10, marginTop: spacing.md },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  bulletText: { ...type.caption, fontSize: 14, lineHeight: 21, color: colors.text, flex: 1 },
  disclaimer: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: spacing.lg },
  source: { ...type.caption, fontSize: 11, color: colors.textMuted, marginTop: 4 },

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

  retake: { marginTop: spacing.xl },
  model: { ...type.caption, fontSize: 11, color: colors.textMuted, textAlign: "center", marginTop: spacing.md },
});
