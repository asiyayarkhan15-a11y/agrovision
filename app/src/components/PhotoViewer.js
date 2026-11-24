// Full-screen photo with a caption: scrolls when taller than the screen, pinch to zoom on iOS.
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useLanguage } from "../i18n";
import { colors, radius, spacing, type } from "../theme";

export default function PhotoViewer({ photo, title, text, onClose }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useLanguage();

  // the photo keeps its own shape at full screen width, so none of it is cut off
  const source = photo ? Image.resolveAssetSource(photo) : null;
  const imageWidth = width - spacing.lg * 2;
  const imageHeight = source ? imageWidth * (source.height / source.width) : 0;

  return (
    <Modal visible={photo != null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.fill}>
        <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable onPress={onClose} style={styles.close} hitSlop={8} accessibilityRole="button" accessibilityLabel={t("home.close")}>
            <Feather name="x" size={22} color={colors.textOnDark} />
          </Pressable>
        </View>

        {photo ? (
          <ScrollView
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xxl }]}
            maximumZoomScale={3}
            minimumZoomScale={1}
            centerContent
            showsVerticalScrollIndicator={false}
          >
            <Image source={photo} style={[styles.image, { width: imageWidth, height: imageHeight }]} />
            <Text style={styles.title}>{title}</Text>
            {text ? <Text style={styles.text}>{text}</Text> : null}
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: "rgba(6,20,12,0.97)" },
  top: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: spacing.lg },
  image: { borderRadius: radius.md },
  title: { ...type.h2, fontSize: 22, lineHeight: 28, color: colors.textOnDark, marginTop: spacing.xl },
  text: { ...type.body, color: "rgba(255,255,255,0.9)", marginTop: spacing.sm },
});
