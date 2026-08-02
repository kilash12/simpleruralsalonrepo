import { Tabs, Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/auth-context";
import { colors } from "@/src/theme";
import { View, ActivityIndicator } from "react-native";

export default function OwnerLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  if (!user) return <Redirect href="/auth/welcome" />;
  if (user.role !== "salon_owner") return <Redirect href="/customer/home" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 68, paddingTop: 8, paddingBottom: 12 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: "Dashboard", tabBarIcon: ({ color, size }) => <Feather name="grid" size={size} color={color} />, tabBarButtonTestID: "tab-owner-dashboard" }} />
      <Tabs.Screen name="bookings" options={{ title: "Bookings", tabBarIcon: ({ color, size }) => <Feather name="calendar" size={size} color={color} />, tabBarButtonTestID: "tab-owner-bookings" }} />
      <Tabs.Screen name="services" options={{ title: "Services", tabBarIcon: ({ color, size }) => <Feather name="scissors" size={size} color={color} />, tabBarButtonTestID: "tab-owner-services" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />, tabBarButtonTestID: "tab-owner-profile" }} />
      <Tabs.Screen name="service/new" options={{ href: null }} />
      <Tabs.Screen name="category" options={{ href: null }} />
      <Tabs.Screen name="transactions" options={{ href: null }} />
    </Tabs>
  );
}
