import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { Input, PrimaryButton, EmptyState, Divider } from "@/src/ui";
import { api } from "@/src/api";

export default function OwnerCategory() {
  const router = useRouter();
  const [salon, setSalon] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const s = await api.mySalon();
      setSalon(s);
      const list = await api.listCategories(s.id);
      setCategories(list);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try { await api.createCategory({ name }); setName(""); await load(); }
    finally { setSaving(false); }
  };

  const remove = async (id: string) => { await api.deleteCategory(id); load(); };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} testID="cat-back"><Feather name="arrow-left" size={22} color={colors.onSurface} /></TouchableOpacity>
          <Text style={styles.headerTitle}>Categories</Text>
          <View style={{ width: 22 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxl }} keyboardShouldPersistTaps="handled">
          <Input label="New category" value={name} onChangeText={setName} placeholder="e.g. Grooming" autoCapitalize="words" testID="cat-input" />
          <PrimaryButton title="Add category" onPress={add} loading={saving} testID="cat-add-button" />
          <Text style={[type.label, { marginTop: spacing.xxl, marginBottom: spacing.md }]}>ALL CATEGORIES</Text>
          {loading ? <ActivityIndicator color={colors.brand} /> : categories.length === 0 ? (
            <EmptyState title="No categories" icon="tag" />
          ) : categories.map((c, i) => (
            <View key={c.id}>
              <View style={styles.row} testID={`cat-item-${c.id}`}>
                <Text style={styles.name}>{c.name}</Text>
                <TouchableOpacity onPress={() => remove(c.id)} style={{ padding: spacing.sm }} testID={`cat-delete-${c.id}`}>
                  <Feather name="trash-2" size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
              {i < categories.length - 1 && <Divider />}
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  headerTitle: { fontFamily: "Georgia", fontSize: 18, fontWeight: "600", color: colors.onSurface },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: spacing.md },
  name: { fontSize: 15, color: colors.onSurface, fontWeight: "500" },
});
