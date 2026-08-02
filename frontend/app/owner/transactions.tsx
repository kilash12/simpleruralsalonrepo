import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { EmptyState, Divider } from "@/src/ui";
import { api } from "@/src/api";

export default function Transactions() {
  const router = useRouter();
  const [txs, setTxs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { const l = await api.ownerTransactions(); setTxs(l); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const total = txs.reduce((s, t) => s + Number(t.amount || 0), 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="tx-back"><Feather name="arrow-left" size={22} color={colors.onSurface} /></TouchableOpacity>
        <Text style={styles.headerTitle}>Transactions</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxl }}>
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>TOTAL REVENUE</Text>
          <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
          <Text style={styles.totalCount}>{txs.length} transactions</Text>
        </View>
        {loading ? <ActivityIndicator color={colors.brand} /> : txs.length === 0 ? (
          <EmptyState title="No transactions yet" subtitle="Payments will show up here" icon="credit-card" testID="tx-empty" />
        ) : txs.map((t, i) => (
          <View key={t.id}>
            <View style={styles.row} testID={`tx-${t.id}`}>
              <View style={{ flex: 1 }}>
                <Text style={styles.txId}>#{t.id.slice(0, 8)}</Text>
                <Text style={styles.txDate}>{new Date(t.created_at).toLocaleString()}</Text>
              </View>
              <Text style={styles.txAmount}>+${Number(t.amount).toFixed(2)}</Text>
            </View>
            {i < txs.length - 1 && <Divider />}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  headerTitle: { fontFamily: "Georgia", fontSize: 18, fontWeight: "600", color: colors.onSurface },
  totalCard: { backgroundColor: colors.brand, padding: spacing.xl, borderRadius: radius.lg, marginBottom: spacing.xl },
  totalLabel: { color: "#FFF", opacity: 0.85, fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  totalValue: { fontFamily: "Georgia", fontSize: 40, color: "#FFF", fontWeight: "600", marginTop: 4 },
  totalCount: { color: "#FFF", opacity: 0.85, fontSize: 13, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.md },
  txId: { fontSize: 14, color: colors.onSurface, fontWeight: "600" },
  txDate: { fontSize: 12, color: colors.muted, marginTop: 2 },
  txAmount: { fontFamily: "Georgia", fontSize: 18, color: colors.success, fontWeight: "600" },
});
