import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, radius, type } from "../theme";

const variants = {
  primary: { background: colors.primary, text: colors.textOnDark, border: colors.primary },
  accent: { background: colors.accent, text: colors.primaryDeep, border: colors.accent },
  outline: { background: colors.surface, text: colors.text, border: colors.border },
};

export default function Button({ label, onPress, variant = "primary", icon, loading, disabled, style, size = "lg" }) {
  const v = variants[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === "sm" && styles.small,
        { backgroundColor: v.background, borderColor: v.border },
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.text} />
      ) : (
        <View style={styles.row}>
          {icon ? <Feather name={icon} size={size === "sm" ? 16 : 18} color={v.text} /> : null}
          <Text style={[size === "sm" ? styles.labelSmall : styles.label, { color: v.text }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  small: { height: 42, paddingHorizontal: 18 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { ...type.title },
  labelSmall: { ...type.label },
  pressed: { opacity: 0.85, transform: [{ scale: 0.985 }] },
  disabled: { opacity: 0.5 },
});
