// Round back arrow for screen headers. Goes to the previous screen, or to `to` (e.g. "Home") on a tab's first screen.
import { Pressable, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { colors } from "../theme";

export default function BackButton({ to, dark = false, style }) {
  const navigation = useNavigation();
  const onPress = () => (to ? navigation.navigate(to) : navigation.goBack());

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, dark ? styles.dark : styles.light, pressed && styles.pressed, style]}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Feather name="chevron-left" size={22} color={dark ? colors.text : colors.textOnDark} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  light: { backgroundColor: colors.glass, borderColor: colors.glassBorder },
  dark: { backgroundColor: colors.surface, borderColor: colors.border },
  pressed: { opacity: 0.8 },
});
