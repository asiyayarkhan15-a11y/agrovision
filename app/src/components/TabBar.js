// Bottom bar docked to the screen edge, with Scan as the highlighted middle action.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLanguage } from "../i18n";
import { colors, radius, type } from "../theme";

// extra bottom padding a scrolling screen adds so its last item does not sit flush against the bar
export const TAB_BAR_SPACE = 32;

const ICONS = {
  Home: { set: Feather, name: "home" },
  Crops: { set: MaterialCommunityIcons, name: "sprout-outline" },
  Tips: { set: Feather, name: "book-open" },
  Profile: { set: Feather, name: "user" },
};

export default function TabBar({ state, navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const label = t(`tabs.${route.name.toLowerCase()}`);

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        };

        if (route.name === "Scan") {
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
            >
              <View style={[styles.scan, focused && styles.scanFocused]}>
                <Feather name="camera" size={20} color={colors.textOnDark} />
              </View>
            </Pressable>
          );
        }

        const { set: Icon, name } = ICONS[route.name];
        const color = focused ? colors.primary : colors.textMuted;
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: focused }}
          >
            <Icon name={name} size={21} color={color} />
            <Text style={[styles.label, { color }, focused && styles.labelFocused]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    paddingTop: 8,
    paddingHorizontal: 8,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 48 },
  label: { ...type.caption, fontSize: 11, lineHeight: 14, marginTop: 4 },
  labelFocused: { fontFamily: type.label.fontFamily },
  scan: {
    width: 48,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  scanFocused: { backgroundColor: colors.primaryDeep },
});
