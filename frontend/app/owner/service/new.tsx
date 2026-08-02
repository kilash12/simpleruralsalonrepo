import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type } from "@/src/theme";
import { Input, PrimaryButton } from "@/src/ui";
import { api } from "@/src/api";

export default function NewService() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState("30");
  const [image, setImage] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.mySalon().then((s) => api.listCategories(s.id)).then(setCategories).catch(() => {});
  }, []);

  const submit = async () => {
    setError(null);
    if (!name || !price) { setError("Name and price are required"); return; }
    setSaving(true);
    try {
      await api.createService({
        name, description, price: parseFloat(price),
        duration_minutes: parseInt(duration, 10) || 30,
        category_id: categoryId, image: image || null,
      });
      router.back();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} testID="new-service-back"><Feather name="arrow-left" size={22} color={colors.onSurface} /></TouchableOpacity>
          <Text style={styles.headerTitle}>New Service</Text>
          <View style={{ width: 22 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          <Input label="Name *" value={name} onChangeText={setName} placeholder="e.g. Hair Cut" autoCapitalize="words" testID="new-service-name" />
          <Input label="Description" value={description} onChangeText={setDescription} placeholder="Short description" autoCapitalize="sentences" testID="new-service-desc" />
          <View style={{ flexDirection: "row", gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Input label="Price ($) *" value={price} onChangeText={setPrice} placeholder="300" keyboardType="numeric" testID="new-service-price" />
            </View>
            <View style={{ flex: 1 }}>
              <Input label="Duration (min)" value={duration} onChangeText={setDuration} placeholder="30" keyboardType="numeric" testID="new-service-duration" />
            </View>
          </View>
          <Input label="Image URL (optional)" value={image} onChangeText={setImage} placeholder="https://..." testID="new-service-image" />

          {categories.length > 0 && (
            <>
              <Text style={[type.label, { marginBottom: spacing.sm }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}>
                {categories.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setCategoryId(c.id)}
                    style={[styles.catChip, categoryId === c.id ? { backgroundColor: colors.brand, borderColor: colors.brand } : { backgroundColor: colors.surface }]}
                    testID={`new-service-cat-${c.id}`}
                  >
                    <Text style={{ color: categoryId === c.id ? colors.onBrand : colors.onSurface, fontSize: 13 }}>{c.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}

          {error && <Text style={{ color: colors.error, marginBottom: spacing.md }} testID="new-service-error">{error}</Text>}
          <PrimaryButton title="Save service" onPress={submit} loading={saving} testID="new-service-save" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  headerTitle: { fontFamily: "Georgia", fontSize: 18, fontWeight: "600", color: colors.onSurface },
  catChip: { paddingHorizontal: 16, height: 36, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center" },
});
