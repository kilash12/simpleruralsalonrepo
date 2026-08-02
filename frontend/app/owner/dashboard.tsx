import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState } from "@/src/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";

export default function OwnerDashboard() {
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await api.ownerDashboard();
      setData(d);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxl }}
      >
        <Text style={[type.label]}>WELCOME BACK</Text>
        <Text style={styles.title}>{user?.full_name}</Text>

        {loading || !data ? (
          <ActivityIndicator color={colors.brand} style={{ marginTop: spacing.xxl }} />
        ) : (
          <>
            {/* Hero KPI */}
            <View style={styles.heroKpi}>
              <View style={{ flex: 1 }}>
                <Text style={styles.kpiLabel}>TODAY'S REVENUE</Text>
                <Text style={styles.kpiValue}>${data.revenue.toFixed(0)}</Text>
              </View>
              <View style={styles.kpiDivider} />
              <View style={{ flex: 1 }}>
                <Text style={styles.kpiLabel}>APPOINTMENTS</Text>
                <Text style={styles.kpiValue}>{data.todays_bookings}</Text>
              </View>
            </View>

            {/* Secondary KPIs */}
            <View style={styles.miniRow}>
              <Mini label="Total bookings" value={String(data.total_bookings)} icon="calendar" />
              <Mini label="Paid bookings" value={String(data.paid_count)} icon="check-circle" />
            </View>

            {/* Quick actions */}
            <Text style={[type.label, { marginTop: spacing.xl, marginBottom: spacing.md }]}>QUICK ACTIONS</Text>
            <View style={styles.actionRow}>
              <Action label="Add service" icon="plus-circle" onPress={() => router.push("/owner/service/new" as any)} testID="dashboard-action-add-service" />
              <Action label="Categories" icon="tag" onPress={() => router.push("/owner/category" as any)} testID="dashboard-action-categories" />
              <Action label="Transactions" icon="credit-card" onPress={() => router.push("/owner/transactions" as any)} testID="dashboard-action-transactions" />
            </View>

            {/* Upcoming */}
            <Text style={[type.label, { marginTop: spacing.xl, marginBottom: spacing.md }]}>UPCOMING APPOINTMENTS</Text>
            {data.upcoming.length === 0 ? (
              <EmptyState title="No upcoming appointments" icon="calendar" />
            ) : (
              data.upcoming.map((b: any) => (
                <View key={b.id} style={styles.upcoming} testID={`dashboard-upcoming-${b.id}`}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.upName}>{b.service_name}</Text>
                    <Text style={styles.upMeta}>{b.customer_name} · {new Date(b.scheduled_at).toLocaleString()}</Text>
                  </View>
                  <Text style={styles.upPrice}>${b.price}</Text>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Mini({ label, value, icon }: { label: string; value: string; icon: any }) {
  return (
    <View style={styles.mini}>
      <Feather name={icon} size={16} color={colors.brand} />
      <Text style={styles.miniValue}>{value}</Text>
      <Text style={styles.miniLabel}>{label}</Text>
    </View>
  );
}

function Action({ label, icon, onPress, testID }: { label: string; icon: any; onPress: () => void; testID: string }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.action} testID={testID} activeOpacity={0.85}>
      <Feather name={icon} size={20} color={colors.brand} />
      <Text style={styles.actionText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: "Georgia", fontSize: 32, fontWeight: "600", color: colors.onSurface, marginTop: 4 },
  heroKpi: { flexDirection: "row", backgroundColor: colors.surfaceSecondary, padding: spacing.xl, borderRadius: radius.lg, marginTop: spacing.xl, alignItems: "center" },
  kpiLabel: { fontSize: 10, color: colors.muted, fontWeight: "700", letterSpacing: 1 },
  kpiValue: { fontFamily: "Georgia", fontSize: 40, fontWeight: "600", color: colors.brand, marginTop: 4 },
  kpiDivider: { width: 1, backgroundColor: colors.border, marginHorizontal: spacing.lg, alignSelf: "stretch" },
  miniRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.md },
  mini: { flex: 1, backgroundColor: colors.brandTertiary, padding: spacing.md, borderRadius: radius.lg, gap: 4 },
  miniValue: { fontFamily: "Georgia", fontSize: 22, fontWeight: "600", color: colors.brand },
  miniLabel: { fontSize: 11, color: colors.onSurfaceSecondary },
  actionRow: { flexDirection: "row", gap: spacing.md },
  action: { flex: 1, backgroundColor: colors.surfaceSecondary, padding: spacing.lg, borderRadius: radius.lg, alignItems: "center", gap: spacing.sm },
  actionText: { fontSize: 12, color: colors.onSurface, textAlign: "center", fontWeight: "500" },
  upcoming: { flexDirection: "row", alignItems: "center", padding: spacing.lg, backgroundColor: colors.surfaceSecondary, borderRadius: radius.lg, marginBottom: spacing.sm, gap: spacing.md },
  upName: { fontSize: 15, fontWeight: "600", color: colors.onSurface },
  upMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  upPrice: { fontFamily: "Georgia", fontSize: 18, color: colors.brand, fontWeight: "600" },
});
