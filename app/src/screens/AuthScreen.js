import { useEffect, useRef, useState } from "react";
import {
  Animated,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import Button from "../components/Button";
import TextField from "../components/TextField";
import { useLanguage } from "../i18n";
import { authErrorKey, useSession } from "../session";
import { colors, radius, shadow, spacing, type } from "../theme";

// name@domain.tld: the name starts and ends with a letter or digit, each domain part is letters, digits or
// inner hyphens, and the ending (com, pk, ...) is at least 2 letters
const EMAIL =
  /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

const isValidEmail = (email) => email.length <= 254 && !email.includes("..") && EMAIL.test(email);

// signup only: at least 8 characters with a letter and a digit (login accepts older 6-character passwords)
const isStrongPassword = (password) => password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);

function ModeSwitch({ mode, onChange, labels }) {
  const [width, setWidth] = useState(0);
  const position = useRef(new Animated.Value(mode === "login" ? 0 : 1)).current;

  useEffect(() => {
    Animated.spring(position, { toValue: mode === "login" ? 0 : 1, useNativeDriver: true, bounciness: 4 }).start();
  }, [mode, position]);

  const half = (width - 8) / 2;
  return (
    <View style={styles.switch} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Animated.View
          style={[
            styles.switchThumb,
            { width: half, transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, half] }) }] },
          ]}
        />
      ) : null}
      {["login", "signup"].map((m) => (
        <Pressable
          key={m}
          style={styles.switchOption}
          onPress={() => onChange(m)}
          accessibilityRole="tab"
          accessibilityState={{ selected: mode === m }}
        >
          <Text style={[styles.switchLabel, mode === m && styles.switchLabelActive]}>{labels[m]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function AuthScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const session = useSession();

  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState(null); // { kind: "error" | "success", text }

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const isSignup = mode === "signup";
  const update = (field) => (value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    setNotice(null);
  };

  const switchMode = (m) => {
    setMode(m);
    setErrors({});
    setNotice(null);
  };

  const goToApp = () => navigation.reset({ index: 0, routes: [{ name: "Main" }] });

  const validate = () => {
    const next = {};
    if (isSignup && form.name.trim().length < 2) next.name = t("auth.errorName");
    if (!isValidEmail(form.email.trim())) next.email = t("auth.errorEmail");
    if (isSignup && !isStrongPassword(form.password)) next.password = t("auth.errorPassword");
    if (!isSignup && !form.password) next.password = t("auth.errorPasswordRequired");
    if (isSignup && form.confirm !== form.password) next.confirm = t("auth.errorConfirm");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setLoading(true);
    setNotice(null);
    try {
      if (isSignup) {
        const loggedIn = await session.signUp(form.name.trim(), form.email.trim(), form.password);
        if (!loggedIn) {
          // the project has email confirmation switched on
          setNotice({ kind: "success", text: t("auth.confirmEmailSent", { email: form.email.trim() }) });
          setMode("login");
          setLoading(false);
          return;
        }
      } else {
        await session.logIn(form.email.trim(), form.password);
      }
      goToApp();
    } catch (e) {
      setNotice({ kind: "error", text: t(authErrorKey(e)) });
      setLoading(false);
    }
  };

  const forgotPassword = async () => {
    const email = form.email.trim();
    if (!isValidEmail(email)) {
      setErrors({ email: t("auth.errorEmail") });
      emailRef.current?.focus();
      return;
    }
    setNotice(null);
    try {
      await session.resetPassword(email);
      setNotice({ kind: "success", text: t("auth.resetSent", { email }) });
    } catch (e) {
      // don't reveal whether an account exists for this email
      if (e?.code === "auth/user-not-found") setNotice({ kind: "success", text: t("auth.resetSent", { email }) });
      else setNotice({ kind: "error", text: t(authErrorKey(e)) });
    }
  };

  const continueAsGuest = () => {
    session.continueAsGuest();
    goToApp();
  };

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.fill}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <ImageBackground source={require("../../assets/images/field.jpg")} style={styles.hero} resizeMode="cover">
          <LinearGradient
            colors={["rgba(6,28,17,0.55)", "rgba(6,28,17,0.25)", "rgba(6,28,17,0.85)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.heroInner, { paddingTop: insets.top + spacing.sm }]}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.back}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Feather name="chevron-left" size={22} color={colors.textOnDark} />
            </Pressable>
            <View>
              <Text style={styles.heroTitle}>{t(isSignup ? "auth.signupTitle" : "auth.loginTitle")}</Text>
              <Text style={styles.heroSubtitle} numberOfLines={1} adjustsFontSizeToFit>
                {t(isSignup ? "auth.signupSubtitle" : "auth.loginSubtitle")}
              </Text>
            </View>
          </View>
        </ImageBackground>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          <ModeSwitch mode={mode} onChange={switchMode} labels={{ login: t("auth.tabLogin"), signup: t("auth.tabSignup") }} />

          <View style={styles.fields}>
            {isSignup ? (
              <TextField
                label={t("auth.name")}
                icon="user"
                placeholder={t("auth.namePlaceholder")}
                value={form.name}
                onChangeText={update("name")}
                error={errors.name}
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            ) : null}
            <TextField
              ref={emailRef}
              label={t("auth.email")}
              icon="mail"
              placeholder={t("auth.emailPlaceholder")}
              value={form.email}
              onChangeText={update("email")}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
              ref={passwordRef}
              label={t("auth.password")}
              icon="lock"
              placeholder={t(isSignup ? "auth.passwordPlaceholder" : "auth.passwordLoginPlaceholder")}
              value={form.password}
              onChangeText={update("password")}
              error={errors.password}
              secure
              autoCapitalize="none"
              autoComplete={isSignup ? "new-password" : "current-password"}
              returnKeyType={isSignup ? "next" : "done"}
              onSubmitEditing={() => (isSignup ? confirmRef.current?.focus() : submit())}
            />
            {isSignup ? (
              <TextField
                ref={confirmRef}
                label={t("auth.confirmPassword")}
                icon="shield"
                placeholder={t("auth.confirmPlaceholder")}
                value={form.confirm}
                onChangeText={update("confirm")}
                error={errors.confirm}
                secure
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={submit}
              />
            ) : (
              <Pressable style={styles.forgot} hitSlop={8} accessibilityRole="button" onPress={forgotPassword}>
                <Text style={styles.forgotText}>{t("auth.forgot")}</Text>
              </Pressable>
            )}
          </View>

          {notice ? (
            <View
              style={[styles.notice, notice.kind === "error" ? styles.noticeError : styles.noticeSuccess]}
              accessibilityLiveRegion="polite"
            >
              <Feather
                name={notice.kind === "error" ? "alert-circle" : "check-circle"}
                size={18}
                color={notice.kind === "error" ? colors.danger : colors.primary}
              />
              <Text style={[styles.noticeText, { color: notice.kind === "error" ? colors.danger : colors.primary }]}>
                {notice.text}
              </Text>
            </View>
          ) : null}

          <Button
            label={t(isSignup ? "auth.submitSignup" : "auth.submitLogin")}
            onPress={submit}
            loading={loading}
            style={styles.submit}
          />

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t("auth.or")}</Text>
            <View style={styles.dividerLine} />
          </View>

          <Button label={t("auth.guest")} variant="outline" icon="user-check" onPress={continueAsGuest} />

          <Text style={styles.terms}>{t("auth.terms")}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.surface },

  hero: { height: 290, backgroundColor: colors.primaryDeep },
  heroInner: { flex: 1, paddingHorizontal: spacing.xl, paddingBottom: 52, justifyContent: "space-between" },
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
  heroTitle: { ...type.display, fontSize: 36, lineHeight: 42, color: colors.textOnDark },
  heroSubtitle: { ...type.body, fontSize: 16, lineHeight: 22, color: "rgba(255,255,255,0.92)", marginTop: 6 },

  sheet: {
    flex: 1,
    marginTop: -30,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
  },

  switch: {
    flexDirection: "row",
    height: 48,
    padding: 4,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
  },
  switchThumb: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  switchOption: { flex: 1, alignItems: "center", justifyContent: "center" },
  switchLabel: { ...type.label, fontSize: 14, color: colors.textMuted },
  switchLabelActive: { color: colors.primary },

  fields: { gap: 18, marginTop: spacing.xl },
  forgot: { alignSelf: "flex-end", marginTop: -6 },
  forgotText: { ...type.label, color: colors.primary },

  notice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noticeError: { backgroundColor: "#FDF4F3", borderColor: "#F1D5D2" },
  noticeSuccess: { backgroundColor: colors.primarySoft, borderColor: "#CFE3D3" },
  noticeText: { ...type.caption, fontSize: 14, lineHeight: 20, flex: 1 },

  submit: { marginTop: spacing.xl },

  dividerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: spacing.lg },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { ...type.caption, color: colors.textMuted },

  terms: { ...type.caption, color: colors.textMuted, textAlign: "center", marginTop: spacing.lg },
});
