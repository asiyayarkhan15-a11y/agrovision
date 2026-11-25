// Welcome -> Log in / Sign up -> Main tabs (Home, Crops, Scan, Tips, Profile)
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View } from "react-native";
import TabBar from "./components/TabBar";
import AuthScreen from "./screens/AuthScreen";
import CropResultScreen from "./screens/CropResultScreen";
import DiseaseResultScreen from "./screens/DiseaseResultScreen";
import HistoryScreen from "./screens/HistoryScreen";
import HomeScreen from "./screens/HomeScreen";
import ScanScreen from "./screens/ScanScreen";
import SoilInputScreen from "./screens/SoilInputScreen";
import ProfileScreen from "./screens/ProfileScreen";
import TipsScreen from "./screens/TipsScreen";
import WelcomeScreen from "./screens/WelcomeScreen";
import { useSession } from "./session";
import { colors } from "./theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.primary },
};

// the Crops tab holds its own stack: enter soil values, then see the recommendation
function CropsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SoilInput" component={SoilInputScreen} />
      <Stack.Screen name="CropResult" component={CropResultScreen} />
    </Stack.Navigator>
  );
}

// the Scan tab holds its own stack: pick crop and photo, then see the diagnosis
function ScanStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ScanLeaf" component={ScanScreen} />
      <Stack.Screen name="DiseaseResult" component={DiseaseResultScreen} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Crops" component={CropsStack} />
      <Tab.Screen name="Scan" component={ScanStack} />
      <Tab.Screen name="Tips" component={TipsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { user, initializing } = useSession();

  // wait until Supabase says whether someone is already logged in, so they skip Welcome
  if (initializing) return <View style={{ flex: 1, backgroundColor: colors.primaryDeep }} />;

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={user ? "Main" : "Welcome"}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="Main" component={MainTabs} options={{ animation: "fade" }} />
                <Stack.Screen name="History" component={HistoryScreen} options={{ animation: "slide_from_right" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
