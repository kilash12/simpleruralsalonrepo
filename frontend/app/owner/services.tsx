import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState, PrimaryButton, Divider } from "@/src/ui";
import { api } from "@/src/api";

export default function OwnerServices() {
  const router = useRouter();
  const [salon, setSalon] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await api.mySalon();
      setSalon(s);
      const list = await api.listServices(s.id);
      setServices(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const remove = async (id: string) => {
    await api.deleteService(id);
    load();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
          <View style={{ flex: 1 }}>
            <Text style={type.h1}>Services</Text>
            <Text style={[type.body, { color: colors.muted, marginTop: spacing.xs }]}>{salon?.name}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push("/owner/service/new" as any)} style={styles.addBtn} testID="services-add-button">
            <Feather name="plus" size={20} color={colors.onBrand} />
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, paddingBottom: spacing.xxl }}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand} />
        ) : services.length === 0 ? (
          <>
            <EmptyState title="No services yet" subtitle="Tap + to add your first service" icon="scissors" testID="services-empty" />
            <PrimaryButton title="Add your first service" onPress={() => router.push("/owner/service/new" as any)} testID="services-empty-cta" style={{ marginTop: spacing.lg }} />
          </>
        ) : (
          services.map((s, i) => (
            <View key={s.id}>
              <View style={styles.row} testID={`service-item-${s.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{s.name}</Text>
                  <Text style={styles.meta}>{s.duration_minutes} min · ${s.price}</Text>
                </View>
                <TouchableOpacity onPress={() => remove(s.id)} style={styles.deleteBtn} testID={`service-delete-${s.id}`}>
                  <Feather name="trash-2" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
              {i < services.length - 1 && <Divider />}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.lg, gap: spacing.md },
  name: { fontSize: 16, fontWeight: "600", color: colors.onSurface },
  meta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  deleteBtn: { padding: spacing.sm },
});
