import { useEffect, useState, useCallback } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, ImageBackground, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { Chip, EmptyState, Rating, Input } from "@/src/ui";
import { api } from "@/src/api";
import { useAuth } from "@/src/auth-context";

const CATEGORIES = ["All", "Hair", "Skin", "Nails", "Spa", "Grooming"];

export default function CustomerHome() {
  const router = useRouter();
  const { user } = useAuth();
  const [allSalons, setAllSalons] = useState<any[]>([]);
  const [visible, setVisible] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cat, setCat] = useState("All");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await api.listSalons(query || undefined);
      // For each salon, load categories for filter matching
      const enriched = await Promise.all(list.map(async (s: any) => {
        try {
          const cats = await api.listCategories(s.id);
          return { ...s, _cats: cats.map((c: any) => c.name) };
        } catch { return { ...s, _cats: [] }; }
      }));
      setAllSalons(enriched);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (cat === "All") setVisible(allSalons);
    else setVisible(allSalons.filter((s) => (s._cats || []).includes(cat)));
  }, [cat, allSalons]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top"]}>
      <ScrollView
        stickyHeaderIndices={[0]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.brand} />}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
      >
        {/* Sticky Header */}
        <View style={styles.header}>
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
            <Text style={[type.label, { color: colors.muted }]}>HELLO, {user?.full_name?.split(" ")[0]?.toUpperCase()}</Text>
            <Text style={styles.title}>Book your salon.</Text>
          </View>
          <View style={{ paddingHorizontal: spacing.xl, marginTop: spacing.md }}>
            <View style={styles.searchWrap}>
              <Feather name="search" size={18} color={colors.muted} />
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search salons or city"
                testID="home-search-input"
              />
            </View>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.sm, paddingVertical: spacing.md }}
          >
            {CATEGORIES.map((c) => (
              <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} testID={`home-chip-${c.toLowerCase()}`} />
            ))}
          </ScrollView>
        </View>

        <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg }}>
          <Text style={type.h2}>Featured Salons</Text>
          <Text style={[type.body, { color: colors.muted, marginTop: spacing.xs }]}>
            Handpicked salons near you
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginTop: spacing.xxl }} color={colors.brand} />
        ) : visible.length === 0 ? (
          <EmptyState title="No salons found" subtitle="Try a different search or category" icon="scissors" />
        ) : (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg }}>
            {visible.map((s) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => router.push(`/customer/salon/${s.id}` as any)}
                testID={`home-salon-card-${s.id}`}
                activeOpacity={0.9}
              >
                <ImageBackground source={{ uri: s.cover_image }} style={styles.card} imageStyle={{ borderRadius: radius.lg }}>
                  <LinearGradient
                    colors={["rgba(0,0,0,0)", "rgba(28,36,30,0.85)"]}
                    style={[StyleSheet.absoluteFill, { borderRadius: radius.lg }]}
                  />
                  <View style={styles.cardContent}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.cardTitle}>{s.name}</Text>
                        <Text style={styles.cardLoc}>
                          <Feather name="map-pin" size={12} color="#FFF" /> {s.address}, {s.city}
                        </Text>
                      </View>
                      <View style={styles.ratingBadge}>
                        <Rating value={s.rating || 0} size={13} />
                      </View>
                    </View>
                  </View>
                </ImageBackground>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.surface, paddingBottom: spacing.sm },
  title: { fontFamily: "Georgia", fontSize: 34, fontWeight: "600", color: colors.onSurface, marginTop: spacing.xs },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  card: { height: 220, overflow: "hidden", borderRadius: radius.lg, justifyContent: "flex-end" },
  cardContent: { padding: spacing.lg },
  cardTitle: { fontFamily: "Georgia", fontSize: 24, fontWeight: "600", color: "#FFF" },
  cardLoc: { fontSize: 13, color: "#FFF", opacity: 0.9, marginTop: 4 },
  ratingBadge: { backgroundColor: "rgba(255,255,255,0.95)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
});
