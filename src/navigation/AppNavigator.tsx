import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

import theme from "../theme";
import { useAuthStore } from "../stores/useAuthStore";
import SplashScreen from "../screens/SplashScreen";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import OnboardingScreen from "../screens/OnboardingScreen";
import HomeScreen from "../screens/HomeScreen";
import ListingsScreen from "../screens/ListingsScreen";
import ListingDetailScreen from "../screens/ListingDetailScreen";
import CreateListingScreen from "../screens/CreateListingScreen";
import MyListingsScreen from "../screens/MyListingsScreen";
import ChatInboxScreen from "../screens/ChatInboxScreen";
import ChatThreadScreen from "../screens/ChatThreadScreen";
import WeatherScreen from "../screens/WeatherScreen";
import SearchScreen from "../screens/SearchScreen";
import ProfileScreen from "../screens/ProfileScreen";
import MapScreen from "../screens/MapScreen";
import type {
  AuthStackParamList,
  MainTabParamList,
  RootStackParamList,
} from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStackNav = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_ICONS: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
  Home: "home-outline",
  Map: "map-outline",
  Listings: "list-outline",
  Chat: "chatbubble-outline",
  Profile: "person-outline",
};

const MainTabs = () => {
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.gray400,
        tabBarStyle: {
          paddingBottom: 8,
          height: 60,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: "600" as const },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t("nav.home") }} />
      <Tab.Screen name="Map" component={MapScreen} options={{ title: t("nav.map") }} />
      <Tab.Screen name="Listings" component={ListingsScreen} options={{ title: t("nav.browse") }} />
      <Tab.Screen name="Chat" component={ChatInboxScreen} options={{ title: t("nav.messages") }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t("nav.profile") }} />
    </Tab.Navigator>
  );
};

const AuthStack = () => (
  <AuthStackNav.Navigator screenOptions={{ headerShown: false }}>
    <AuthStackNav.Screen name="Login" component={LoginScreen} />
    <AuthStackNav.Screen name="Register" component={RegisterScreen} />
  </AuthStackNav.Navigator>
);

const AppNavigator = () => {
  const { t } = useTranslation();
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const isOnboarded = useAuthStore((s) => s.isOnboarded);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
    >
      {!hasHydrated ? (
        <Stack.Screen name="Splash" component={SplashScreen} />
      ) : !isOnboarded ? (
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      ) : !isAuthenticated ? (
        <Stack.Screen name="Auth" component={AuthStack} />
      ) : (
        <>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen
            name="ListingDetail"
            component={ListingDetailScreen}
            options={{ headerShown: true, title: t("nav.details") }}
          />
          <Stack.Screen
            name="CreateListing"
            component={CreateListingScreen}
            options={{ presentation: "modal", headerShown: true, title: t("nav.createListing") }}
          />
          <Stack.Screen
            name="MyListings"
            component={MyListingsScreen}
            options={{ headerShown: true, title: t("nav.myListings") }}
          />
          <Stack.Screen name="ChatThread" component={ChatThreadScreen} />
          <Stack.Screen
            name="Weather"
            component={WeatherScreen}
            options={{ headerShown: true, title: t("nav.weather") }}
          />
          <Stack.Screen
            name="Search"
            component={SearchScreen}
            options={{ headerShown: true, title: t("nav.search") }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

export default AppNavigator;
