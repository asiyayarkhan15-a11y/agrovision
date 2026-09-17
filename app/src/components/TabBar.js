// Floating bottom bar with a raised Scan button in the middle.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLanguage } from "../i18n";
import { colors, radius, shadow, type } from "../theme";

// how much bottom padding a scrolling screen needs so its content is not hidden behind the bar
export const TAB_BAR_SPACE = 110;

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
    <View style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View style={styles.bar}>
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
                style={styles.scanSlot}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: focused }}
              >
                <View style={[styles.scan, focused && styles.scanFocused]}>
                  <Feather name="camera" size={24} color={focused ? colors.primaryDeep : colors.textOnDark} />
                </View>
              </Pressable>
            );
          }

          const { set: Icon, name } = ICONS[route.name];
          const color = focused ? colors.primary : "#9AA79F";
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={styles.item}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
            >
              <Icon name={name} size={22} color={color} />
              <Text style={[styles.label, { color }]}>{label}</Text>
              <View style={[styles.dot, focused && styles.dotActive]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16 },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    height: 70,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    ...shadow.floating,
  },
  item: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 6 },
  label: { ...type.caption, fontSize: 11, lineHeight: 14, marginTop: 3 },
  dot: { width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: "transparent" },
  dotActive: { backgroundColor: colors.primary },
  scanSlot: { flex: 1, alignItems: "center" },
  scan: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginTop: -34,
    backgroundColor: colors.primary,
    borderWidth: 5,
    borderColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    ...shadow.floating,
  },
  scanFocused: { backgroundColor: colors.accent },
});
