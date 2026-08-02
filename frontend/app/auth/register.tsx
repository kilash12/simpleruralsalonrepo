import { useState } from "react";
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, Link } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Input, PrimaryButton } from "@/src/ui";
import { colors, spacing, type } from "@/src/theme";
import { useAuth } from "@/src/auth-context";

type Role = "customer" | "salon_owner";

export default function Register() {
  const router = useRouter();
  const { register } = useAuth();
  const [role, setRole] = useState<Role>("customer");
  const [full_name, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!full_name || !email || !password) {
      setError("Please fill all required fields");
      return;
    }
    setLoading(true);
    try {
      const u = await register({ email: email.trim(), password, full_name, phone, role });
      router.replace(u.role === "salon_owner" ? "/owner/dashboard" : "/customer/home");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} testID="register-back-button" style={{ marginBottom: spacing.xl }}>
            <Feather name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>
          <Text style={type.h1}>Create account</Text>
          <Text style={[type.body, { color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xl }]}>
            Join RuralSalon as a customer or salon owner
          </Text>

          <Text style={[type.label, { marginBottom: spacing.sm }]}>I am a</Text>
          <View style={styles.roleRow}>
            <RolePill label="Customer" active={role === "customer"} onPress={() => setRole("customer")} testID="register-role-customer" />
            <RolePill label="Salon Owner" active={role === "salon_owner"} onPress={() => setRole("salon_owner")} testID="register-role-owner" />
          </View>

          <Input label="Full name" value={full_name} onChangeText={setFullName} placeholder="Your name" autoCapitalize="words" testID="register-name-input" />
          <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@email.com" keyboardType="email-address" testID="register-email-input" />
          <Input label="Phone (optional)" value={phone} onChangeText={setPhone} placeholder="9999999999" keyboardType="phone-pad" testID="register-phone-input" />
          <Input label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secure testID="register-password-input" />

          {error && <Text style={styles.error} testID="register-error-text">{error}</Text>}

          <PrimaryButton title="Create account" onPress={submit} loading={loading} testID="register-submit-button" />

          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: spacing.xl }}>
            <Text style={type.body}>Already have an account? </Text>
            <Link href="/auth/login" testID="register-goto-login">
              <Text style={[type.body, { color: colors.brand, fontWeight: "600" }]}>Log in</Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RolePill({ label, active, onPress, testID }: { label: string; active: boolean; onPress: () => void; testID: string }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      testID={testID}
      style={[
        styles.rolePill,
        active ? { backgroundColor: colors.brand, borderColor: colors.brand } : { backgroundColor: colors.surface, borderColor: colors.borderStrong },
      ]}
      activeOpacity={0.85}
    >
      <Text style={{ color: active ? colors.onBrand : colors.onSurface, fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.error, marginBottom: spacing.md, fontSize: 13 },
  roleRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.lg },
  rolePill: { flex: 1, paddingVertical: 14, borderRadius: 8, borderWidth: 1, alignItems: "center" },
});
