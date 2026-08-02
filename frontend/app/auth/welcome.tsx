import { View, Text, StyleSheet, ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { PrimaryButton } from "@/src/ui";
import { colors, spacing, type } from "@/src/theme";

export default function Welcome() {
  const router = useRouter();
  return (
    <View style={styles.root}>
      <ImageBackground
        source={{ uri: "https://images.unsplash.com/photo-1546877625-cb8c71916608?w=800" }}
        style={styles.bg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={["rgba(28,36,30,0.2)", "rgba(28,36,30,0.95)"]}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView style={{ flex: 1, justifyContent: "space-between" }} edges={["top", "bottom"]}>
          <View style={{ padding: spacing.xl }}>
            <Text style={[type.label, { color: "#FFF", opacity: 0.85 }]}>RURAL SALON</Text>
          </View>
          <View style={{ padding: spacing.xl }}>
            <Text style={styles.title}>Be Yourself.</Text>
            <Text style={styles.subtitle}>
              Discover and book beauty & wellness services near you.
            </Text>
            <PrimaryButton
              title="Get Started"
              onPress={() => router.push("/auth/register")}
              testID="welcome-get-started"
              style={{ marginTop: spacing.xl }}
            />
            <PrimaryButton
              title="I already have an account"
              variant="ghost"
              onPress={() => router.push("/auth/login")}
              testID="welcome-login-link"
              style={{ marginTop: spacing.sm }}
            />
          </View>
        </SafeAreaView>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surfaceInverse },
  bg: { flex: 1 },
  title: { fontFamily: "Georgia", fontSize: 48, fontWeight: "600", color: "#FFF", lineHeight: 52 },
  subtitle: { fontSize: 16, color: "#FFF", opacity: 0.9, marginTop: spacing.md, lineHeight: 22 },
});
