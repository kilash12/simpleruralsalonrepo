import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState, Chip, PrimaryButton } from "@/src/ui";
import { api } from "@/src/api";

const STATUS_COLORS: Record<string, string> = {
  pending: colors.warning, confirmed: colors.info,
  completed: colors.success, cancelled: colors.error,
};

const FILTERS = ["All", "Pending", "Confirmed", "Completed"];

export default function OwnerBookings() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("All");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { const l = await api.ownerBookings(); setItems(l); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === "All" ? items : items.filter((b) => b.status === filter.toLowerCase());

  const update = async (id: string, status: string) => {
    setBusyId(id);
    try { await api.updateBookingStatus(id, status); await load(); }
    catch (e: any) { console.log(e.message); }
    finally { setBusyId(null); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg }}>
        <Text style={type.h1}>Bookings</Text>
        <Text style={[type.body, { color: colors.muted, marginTop: spacing.xs }]}>Manage your appointments</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.md, gap: spacing.sm }}>
        {FILTERS.map((f) => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} testID={`owner-bookings-filter-${f.toLowerCase()}`} />
        ))}
      </ScrollView>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl }}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No bookings" icon="calendar" testID="owner-bookings-empty" />
        ) : (
          filtered.map((b) => (
            <View key={b.id} style={styles.card} testID={`owner-booking-${b.id}`}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.service}>{b.service_name}</Text>
                  <Text style={styles.customer}>
                    <Feather name="user" size={12} color={colors.muted} /> {b.customer_name}
                  </Text>
                </View>
                <View style={[styles.status, { backgroundColor: STATUS_COLORS[b.status] || colors.muted }]}>
                  <Text style={styles.statusText}>{b.status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaText}><Feather name="clock" size={11} color={colors.muted} /> {new Date(b.scheduled_at).toLocaleString()}</Text>
                <Text style={[styles.metaText, { color: b.payment_status === "paid" ? colors.success : colors.warning }]}>
                  {b.payment_status === "paid" ? "✓ Paid $" + b.price : "Unpaid"}
                </Text>
              </View>
              {b.status === "pending" && (
                <View style={styles.actionRow}>
                  <PrimaryButton title="Confirm" onPress={() => update(b.id, "confirmed")} loading={busyId === b.id} style={{ flex: 1, paddingVertical: 8 }} testID={`owner-booking-confirm-${b.id}`} />
                  <PrimaryButton title="Cancel" variant="outline" onPress={() => update(b.id, "cancelled")} loading={busyId === b.id} style={{ flex: 1, paddingVertical: 8 }} testID={`owner-booking-cancel-${b.id}`} />
                </View>
              )}
              {b.status === "confirmed" && (
                <View style={styles.actionRow}>
                  <PrimaryButton title="Mark completed" onPress={() => update(b.id, "completed")} loading={busyId === b.id} style={{ flex: 1, paddingVertical: 8 }} testID={`owner-booking-complete-${b.id}`} />
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surfaceSecondary, padding: spacing.lg, borderRadius: radius.lg, marginBottom: spacing.md },
  service: { fontFamily: "Georgia", fontSize: 18, fontWeight: "600", color: colors.onSurface },
  customer: { fontSize: 12, color: colors.muted, marginTop: 4 },
  status: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  statusText: { color: "#FFF", fontSize: 10, fontWeight: "700", textTransform: "uppercase" },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.md },
  metaText: { fontSize: 12, color: colors.muted },
  actionRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
});
