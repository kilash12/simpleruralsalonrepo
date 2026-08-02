import { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { colors, spacing, type, radius } from "@/src/theme";
import { PrimaryButton, Divider } from "@/src/ui";
import { api } from "@/src/api";

const TIMES = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];

function dateKey(d: Date) { return d.toISOString().slice(0, 10); }

export default function BookScreen() {
  const { serviceId, salonId } = useLocalSearchParams<{ serviceId: string; salonId: string }>();
  const router = useRouter();
  const [service, setService] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<"select" | "confirm">("select");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!serviceId) return;
    api.getService(serviceId).then(setService).catch((e) => setError(e.message));
  }, [serviceId]);

  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i); return d;
  });

  const book = async () => {
    if (!service) return;
    setSubmitting(true);
    setError(null);
    try {
      const iso = new Date(`${dateKey(selectedDate)}T${selectedTime}:00Z`).toISOString();
      const b = await api.createBooking({
        salon_id: salonId, service_id: service.id,
        scheduled_at: iso, notes,
      });
      // Immediately proceed to payment
      const chk = await api.checkout(b.id);
      if (chk.dev_mode) {
        await api.devConfirm(b.id);
      } else if (chk.url) {
        const WebBrowser = await import("expo-web-browser");
        await WebBrowser.openBrowserAsync(chk.url);
        await api.verifyPayment(b.id);
      }
      router.replace("/customer/bookings" as any);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!service) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface }}><ActivityIndicator color={colors.brand} /></View>;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} testID="book-back-button">
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{step === "select" ? "Select time" : "Confirm booking"}</Text>
        <View style={{ width: 22 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: 120 }}>
        <View style={styles.summary}>
          <Text style={styles.summaryName}>{service.name}</Text>
          <View style={{ flexDirection: "row", marginTop: spacing.sm, gap: spacing.lg }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Feather name="clock" size={12} color={colors.muted} />
              <Text style={styles.summaryMeta}>{service.duration_minutes} min</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Feather name="dollar-sign" size={12} color={colors.muted} />
              <Text style={styles.summaryMeta}>{service.price}</Text>
            </View>
          </View>
        </View>

        {step === "select" ? (
          <>
            <Text style={[type.label, { marginTop: spacing.xl, marginBottom: spacing.md }]}>SELECT DATE</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {days.map((d) => {
                const active = dateKey(d) === dateKey(selectedDate);
                return (
                  <TouchableOpacity
                    key={dateKey(d)}
                    onPress={() => setSelectedDate(d)}
                    style={[styles.dateCard, active && { backgroundColor: colors.brand, borderColor: colors.brand }]}
                    testID={`book-date-${dateKey(d)}`}
                  >
                    <Text style={[styles.dateWk, active && { color: colors.onBrand }]}>{d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase()}</Text>
                    <Text style={[styles.dateDay, active && { color: colors.onBrand }]}>{d.getDate()}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={[type.label, { marginTop: spacing.xl, marginBottom: spacing.md }]}>SELECT TIME</Text>
            <View style={styles.timeGrid}>
              {TIMES.map((t) => {
                const active = selectedTime === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => setSelectedTime(t)}
                    style={[styles.timePill, active && { backgroundColor: colors.brand, borderColor: colors.brand }]}
                    testID={`book-time-${t}`}
                  >
                    <Text style={[styles.timeText, active && { color: colors.onBrand }]}>{t}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        ) : (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={[type.label]}>ORDER SUMMARY</Text>
            <View style={styles.receipt}>
              <ReceiptRow label={service.name} value={`$${service.price}`} />
              <Divider style={{ marginVertical: spacing.md }} />
              <ReceiptRow label="Date" value={selectedDate.toLocaleDateString()} />
              <ReceiptRow label="Time" value={selectedTime} />
              <ReceiptRow label="Duration" value={`${service.duration_minutes} min`} />
              <Divider style={{ marginVertical: spacing.md }} />
              <ReceiptRow label="Total" value={`$${service.price}`} bold />
            </View>
            <Text style={[type.caption, { marginTop: spacing.lg, textAlign: "center" }]}>
              Payment via Stripe. You can pay now or from your bookings list.
            </Text>
          </View>
        )}

        {error && <Text style={styles.error} testID="book-error-text">{error}</Text>}
      </ScrollView>

      <View style={styles.bottom}>
        {step === "select" ? (
          <PrimaryButton title="Review booking" onPress={() => setStep("confirm")} testID="book-review-button" />
        ) : (
          <PrimaryButton title="Confirm & Pay" onPress={book} loading={submitting} testID="book-confirm-button" />
        )}
      </View>
    </SafeAreaView>
  );
}

function ReceiptRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6 }}>
      <Text style={{ fontSize: 14, color: colors.onSurfaceSecondary, fontWeight: bold ? "700" as const : "400" as const }}>{label}</Text>
      <Text style={{ fontSize: 14, color: colors.onSurface, fontFamily: bold ? "Georgia" : "System", fontWeight: bold ? "700" as const : "600" as const }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderBottomWidth: 1, borderColor: colors.border },
  headerTitle: { fontFamily: "Georgia", fontSize: 18, fontWeight: "600", color: colors.onSurface },
  summary: { backgroundColor: colors.brandTertiary, padding: spacing.lg, borderRadius: radius.lg },
  summaryName: { fontFamily: "Georgia", fontSize: 22, fontWeight: "600", color: colors.brand },
  summaryMeta: { fontSize: 12, color: colors.onSurfaceSecondary },
  dateCard: { width: 62, height: 78, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderStrong, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface },
  dateWk: { fontSize: 10, color: colors.muted, fontWeight: "700", letterSpacing: 1 },
  dateDay: { fontFamily: "Georgia", fontSize: 24, fontWeight: "600", color: colors.onSurface, marginTop: 2 },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  timePill: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.surface },
  timeText: { fontSize: 13, color: colors.onSurface, fontWeight: "500" },
  receipt: { backgroundColor: colors.surfaceSecondary, padding: spacing.lg, borderRadius: radius.lg, marginTop: spacing.md },
  error: { color: colors.error, marginTop: spacing.md, textAlign: "center", fontSize: 13 },
  bottom: { position: "absolute", bottom: 0, left: 0, right: 0, padding: spacing.lg, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border },
});
