import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { detectDisease } from "../api/client";
import { saveScan } from "../api/history";
import Button from "../components/Button";
import PhotoViewer from "../components/PhotoViewer";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { DISEASE_PHOTOS } from "../data/diseasePhotos";
import { useLanguage } from "../i18n";
import { useSession } from "../session";
import { colors, radius, shadow, spacing, type } from "../theme";

// status -> how the result card looks
const TONES = {
  healthy: { bg: colors.primary, icon: "check-circle", accent: colors.accent },
  disease: { bg: "#B4552F", icon: "alert-octagon", accent: "#FFC98A" },
  unsure: { bg: "#9A6A16", icon: "help-circle", accent: "#F6D488" },
};

// below the backend's confidence threshold but at least this sure: show the best answer as "Most likely"
const LIKELY_MIN = 40;
// possibilities below this are not worth comparing
const COMPARE_MIN = 10;

// "Most likely" result: the top answers side by side with an example photo, so the farmer can compare
function CompareCard({ items, onOpen }) {
  const { t } = useLanguage();
  return (
    <View style={styles.compare}>
      {items.map((item, index) => {
        const photo = DISEASE_PHOTOS[item.label];
        return (
          <View key={item.label} style={[styles.compareRow, index > 0 && styles.rowDivider]}>
            {photo ? (
              <Pressable
                onPress={() => onOpen(item.label)}
                style={styles.comparePhoto}
                accessibilityRole="imagebutton"
                accessibilityLabel={t(`diseases.${item.label}`)}
              >
                <Image source={photo.thumb} style={styles.comparePhotoImage} />
                <View style={styles.compareZoom}>
                  <Feather name="maximize-2" size={10} color={colors.textOnDark} />
                </View>
              </Pressable>
            ) : (
              <View style={[styles.comparePhoto, styles.comparePhotoEmpty]}>
                <Feather name="check-circle" size={22} color={colors.primary} />
              </View>
            )}
            <View style={styles.compareText}>
              <Text style={styles.compareName}>{t(`diseases.${item.label}`)}</Text>
              {photo ? <Text style={styles.compareInfo}>{t(`diseaseInfo.${item.label}`)}</Text> : null}
            </View>
            <Text style={styles.compareValue}>{Math.round(item.confidence)}%</Text>
          </View>
        );
      })}
    </View>
  );
}

const TREATMENT_SECTIONS = [
  { key: "organic", icon: "feather", tint: colors.primary },
  { key: "chemical", icon: "droplet", tint: "#B4552F" },
  { key: "prevention", icon: "shield", tint: "#9A6A16" },
];

// the one line to act on first, picked from the sourced advice in backend/data/treatments.json
const KEY_STEP = {
  wheat_leaf_rust: ["chemical", 1],
  wheat_stripe_rust: ["chemical", 0],
  wheat_septoria: ["chemical", 0],
  rice_bacterial_leaf_blight: ["chemical", 1],
  rice_brown_spot: ["organic", 0],
  rice_leaf_blast: ["chemical", 1],
  rice_leaf_scald: ["chemical", 1],
  rice_narrow_brown_spot: ["chemical", 1],
  cotton_bacterial_blight: ["chemical", 0],
  cotton_curl_virus: ["organic", 0],
  cotton_fusarium_wilt: ["prevention", 2],
};

function KeyStep({ text }) {
  const { t } = useLanguage();
  return (
    <View style={styles.keyCard}>
      <View style={styles.cardHead}>
        <View style={styles.keyIcon}>
          <Feather name="zap" size={16} color={colors.primary} />
        </View>
        <Text style={styles.keyLabel}>{t("diagnosis.keyStep")}</Text>
      </View>
      <Text style={styles.keyText}>{text}</Text>
    </View>
  );
}

// organic / chemical / prevention as tabs, so only one short list is on screen at a time
function TreatmentTabs({ treatment, initial }) {
  const { t } = useLanguage();
  const sections = TREATMENT_SECTIONS.filter(({ key }) => treatment[key]?.length);
  const [active, setActive] = useState(sections.some(({ key }) => key === initial) ? initial : sections[0]?.key);
  const current = sections.find(({ key }) => key === active);
  if (!current) return null;

  return (
    <View style={styles.card}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {sections.map(({ key, icon, tint }) => {
          const selected = key === active;
          return (
            <Pressable
              key={key}
              onPress={() => setActive(key)}
              style={[styles.tab, selected && { backgroundColor: tint }]}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Feather name={icon} size={14} color={selected ? colors.textOnDark : colors.textMuted} />
              <Text style={[styles.tabText, selected && styles.tabTextSelected]} numberOfLines={1}>
                {t(`diagnosis.${key}Short`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {treatment[active].map((line, index) => (
        <View key={index} style={styles.stepRow}>
          <View style={[styles.stepNumber, { backgroundColor: `${current.tint}1A` }]}>
            <Text style={[styles.stepNumberText, { color: current.tint }]}>{index + 1}</Text>
          </View>
          <Text style={styles.stepText}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

function Collapsible({ icon, title, initiallyOpen = false, children }) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        style={styles.collapseHead}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <View style={styles.collapseIcon}>
          <Feather name={icon} size={16} color={colors.primary} />
        </View>
        <Text style={styles.collapseTitle}>{title}</Text>
        <Feather name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.textMuted} />
      </Pressable>
      {open ? <View style={styles.collapseBody}>{children}</View> : null}
    </View>
  );
}

function HealthyTips() {
  const { t } = useLanguage();
  const tips = t("diagnosis.healthyTips");
  return (
    <View style={styles.healthyCard}>
      <View style={styles.cardHead}>
        <View style={styles.keyIcon}>
          <Feather name="sun" size={16} color={colors.primary} />
        </View>
        <Text style={styles.healthyTitle}>{t("diagnosis.healthyTipsTitle")}</Text>
      </View>
      {Array.isArray(tips)
        ? tips.map((tip, index) => (
            <View key={index} style={styles.stepRow}>
              <Feather name="check" size={16} color={colors.primary} style={styles.tipIcon} />
              <Text style={[styles.stepText, styles.tipText]}>{tip}</Text>
            </View>
          ))
        : null}
    </View>
  );
}

export default function DiseaseResultScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
    const { photo, crop } = route.params;
  const { user } = useSession();
  const canSave = Boolean(user && !user.isGuest); // guests have no account to save to

  const [state, setState] = useState({ status: "loading" });

  const load = useCallback(() => {
    let active = true;
    setState({ status: "loading" });
    detectDisease(photo, crop)
      .then((data) => {
        if (canSave) saveScan(crop, data);
        if (active) setState({ status: "done", data });
      })
      .catch((error) => active && setState({ status: "error", error }));
    return () => {
      active = false;
    };
  }, [photo, crop, canSave]);

  useEffect(load, [load]);

  const data = state.data;
  const prediction = data?.prediction;
  const isHealthy = prediction?.is_healthy;
  const unsure = data && data.status !== "ok";
  const tone = unsure ? TONES.unsure : isHealthy ? TONES.healthy : TONES.disease;
  const likely = data?.status === "not_confident" && prediction?.confidence >= LIKELY_MIN;
  const compareItems = likely ? data.top3.filter((item) => item.confidence >= COMPARE_MIN) : [];
  const [zoom, setZoom] = useState(null); // disease label shown large

  const treatment = data?.treatment;
  const [keySection, keyIndex] = KEY_STEP[prediction?.label] ?? [];
  const keyText = treatment?.[keySection]?.[keyIndex];

  const headline = () => {
    if (data.status === "not_leaf") return { title: t("diagnosis.notLeafTitle"), text: t("diagnosis.notLeafText") };
    if (data.status === "wrong_crop") {
      const name = t(`crops.${crop}`);
      return { title: t("diagnosis.wrongCropTitle", { crop: name }), text: t("diagnosis.wrongCropText", { crop: name }) };
    }
    if (data.status === "unclear_image") return { title: t("diagnosis.unclearTitle"), text: t("diagnosis.unclearText") };
    if (likely) {
      const title = t("diagnosis.likelyTitle", { disease: t(`diseases.${prediction.label}`) });
      const other = compareItems[1];
      return {
        title,
        text: other
          ? t("diagnosis.likelyText", { other: t(`diseases.${other.label}`) })
          : t("diagnosis.likelyTextSingle"),
      };
    }
    if (data.status === "not_confident")
      return { title: t("diagnosis.notConfidentTitle"), text: t("diagnosis.notConfidentText") };
    if (isHealthy) return { title: t("diagnosis.healthyTitle"), text: t("diagnosis.healthyText") };
    return { title: t(`diseases.${prediction.label}`), text: t("diagnosis.diseaseFound") };
  };

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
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
              {data.status === "ok" || likely ? (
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
                    {t(likely ? "diagnosis.likelyConfidence" : "diagnosis.confidence", { value: prediction.confidence })}
                  </Text>
                </View>
              ) : null}
            </View>

            {likely ? (
              <>
                <Text style={styles.sectionTitle}>{t("diagnosis.compareTitle")}</Text>
                <CompareCard items={compareItems} onOpen={setZoom} />
              </>
            ) : null}

            {keyText ? <KeyStep text={keyText} /> : null}
            {data.status === "ok" && isHealthy ? <HealthyTips /> : null}

            {treatment ? (
              <>
                <Text style={styles.sectionTitle}>{t("diagnosis.treatmentTitle")}</Text>
                <TreatmentTabs treatment={treatment} initial={keySection} />
              </>
            ) : null}

            <View style={styles.more}>
              {treatment?.symptoms ? (
                <Collapsible icon="eye" title={t("diagnosis.checkLeaf")}>
                  <Text style={styles.stepText}>{treatment.symptoms}</Text>
                </Collapsible>
              ) : null}

              {data.top3?.length && !likely ? (
                <Collapsible icon="bar-chart-2" title={t("diagnosis.others")} initiallyOpen={unsure}>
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
                </Collapsible>
              ) : null}
            </View>

            {treatment ? (
              <>
                <Text style={styles.disclaimer}>{t("diagnosis.disclaimer")}</Text>
                {treatment.source?.name ? (
                  <Text style={styles.source}>{t("diagnosis.sourceLabel", { name: treatment.source.name })}</Text>
                ) : null}
              </>
            ) : null}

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

      <PhotoViewer
        photo={zoom ? DISEASE_PHOTOS[zoom].full : null}
        title={zoom ? t(`diseases.${zoom}`) : ""}
        text={zoom ? t(`diseaseInfo.${zoom}`) : ""}
        onClose={() => setZoom(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  compare: {
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  compareRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  comparePhoto: { width: 64, height: 64, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.surfaceMuted },
  comparePhotoEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  comparePhotoImage: { width: "100%", height: "100%" },
  compareZoom: {
    position: "absolute",
    right: 4,
    bottom: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(6,28,17,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  compareText: { flex: 1 },
  compareName: { ...type.title, color: colors.text },
  compareInfo: { ...type.caption, fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: 2 },
  compareValue: { ...type.title, color: colors.text },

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
  resultTitle: { ...type.h1, color: colors.textOnDark, marginTop: spacing.lg },
  resultText: { ...type.body, color: colors.textOnDarkMuted, marginTop: 6 },
  confidenceRow: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: spacing.lg },
  confidenceTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" },
  confidenceFill: { height: "100%", borderRadius: 4 },
  confidenceValue: { ...type.label, color: colors.textOnDark },

  cardHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  keyCard: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  keyIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  keyLabel: { ...type.overline, color: colors.primary, textTransform: "uppercase" },
  keyText: { ...type.body, fontFamily: type.title.fontFamily, color: colors.text, marginTop: spacing.md },

  healthyCard: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow.card },
  healthyTitle: { ...type.title, color: colors.text },
  tipIcon: { marginTop: 2 },
  tipText: { color: colors.text },

  sectionTitle: { ...type.h2, color: colors.text, marginTop: spacing.xxl, marginBottom: spacing.md },
  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...shadow.card,
  },

  tabs: {
    flexDirection: "row",
    gap: 4,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.xs,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  tabText: { ...type.label, fontSize: 13, color: colors.textMuted },
  tabTextSelected: { color: colors.textOnDark },
  stepRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  stepNumber: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  stepNumberText: { ...type.title, fontSize: 13, lineHeight: 16 },
  stepText: { ...type.caption, fontSize: 14, lineHeight: 21, color: colors.text, flex: 1 },

  more: { marginTop: spacing.lg },
  collapseHead: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  collapseIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  collapseTitle: { ...type.title, fontSize: 15, color: colors.text, flex: 1 },
  collapseBody: { marginTop: spacing.sm },

  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowName: { ...type.label, color: colors.text, width: 120 },
  rowTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.surfaceMuted, overflow: "hidden" },
  rowFill: { height: "100%", borderRadius: 4, backgroundColor: colors.primary },
  rowValue: { ...type.label, color: colors.textMuted, width: 48, textAlign: "right" },

  disclaimer: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: spacing.sm },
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
