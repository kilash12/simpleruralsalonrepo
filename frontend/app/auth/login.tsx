import { useState } from "react";
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter, Link } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Input, PrimaryButton } from "@/src/ui";
import { colors, spacing, type } from "@/src/theme";
import { useAuth } from "@/src/auth-context";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      const u = await login(email.trim(), password);
      router.replace(u.role === "salon_owner" ? "/owner/dashboard" : "/customer/home");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (mail: string) => {
    setEmail(mail);
    setPassword("password123");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: spacing.xl }} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => router.back()} testID="login-back-button" style={{ marginBottom: spacing.xl }}>
            <Feather name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>

          <Text style={type.h1}>Welcome back</Text>
          <Text style={[type.body, { color: colors.muted, marginTop: spacing.sm, marginBottom: spacing.xl }]}>
            Log in to your RuralSalon account
          </Text>

          <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@email.com" keyboardType="email-address" testID="login-email-input" />
          <Input label="Password" value={password} onChangeText={setPassword} placeholder="••••••••" secure testID="login-password-input" />

          {error && <Text style={styles.error} testID="login-error-text">{error}</Text>}

          <PrimaryButton title="Log in" onPress={submit} loading={loading} testID="login-submit-button" />

          <View style={styles.demoBox}>
            <Text style={[type.label, { marginBottom: spacing.sm }]}>Demo accounts</Text>
            <TouchableOpacity onPress={() => quickFill("customer@demo.com")} testID="login-demo-customer">
              <Text style={styles.demoLine}>customer@demo.com  ·  password123</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => quickFill("owner@demo.com")} testID="login-demo-owner">
              <Text style={styles.demoLine}>owner@demo.com  ·  password123</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: spacing.xl }}>
            <Text style={type.body}>Don't have an account? </Text>
            <Link href="/auth/register" testID="login-goto-register">
              <Text style={[type.body, { color: colors.brand, fontWeight: "600" }]}>Sign up</Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.error, marginBottom: spacing.md, fontSize: 13 },
  demoBox: { marginTop: spacing.xl, padding: spacing.lg, backgroundColor: colors.brandTertiary, borderRadius: 8 },
  demoLine: { color: colors.brand, fontSize: 13, paddingVertical: 6 },
});
