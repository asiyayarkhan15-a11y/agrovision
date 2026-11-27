// Drag the round handle to the end of the track to continue.
import { useRef, useState } from "react";
import { Animated, PanResponder, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { colors, radius, type } from "../theme";

const HEIGHT = 64;
const PADDING = 6;
const KNOB = HEIGHT - PADDING * 2;
const COMPLETE_AT = 0.75;

export default function SwipeButton({ label, onComplete }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const maxRef = useRef(0);
  const onCompleteRef = useRef(onComplete);
  maxRef.current = Math.max(0, trackWidth - KNOB - PADDING * 2);
  onCompleteRef.current = onComplete;

  const reset = () => Animated.spring(x, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 3,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => x.setValue(Math.min(Math.max(g.dx, 0), maxRef.current)),
      onPanResponderRelease: (_, g) => {
        const max = maxRef.current;
        if (max > 0 && g.dx >= max * COMPLETE_AT) {
          Animated.timing(x, { toValue: max, duration: 140, useNativeDriver: true }).start(() => {
            onCompleteRef.current?.();
            setTimeout(() => x.setValue(0), 500);
          });
        } else {
          reset();
        }
      },
      onPanResponderTerminate: reset,
    })
  ).current;

  const max = Math.max(1, maxRef.current);
  const labelOpacity = x.interpolate({ inputRange: [0, max * 0.6], outputRange: [1, 0], extrapolate: "clamp" });
  // the fill is a fixed-width bar slid in from the left; the track clips it.
  // moving it with translateX keeps the whole animation on the native driver (width cannot be animated natively)
  const fillShift = Animated.subtract(x, max);

  return (
    <View
      style={styles.track}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={[{ name: "activate" }]}
      onAccessibilityAction={() => onComplete?.()}
    >
      <Animated.View
        style={[styles.fill, { width: max + KNOB, transform: [{ translateX: fillShift }] }]}
      />
      <Animated.View style={[styles.labelRow, { opacity: labelOpacity }]} pointerEvents="none">
        <Text style={styles.label}>{label}</Text>
        <Feather name="chevrons-right" size={22} color={colors.textOnDark} style={styles.chevrons} />
      </Animated.View>
      <Animated.View style={[styles.knob, { transform: [{ translateX: x }] }]} {...pan.panHandlers}>
        <Feather name="arrow-right" size={24} color={colors.primaryDeep} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    justifyContent: "center",
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    left: PADDING,
    top: PADDING,
    height: KNOB,
    borderRadius: radius.pill,
    backgroundColor: "rgba(166,217,95,0.22)",
  },
  labelRow: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: KNOB,
  },
  // same bold font as the AGROVision title on the welcome screen
  label: { ...type.title, fontFamily: type.display.fontFamily, fontSize: 18, lineHeight: 24, color: colors.textOnDark },
  chevrons: { position: "absolute", right: 22 },
  knob: {
    position: "absolute",
    left: PADDING,
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
});
