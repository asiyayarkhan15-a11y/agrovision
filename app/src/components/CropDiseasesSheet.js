// Panel that slides up from the bottom of Home: the diseases AGROVision detects for one crop.
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Button from "./Button";
import { useLanguage } from "../i18n";
import { colors, radius, spacing, type } from "../theme";

export default function CropDiseasesSheet({ crop, onClose, onScan }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const name = crop ? t(`crops.${crop.key}`) : "";

  return (
    <Modal visible={crop != null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={t("home.close")} />
      {crop ? (
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={styles.handle} />

          <View style={styles.head}>
            <Image source={crop.image} style={styles.thumb} />
            <View style={styles.headText}>
              <Text style={styles.title}>{name}</Text>
              <Text style={styles.subtitle}>{t("home.diseasesWeDetect", { count: crop.labels.length })}</Text>
            </View>
            <Pressable onPress={onClose} style={styles.close} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("home.close")}>
              <Feather name="x" size={20} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {crop.labels.map((label, index) => (
              <View key={label} style={[styles.row, index > 0 && styles.rowDivider]}>
                <View style={styles.number}>
                  <Text style={styles.numberText}>{index + 1}</Text>
                </View>
                <View style={styles.rowText}>
                  <Text style={styles.disease}>{t(`diseases.${label}`)}</Text>
                  <Text style={styles.description}>{t(`diseaseInfo.${label}`)}</Text>
                </View>
              </View>
            ))}

            <View style={styles.healthy}>
              <Feather name="check-circle" size={16} color={colors.primary} />
              <Text style={styles.healthyText}>{t("home.alsoHealthy")}</Text>
            </View>
          </ScrollView>

          <Button label={t("home.scanCrop", { crop: name })} icon="camera" onPress={() => onScan(crop.key)} />
        </View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(6,28,17,0.45)" },
  sheet: {
    maxHeight: "82%",
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.lg },

  head: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.lg },
  thumb: { width: 56, height: 56, borderRadius: radius.md },
  headText: { flex: 1 },
  title: { ...type.h1, color: colors.text },
  subtitle: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },

  list: { marginBottom: spacing.lg },
  row: { flexDirection: "row", gap: spacing.md, paddingVertical: spacing.md },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  number: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  numberText: { ...type.label, color: colors.primary },
  rowText: { flex: 1 },
  disease: { ...type.title, fontSize: 16, color: colors.text },
  description: { ...type.caption, fontSize: 14, lineHeight: 20, color: colors.textMuted, marginTop: 2 },

  healthy: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  healthyText: { ...type.caption, color: colors.primaryDeep, flex: 1 },
});
