import { useState } from "react";
import { Alert, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Button from "../components/Button";
import BackButton from "../components/BackButton";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { colors, radius, shadow, spacing, type } from "../theme";

const CROPS = [
  { key: "wheat", image: require("../../assets/images/crop_wheat.jpg") },
  { key: "rice", image: require("../../assets/images/crop_rice.jpg") },
  { key: "cotton", image: require("../../assets/images/crop_cotton.jpg") },
];

// the backend resizes to 224px anyway, so a smaller upload keeps it fast on a slow connection
const PICKER_OPTIONS = { mediaTypes: ["images"], quality: 0.7, allowsEditing: true, aspect: [1, 1] };

export default function ScanScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [crop, setCrop] = useState(null);
  const [photo, setPhoto] = useState(null);

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return Alert.alert(t("scan.permissionCamera"));
    const result = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (!result.canceled) setPhoto(result.assets[0].uri);
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return Alert.alert(t("scan.permissionGallery"));
    const result = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (!result.canceled) setPhoto(result.assets[0].uri);
  };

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
          <BackButton to="Home" style={styles.back} />
          <Text style={styles.title}>{t("scan.title")}</Text>
          <Text style={styles.subtitle}>{t("scan.subtitle")}</Text>
        </LinearGradient>

        <View style={styles.body}>
          <Text style={styles.step}>{t("scan.step1")}</Text>
          <View style={styles.cropRow}>
            {CROPS.map((item) => {
              const selected = crop === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setCrop(item.key)}
                  style={({ pressed }) => [styles.crop, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <ImageBackground
                    source={item.image}
                    style={styles.cropImageWrap}
                    imageStyle={[styles.cropImage, selected && styles.cropImageSelected]}
                  >
                    <LinearGradient
                      colors={["rgba(6,28,17,0)", "rgba(6,28,17,0.75)"]}
                      style={[StyleSheet.absoluteFill, styles.cropImage]}
                    />
                    {selected ? (
                      <View style={styles.cropCheck}>
                        <Feather name="check" size={13} color={colors.primaryDeep} />
                      </View>
                    ) : null}
                    <Text style={styles.cropName}>{t(`crops.${item.key}`)}</Text>
                  </ImageBackground>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.step}>{t("scan.step2")}</Text>
          {photo ? (
            <View style={styles.previewCard}>
              <Image source={{ uri: photo }} style={styles.preview} />
              <Pressable
                onPress={() => setPhoto(null)}
                style={styles.previewClear}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t("scan.retake")}
              >
                <Feather name="x" size={18} color={colors.textOnDark} />
              </Pressable>
            </View>
          ) : (
            <View style={styles.pickRow}>
              <Pressable
                onPress={takePhoto}
                style={({ pressed }) => [styles.pick, styles.pickPrimary, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <View style={styles.pickIconLight}>
                  <Feather name="camera" size={22} color={colors.textOnDark} />
                </View>
                <Text style={styles.pickLabelLight}>{t("scan.camera")}</Text>
              </Pressable>
              <Pressable
                onPress={pickPhoto}
                style={({ pressed }) => [styles.pick, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <View style={styles.pickIcon}>
                  <Feather name="image" size={22} color={colors.primary} />
                </View>
                <Text style={styles.pickLabel}>{t("scan.gallery")}</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.tips}>
            <Text style={styles.tipsTitle}>{t("scan.tipsTitle")}</Text>
            {["tip1", "tip2", "tip3"].map((key) => (
              <View key={key} style={styles.tipRow}>
                <Feather name="check-circle" size={15} color={colors.primary} />
                <Text style={styles.tipText}>{t(`scan.${key}`)}</Text>
              </View>
            ))}
          </View>

          <Button
            label={t("scan.analyze")}
            icon="search"
            disabled={!photo || !crop}
            onPress={() => navigation.navigate("DiseaseResult", { photo, crop })}
            style={styles.analyze}
          />
          {!crop && photo ? <Text style={styles.hint}>{t("scan.chooseCropFirst")}</Text> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.9, transform: [{ scale: 0.985 }] },

  back: { marginBottom: spacing.lg },
  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 46,
  },
  title: { ...type.h1, color: colors.textOnDark },
  subtitle: { ...type.body, color: colors.textOnDarkMuted, marginTop: 4, maxWidth: 300 },

  body: { paddingHorizontal: spacing.lg, marginTop: spacing.xl },
  step: { ...type.h2, fontSize: 17, color: colors.text, marginBottom: spacing.md },

  cropRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.xxl },
  crop: { flex: 1 },
  cropImageWrap: { height: 104, justifyContent: "flex-end", padding: spacing.sm },
  cropImage: { borderRadius: radius.md, borderWidth: 2, borderColor: "transparent" },
  cropImageSelected: { borderColor: colors.accent },
  cropCheck: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  cropName: { ...type.label, color: colors.textOnDark },

  pickRow: { flexDirection: "row", gap: spacing.md },
  pick: {
    flex: 1,
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  pickPrimary: { backgroundColor: colors.primary },
  pickIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  pickIconLight: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  pickLabel: { ...type.title, color: colors.text },
  pickLabelLight: { ...type.title, color: colors.textOnDark },

  previewCard: { borderRadius: radius.lg, overflow: "hidden", backgroundColor: colors.surfaceMuted, ...shadow.card },
  preview: { width: "100%", aspectRatio: 1 },
  previewClear: {
    position: "absolute",
    top: spacing.md,
    right: spacing.md,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(6,28,17,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },

  tips: { marginTop: spacing.xl, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.primarySoft },
  tipsTitle: { ...type.title, color: colors.primaryDeep, marginBottom: spacing.sm },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  tipText: { ...type.caption, color: colors.primaryDeep, flex: 1 },

  analyze: { marginTop: spacing.xl },
  hint: { ...type.caption, color: colors.textMuted, textAlign: "center", marginTop: spacing.sm },
});
