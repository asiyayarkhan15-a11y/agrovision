import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Button from "../components/Button";
import { TAB_BAR_SPACE } from "../components/TabBar";
import { useLanguage } from "../i18n";
import { colors, fonts, radius, shadow, spacing, type } from "../theme";

// unit + the range the model was trained on (ml/models/crop_recommender_v1.json)
const FIELDS = [
  { key: "N", unit: "soil.unitKgHa", min: 0, max: 140, example: "90" },
  { key: "P", unit: "soil.unitKgHa", min: 5, max: 145, example: "42" },
  { key: "K", unit: "soil.unitKgHa", min: 5, max: 205, example: "43" },
  { key: "temperature", unit: "soil.unitC", min: 9, max: 42, example: "21" },
  { key: "humidity", unit: "soil.unitPercent", min: 14, max: 95, example: "82" },
  { key: "ph", unit: "", min: 3.5, max: 9.9, example: "6.5" },
  { key: "rainfall", unit: "soil.unitMm", min: 20, max: 299, example: "203" },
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
          placeholder="—"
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

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.header, { paddingTop: insets.top + spacing.lg }]}
        >
          <Text style={styles.title}>{t("soil.title")}</Text>
          <Text style={styles.subtitle}>{t("soil.subtitle")}</Text>
        </LinearGradient>

        <View style={styles.sheet}>
          <View style={styles.note}>
            <Feather name="info" size={16} color={colors.primary} />
            <Text style={styles.noteText}>{t("soil.note")}</Text>
          </View>

          <View style={styles.grid}>
            {FIELDS.map((field, index) => (
              <SoilField
                key={field.key}
                field={field}
                value={values[field.key]}
                error={errors[field.key]}
                onChange={update(field.key)}
                inputRef={(r) => (refs.current[field.key] = r)}
                returnKeyType={index === FIELDS.length - 1 ? "done" : "next"}
                onSubmitEditing={() =>
                  index === FIELDS.length - 1 ? submit() : refs.current[FIELDS[index + 1].key]?.focus()
                }
              />
            ))}
          </View>

          <Pressable onPress={fillExample} style={styles.example} accessibilityRole="button">
            <Feather name="zap" size={15} color={colors.primary} />
            <Text style={styles.exampleText}>{t("soil.example")}</Text>
          </Pressable>

          <Button label={t("soil.submit")} icon="search" onPress={submit} style={styles.submit} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.background },

  header: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 52,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
  },
  title: { ...type.h1, color: colors.textOnDark },
  subtitle: { ...type.body, color: colors.textOnDarkMuted, marginTop: 4, maxWidth: 300 },

  sheet: {
    marginTop: -28,
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },

  note: {
    flexDirection: "row",
    gap: 10,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  noteText: { ...type.caption, color: colors.primaryDeep, flex: 1 },

  grid: { flexDirection: "row", flexWrap: "wrap", marginTop: spacing.lg, marginHorizontal: -spacing.sm },
  field: { width: "50%", paddingHorizontal: spacing.sm, marginBottom: spacing.md },
  fieldLabel: { ...type.label, color: colors.text, marginBottom: 6 },
  inputBox: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  inputBoxFocused: { borderColor: colors.primary },
  inputBoxError: { borderColor: colors.danger },
  input: { flex: 1, height: "100%", fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  unit: { ...type.caption, fontSize: 12, color: colors.textMuted },
  hint: { ...type.caption, fontSize: 11, color: colors.textMuted, marginTop: 4 },
  hintError: { color: colors.danger },

  example: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    marginTop: spacing.xs,
  },
  exampleText: { ...type.label, color: colors.primary },

  submit: { marginTop: spacing.xl },
});
