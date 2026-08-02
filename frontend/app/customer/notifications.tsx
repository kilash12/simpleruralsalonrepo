import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState } from "@/src/ui";
import { api } from "@/src/api";

export default function Notifications() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await api.notifications();
      setItems(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const markRead = async (id: string) => {
    try { await api.markNotifRead(id); load(); } catch {}
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg }}>
        <Text style={type.h1}>Alerts</Text>
        <Text style={[type.body, { color: colors.muted, marginTop: spacing.xs }]}>Booking updates & activity</Text>
      </View>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxl }}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : items.length === 0 ? (
          <EmptyState title="No notifications" subtitle="You're all caught up." icon="bell-off" testID="notifications-empty" />
        ) : (
          items.map((n) => (
            <TouchableOpacity
              key={n.id}
              testID={`notif-${n.id}`}
              onPress={() => markRead(n.id)}
              activeOpacity={0.85}
              style={[styles.item, !n.read && { backgroundColor: colors.brandTertiary }]}
            >
              <Feather name={n.read ? "bell" : "bell"} size={18} color={n.read ? colors.muted : colors.brand} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{n.title}</Text>
                <Text style={styles.body}>{n.body}</Text>
                <Text style={styles.time}>{new Date(n.created_at).toLocaleString()}</Text>
              </View>
              {!n.read && <View style={styles.dot} />}
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: "row", gap: spacing.md, padding: spacing.lg,
    borderRadius: radius.lg, marginBottom: spacing.sm,
    backgroundColor: colors.surfaceSecondary, alignItems: "flex-start",
  },
  title: { fontSize: 15, fontWeight: "600", color: colors.onSurface },
  body: { fontSize: 13, color: colors.onSurfaceSecondary, marginTop: 2 },
  time: { fontSize: 11, color: colors.muted, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.brand, marginTop: 4 },
});
