import { View, Text, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { PrimaryButton } from "@/src/ui";
import { useAuth } from "@/src/auth-context";

export default function OwnerProfile() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const doLogout = async () => { await logout(); router.replace("/auth/welcome"); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.xl }}>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Feather name="briefcase" size={36} color={colors.brand} />
          </View>
          <Text style={styles.name}>{user?.full_name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.rolePill}><Text style={styles.roleText}>SALON OWNER</Text></View>
        </View>

        <View style={styles.section}>
          <Row icon="tag" label="Categories" onPress={() => router.push("/owner/category" as any)} testID="profile-categories" />
          <Row icon="credit-card" label="Transactions" onPress={() => router.push("/owner/transactions" as any)} testID="profile-transactions" />
        </View>

        <PrimaryButton title="Log out" onPress={doLogout} variant="outline" testID="owner-profile-logout" />
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, onPress, testID }: { icon: any; label: string; onPress: () => void; testID: string }) {
  return (
    <View>
      <View style={styles.row}>
        <Feather name={icon} size={16} color={colors.brand} />
        <Text style={styles.rowLabel} onPress={onPress}>{label}</Text>
        <Feather name="chevron-right" size={16} color={colors.muted} />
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
  section: { backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, marginBottom: spacing.xl },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.lg },
  rowLabel: { flex: 1, fontSize: 15, color: colors.onSurface },
});
