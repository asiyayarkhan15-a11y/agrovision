import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Button from "../components/Button";
import BackButton from "../components/BackButton";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { colors, fonts, radius, shadow, spacing, type } from "../theme";

// unit + the range the model was trained on (ml/models/crop_recommender_v1.json); order = keyboard "next" order
const FIELDS = [
  { key: "N", unit: "soil.unitKgHa", min: 0, max: 140, example: "90" },
  { key: "P", unit: "soil.unitKgHa", min: 5, max: 145, example: "42" },
  { key: "K", unit: "soil.unitKgHa", min: 5, max: 205, example: "43" },
  { key: "ph", unit: "", min: 3.5, max: 9.9, example: "6.5" },
  { key: "temperature", unit: "soil.unitC", min: 9, max: 42, example: "21" },
  { key: "humidity", unit: "soil.unitPercent", min: 14, max: 95, example: "82" },
  { key: "rainfall", unit: "soil.unitMm", min: 20, max: 299, example: "203" },
];

const GROUPS = [
  { key: "groupSoil", icon: "layers", fields: ["N", "P", "K", "ph"] },
  { key: "groupClimate", icon: "cloud", fields: ["temperature", "humidity", "rainfall"] },
];

const empty = Object.fromEntries(FIELDS.map((f) => [f.key, ""]));

function SoilField({ field, value, error, onChange, inputRef, onSubmitEditing, returnKeyType }) {
  const { t } = useLanguage();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{t(`soil.${field.key}`)}</Text>
      <View style={[styles.inputBox, focused && styles.inputBoxFocused, error && styles.inputBoxError]}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          keyboardType="decimal-pad"
          placeholder={field.example}
          placeholderTextColor="#B6C1B9"
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
        />
        {field.unit ? <Text style={styles.unit}>{t(field.unit)}</Text> : null}
      </View>
      <Text style={[styles.hint, error && styles.hintError]}>
        {error ?? t("soil.range", { min: field.min, max: field.max })}
      </Text>
    </View>
  );
}

export default function SoilInputScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const refs = useRef({});

  const update = (key) => (text) => {
    setValues((v) => ({ ...v, [key]: text.replace(",", ".") }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const fillExample = () => {
    setValues(Object.fromEntries(FIELDS.map((f) => [f.key, f.example])));
    setErrors({});
  };

  const submit = () => {
    const next = {};
    const soil = {};
    for (const f of FIELDS) {
      const raw = values[f.key].trim();
      if (!raw) next[f.key] = t("soil.errorRequired");
      else if (Number.isNaN(Number(raw))) next[f.key] = t("soil.errorNumber");
      else soil[f.key] = Number(raw);
    }
    setErrors(next);
    if (Object.keys(next).length) {
      refs.current[Object.keys(next)[0]]?.focus();
      return;
    }
    navigation.navigate("CropResult", { soil });
  };

  const renderField = (key) => {
    const index = FIELDS.findIndex((f) => f.key === key);
    const last = index === FIELDS.length - 1;
    return (
      <SoilField
        key={key}
        field={FIELDS[index]}
        value={values[key]}
        error={errors[key]}
        onChange={update(key)}
        inputRef={(r) => (refs.current[key] = r)}
        returnKeyType={last ? "done" : "next"}
        onSubmitEditing={() => (last ? submit() : refs.current[FIELDS[index + 1].key]?.focus())}
      />
    );
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + spacing.lg }]}
        >
          <BackButton to="Home" style={styles.back} />
          <Text style={styles.title}>{t("soil.title")}</Text>
          <Text style={styles.subtitle}>{t("soil.subtitle")}</Text>
        </LinearGradient>

        <View style={styles.body}>
          {GROUPS.map((group) => (
            <View key={group.key} style={styles.card}>
              <View style={styles.cardHead}>
                <View style={styles.cardIcon}>
                  <Feather name={group.icon} size={17} color={colors.primary} />
                </View>
                <View style={styles.cardTitles}>
                  <Text style={styles.cardTitle}>{t(`soil.${group.key}`)}</Text>
                  <Text style={styles.cardSub}>{t(`soil.${group.key}Sub`)}</Text>
                </View>
              </View>
              <View style={styles.grid}>{group.fields.map(renderField)}</View>
            </View>
          ))}

          <View style={styles.note}>
            <Feather name="info" size={15} color={colors.textMuted} style={styles.noteIcon} />
            <Text style={styles.noteText}>{t("soil.note")}</Text>
          </View>

          <Button label={t("soil.submit")} icon="search" onPress={submit} style={styles.submit} />
          <Pressable onPress={fillExample} style={styles.example} hitSlop={8} accessibilityRole="button">
            <Text style={styles.exampleText}>{t("soil.example")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },

  header: { paddingHorizontal: spacing.xl, paddingBottom: 52 },
  back: { marginBottom: spacing.lg },
  title: { ...type.h1, color: colors.textOnDark },
  subtitle: { ...type.body, fontSize: 14, color: colors.textOnDarkMuted, marginTop: 4, maxWidth: 320 },

  body: { paddingHorizontal: spacing.lg, marginTop: -28 },

  card: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    ...shadow.card,
  },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.lg },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitles: { flex: 1 },
  cardTitle: { ...type.title, color: colors.text },
  cardSub: { ...type.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },

  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -6 },
  field: { width: "50%", paddingHorizontal: 6, marginBottom: spacing.md },
  fieldLabel: { ...type.label, color: colors.textMuted, marginBottom: 6 },
  inputBox: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  inputBoxFocused: { borderColor: colors.primary, backgroundColor: colors.surface },
  inputBoxError: { borderColor: colors.danger },
  input: { flex: 1, height: "100%", fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  unit: { ...type.caption, fontSize: 12, color: colors.textMuted },
  hint: { ...type.caption, fontSize: 11, color: colors.textMuted, marginTop: 4 },
  hintError: { color: colors.danger },

  note: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.xs, marginTop: spacing.xs },
  noteIcon: { marginTop: 1 },
  noteText: { ...type.caption, fontSize: 12, color: colors.textMuted, flex: 1 },

  submit: { marginTop: spacing.xl },
  example: { alignSelf: "center", marginTop: spacing.lg },
  exampleText: { ...type.label, color: colors.primary },
});
