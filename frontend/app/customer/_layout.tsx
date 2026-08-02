import { Tabs, Redirect } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/auth-context";
import { colors } from "@/src/theme";
import { View, ActivityIndicator } from "react-native";

export default function CustomerLayout() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}>
        <ActivityIndicator color={colors.brand} />
      </View>
    );
  }
  if (!user) return <Redirect href="/auth/welcome" />;
  if (user.role !== "customer") return <Redirect href="/owner/dashboard" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 68,
          paddingTop: 8,
          paddingBottom: 12,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Discover",
          tabBarIcon: ({ color, size }) => <Feather name="search" size={size} color={color} />,
          tabBarButtonTestID: "tab-customer-home",
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: "Bookings",
          tabBarIcon: ({ color, size }) => <Feather name="calendar" size={size} color={color} />,
          tabBarButtonTestID: "tab-customer-bookings",
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Alerts",
          tabBarIcon: ({ color, size }) => <Feather name="bell" size={size} color={color} />,
          tabBarButtonTestID: "tab-customer-notifications",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <Feather name="user" size={size} color={color} />,
          tabBarButtonTestID: "tab-customer-profile",
        }}
      />
      <Tabs.Screen name="salon/[id]" options={{ href: null }} />
      <Tabs.Screen name="book/[serviceId]" options={{ href: null }} />
    </Tabs>
  );
}
