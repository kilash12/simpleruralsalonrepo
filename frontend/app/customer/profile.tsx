import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { PrimaryButton } from "@/src/ui";
import { useAuth } from "@/src/auth-context";

export default function Profile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const doLogout = async () => {
    await logout();
    router.replace("/auth/welcome");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl }}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Feather name="user" size={36} color={colors.brand} />
          </View>
          <Text style={styles.name}>{user?.full_name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{user?.role?.replace("_", " ").toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Row icon="mail" label="Email" value={user?.email || ""} />
          <Row icon="phone" label="Phone" value={user?.phone || "Not provided"} />
          <Row icon="user" label="Role" value={user?.role?.replace("_", " ") || ""} />
        </View>

        <PrimaryButton title="Log out" onPress={doLogout} variant="outline" testID="profile-logout-button" />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Feather name={icon} size={16} color={colors.muted} />
      <View style={{ flex: 1 }}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  avatarWrap: { alignItems: "center", marginTop: spacing.lg, marginBottom: spacing.xxl },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.brandTertiary, alignItems: "center", justifyContent: "center" },
  name: { fontFamily: "Georgia", fontSize: 24, fontWeight: "600", color: colors.onSurface, marginTop: spacing.md },
  email: { fontSize: 13, color: colors.muted, marginTop: 2 },
  rolePill: { marginTop: spacing.md, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.brand },
  roleText: { color: colors.onBrand, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  section: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.xl },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md },
  rowLabel: { fontSize: 11, color: colors.muted, textTransform: "uppercase", letterSpacing: 1 },
  rowValue: { fontSize: 15, color: colors.onSurface, marginTop: 2 },
});
