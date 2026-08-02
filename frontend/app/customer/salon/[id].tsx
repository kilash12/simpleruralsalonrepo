import { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ImageBackground, TouchableOpacity, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { Chip, EmptyState, Rating, Divider } from "@/src/ui";
import { api } from "@/src/api";

type Tab = "services" | "reviews" | "about";

export default function SalonDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [salon, setSalon] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [tab, setTab] = useState<Tab>("services");
  const [activeCat, setActiveCat] = useState<string>("All");

  const load = useCallback(async () => {
    if (!id) return;
    const [s, srv, cat, rev] = await Promise.all([
      api.getSalon(id), api.listServices(id), api.listCategories(id), api.listReviews(id),
    ]);
    setSalon(s); setServices(srv); setCategories(cat); setReviews(rev);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (!salon) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}><ActivityIndicator color={colors.brand} /></View>;

  const filtered = activeCat === "All" ? services : services.filter((s) => {
    const c = categories.find((c) => c.id === s.category_id);
    return c && c.name === activeCat;
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <ImageBackground source={{ uri: salon.cover_image }} style={styles.hero}>
          <LinearGradient colors={["rgba(0,0,0,0.35)", "rgba(28,36,30,0.9)"]} style={StyleSheet.absoluteFill} />
          <SafeAreaView edges={["top"]} style={{ flex: 1, justifyContent: "space-between" }}>
            <View style={styles.heroTop}>
              <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} testID="salon-back-button">
                <Feather name="arrow-left" size={22} color="#FFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.heroBottom}>
              <Text style={styles.heroTitle}>{salon.name}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, marginTop: 6 }}>
                <View style={styles.ratingBadge}>
                  <Rating value={salon.rating || 0} size={12} />
                </View>
                <Text style={styles.heroLoc}>
                  <Feather name="map-pin" size={11} color="#FFF" /> {salon.address}, {salon.city}
                </Text>
              </View>
            </View>
          </SafeAreaView>
        </ImageBackground>

        {/* Tabs */}
        <View style={styles.tabRow}>
          {(["services", "reviews", "about"] as Tab[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tab, tab === t && styles.tabActive]}
              testID={`salon-tab-${t}`}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === "services" && (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: spacing.xl, gap: spacing.sm, paddingVertical: spacing.md }}
            >
              <Chip label="All" active={activeCat === "All"} onPress={() => setActiveCat("All")} testID="salon-cat-all" />
              {categories.map((c) => (
                <Chip key={c.id} label={c.name} active={activeCat === c.name} onPress={() => setActiveCat(c.name)} testID={`salon-cat-${c.name.toLowerCase()}`} />
              ))}
            </ScrollView>
            <View style={{ paddingHorizontal: spacing.xl }}>
              {filtered.length === 0 ? (
                <EmptyState title="No services in this category" icon="scissors" />
              ) : filtered.map((s, i) => (
                <View key={s.id}>
                  <TouchableOpacity
                    style={styles.serviceRow}
                    onPress={() => router.push(`/customer/book/${s.id}?salonId=${salon.id}` as any)}
                    testID={`service-row-${s.id}`}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.serviceName}>{s.name}</Text>
                      <Text style={styles.serviceMeta}>{s.duration_minutes} min · {s.description}</Text>
                    </View>
                    <View style={{ alignItems: "flex-end" }}>
                      <Text style={styles.servicePrice}>${s.price}</Text>
                      <View style={styles.bookMini}>
                        <Text style={styles.bookMiniText}>Book</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                  {i < filtered.length - 1 && <Divider />}
                </View>
              ))}
            </View>
          </>
        )}

        {tab === "reviews" && (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
            {reviews.length === 0 ? (
              <EmptyState title="No reviews yet" subtitle="Be the first to review this salon" icon="message-circle" />
            ) : reviews.map((r) => (
              <View key={r.id} style={styles.reviewCard} testID={`review-${r.id}`}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={styles.reviewName}>{r.customer_name}</Text>
                  <Rating value={r.rating} />
                </View>
                <Text style={styles.reviewComment}>{r.comment}</Text>
                <Text style={styles.reviewTime}>{new Date(r.created_at).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === "about" && (
          <View style={{ paddingHorizontal: spacing.xl, paddingTop: spacing.md }}>
            <Text style={type.h3}>About</Text>
            <Text style={{ ...type.body, color: colors.onSurfaceSecondary, marginTop: spacing.md, lineHeight: 22 }}>
              {salon.description}
            </Text>
            <View style={{ marginTop: spacing.xl }}>
              <Row icon="map-pin" text={`${salon.address}, ${salon.city}`} />
              <Row icon="phone" text={salon.phone || "—"} />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Row({ icon, text }: { icon: any; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm }}>
      <Feather name={icon} size={16} color={colors.muted} />
      <Text style={{ color: colors.onSurface, fontSize: 14 }}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 320 },
  heroTop: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  heroBottom: { padding: spacing.xl },
  heroTitle: { fontFamily: "Georgia", fontSize: 34, fontWeight: "600", color: "#FFF" },
  heroLoc: { fontSize: 12, color: "#FFF", opacity: 0.9 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  ratingBadge: { backgroundColor: "rgba(255,255,255,0.95)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  tabRow: { flexDirection: "row", borderBottomWidth: 1, borderColor: colors.border },
  tab: { flex: 1, paddingVertical: spacing.md, alignItems: "center" },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.brand },
  tabText: { fontSize: 11, color: colors.muted, fontWeight: "700", letterSpacing: 1 },
  tabTextActive: { color: colors.brand },
  serviceRow: { flexDirection: "row", alignItems: "center", paddingVertical: spacing.lg, gap: spacing.md },
  serviceName: { fontSize: 16, fontWeight: "600", color: colors.onSurface },
  serviceMeta: { fontSize: 12, color: colors.muted, marginTop: 4 },
  servicePrice: { fontFamily: "Georgia", fontSize: 20, color: colors.brand, fontWeight: "600" },
  bookMini: { marginTop: 6, backgroundColor: colors.brand, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill },
  bookMiniText: { color: colors.onBrand, fontSize: 11, fontWeight: "600" },
  reviewCard: { backgroundColor: colors.surfaceSecondary, padding: spacing.lg, borderRadius: radius.lg, marginBottom: spacing.md },
  reviewName: { fontWeight: "600", color: colors.onSurface, fontSize: 14 },
  reviewComment: { color: colors.onSurfaceSecondary, marginTop: spacing.sm, lineHeight: 20, fontSize: 14 },
  reviewTime: { color: colors.muted, fontSize: 11, marginTop: spacing.sm },
});
