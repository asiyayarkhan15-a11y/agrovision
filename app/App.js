import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  useFonts,
} from "@expo-google-fonts/outfit";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { loadSavedBaseUrl } from "./src/api/client";
import { LanguageProvider } from "./src/i18n";
import Navigation from "./src/navigation";
import { SessionProvider } from "./src/session";
import { colors } from "./src/theme";

export default function App() {
  const [fontsLoaded] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold, Outfit_700Bold });
  const [serverReady, setServerReady] = useState(false);

  useEffect(() => {
    loadSavedBaseUrl().finally(() => setServerReady(true));
  }, []);

  if (!fontsLoaded || !serverReady) return <View style={{ flex: 1, backgroundColor: colors.primaryDeep }} />;

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <SessionProvider>
          <Navigation />
        </SessionProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
