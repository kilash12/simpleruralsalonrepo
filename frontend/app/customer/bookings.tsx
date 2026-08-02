import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState, PrimaryButton } from "@/src/ui";
import { api } from "@/src/api";

const STATUS_COLORS: Record<string, string> = {
  pending: colors.warning,
  confirmed: colors.info,
  completed: colors.success,
  cancelled: colors.error,
};

export default function CustomerBookings() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await api.customerBookings();
      setItems(list);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const payNow = async (b: any) => {
    setPaying(b.id);
    try {
      const s = await api.checkout(b.id);
      if (s.dev_mode) {
        await api.devConfirm(b.id);
      } else if (s.url) {
        // Real Stripe URL - open in browser
        const WebBrowser = await import("expo-web-browser");
        await WebBrowser.openBrowserAsync(s.url);
        await api.verifyPayment(b.id);
      }
      await load();
    } catch (e: any) {
      console.log("pay error", e.message);
    } finally {
      setPaying(null);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg }}>
        <Text style={type.h1}>My Bookings</Text>
        <Text style={[type.body, { color: colors.muted, marginTop: spacing.xs }]}>
          Your salon appointments
        </Text>
      </View>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxl }}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : items.length === 0 ? (
          <EmptyState title="No bookings yet" subtitle="Browse salons to book a service" icon="calendar" testID="bookings-empty" />
        ) : (
          items.map((b) => (
            <View key={b.id} style={styles.card} testID={`booking-card-${b.id}`}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.serviceName}>{b.service_name}</Text>
                  <Text style={styles.salonName}>{b.salon_name}</Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: STATUS_COLORS[b.status] || colors.muted }]}>
                  <Text style={styles.statusText}>{b.status}</Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Feather name="clock" size={13} color={colors.muted} />
                  <Text style={styles.metaText}>{new Date(b.scheduled_at).toLocaleString()}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Feather name="dollar-sign" size={13} color={colors.muted} />
                  <Text style={styles.metaText}>{b.price}</Text>
                </View>
              </View>
              <View style={styles.paymentRow}>
                <Text style={[type.caption, { color: b.payment_status === "paid" ? colors.success : colors.warning }]}>
                  {b.payment_status === "paid" ? "✓ Paid" : "Payment pending"}
                </Text>
                {b.payment_status !== "paid" && b.status !== "cancelled" && (
                  <PrimaryButton
                    title={paying === b.id ? "Processing..." : "Pay Now"}
                    onPress={() => payNow(b)}
                    loading={paying === b.id}
                    testID={`booking-pay-${b.id}`}
                    style={{ paddingVertical: 8, paddingHorizontal: 20 }}
                  />
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.lg,
    borderRadius: radius.lg,
    marginBottom: spacing.md,
  },
  serviceName: { fontFamily: "Georgia", fontSize: 20, fontWeight: "600", color: colors.onSurface },
  salonName: { fontSize: 13, color: colors.muted, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  statusText: { color: "#FFF", fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  metaRow: { flexDirection: "row", gap: spacing.lg, marginTop: spacing.md },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, color: colors.muted },
  paymentRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.lg },
});
