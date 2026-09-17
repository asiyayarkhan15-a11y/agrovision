// Welcome -> Log in / Sign up -> Main tabs (Home, Crops, Scan, Tips, Profile)
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { View } from "react-native";
import TabBar from "./components/TabBar";
import AuthScreen from "./screens/AuthScreen";
import ComingSoonScreen from "./screens/ComingSoonScreen";
import HomeScreen from "./screens/HomeScreen";
import ProfileScreen from "./screens/ProfileScreen";
import WelcomeScreen from "./screens/WelcomeScreen";
import { useSession } from "./session";
import { colors } from "./theme";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background, primary: colors.primary },
};

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Crops" component={ComingSoonScreen} />
      <Tab.Screen name="Scan" component={ComingSoonScreen} />
      <Tab.Screen name="Tips" component={ComingSoonScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { user, initializing } = useSession();

  // wait until Firebase says whether someone is already logged in, so they skip Welcome
  if (initializing) return <View style={{ flex: 1, backgroundColor: colors.primaryDeep }} />;

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={user ? "Main" : "Welcome"}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Auth" component={AuthScreen} options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="Main" component={MainTabs} options={{ animation: "fade" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
