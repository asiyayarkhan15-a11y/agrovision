import { forwardRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, fonts, radius, type } from "../theme";

const TextField = forwardRef(function TextField({ label, icon, error, secure, style, ...inputProps }, ref) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = error ? colors.danger : focused ? colors.primary : colors.border;

  return (
    <View style={style}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, { borderColor }, focused && styles.boxFocused]}>
        {icon ? <Feather name={icon} size={18} color={focused ? colors.primary : colors.textMuted} /> : null}
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor="#A3AFA7"
          secureTextEntry={secure && hidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Feather name={hidden ? "eye-off" : "eye"} size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

export default TextField;

const styles = StyleSheet.create({
  label: { ...type.label, color: colors.text, marginBottom: 8 },
  box: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    borderWidth: 1.2,
    backgroundColor: colors.surface,
  },
  boxFocused: { backgroundColor: "#FBFDFB" },
  input: { flex: 1, height: "100%", fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  error: { ...type.caption, color: colors.danger, marginTop: 6 },
});
