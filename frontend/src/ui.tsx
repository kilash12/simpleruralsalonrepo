import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, StyleProp, ViewStyle, TextStyle } from "react-native";
import { colors, spacing, radius, type } from "./theme";
import { Feather } from "@expo/vector-icons";

export function Screen({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flex: 1, backgroundColor: colors.surface }, style]}>{children}</View>;
}

export function PrimaryButton({
  title, onPress, loading, disabled, testID, variant = "primary", style,
}: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  testID?: string; variant?: "primary" | "outline" | "ghost"; style?: StyleProp<ViewStyle>;
}) {
  const isPrimary = variant === "primary";
  const isOutline = variant === "outline";
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.btn,
        isPrimary && { backgroundColor: colors.brand },
        isOutline && { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.brand },
        variant === "ghost" && { backgroundColor: "transparent" },
        (disabled || loading) && { opacity: 0.6 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onBrand : colors.brand} />
      ) : (
        <Text style={[styles.btnText, { color: isPrimary ? colors.onBrand : colors.brand }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

export function Input({
  label, value, onChangeText, placeholder, secure, keyboardType, testID, autoCapitalize,
}: {
  label?: string; value: string; onChangeText: (t: string) => void;
  placeholder?: string; secure?: boolean; keyboardType?: any; testID?: string;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  return (
    <View style={{ marginBottom: spacing.lg }}>
      {label && <Text style={[type.label, { marginBottom: spacing.sm }]}>{label}</Text>}
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize || "none"}
        style={styles.input}
      />
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.border }, style]} />;
}

export function Chip({ label, active, onPress, testID }: { label: string; active?: boolean; onPress?: () => void; testID?: string }) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.chip,
        active ? { backgroundColor: colors.brand, borderColor: colors.brand } : { backgroundColor: colors.surface, borderColor: colors.borderStrong },
      ]}
    >
      <Text style={{ color: active ? colors.onBrand : colors.onSurface, fontSize: 13, fontWeight: "500" }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function Rating({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      <Feather name="star" size={size} color={colors.warning} />
      <Text style={{ fontSize: size - 1, color: colors.onSurface, fontWeight: "600" }}>{value.toFixed(1)}</Text>
    </View>
  );
}

export function EmptyState({ title, subtitle, icon = "inbox", testID }: { title: string; subtitle?: string; icon?: any; testID?: string }) {
  return (
    <View testID={testID} style={{ alignItems: "center", padding: spacing.xxl }}>
      <Feather name={icon} size={40} color={colors.muted} />
      <Text style={[type.h3, { marginTop: spacing.lg, textAlign: "center" }]}>{title}</Text>
      {subtitle && <Text style={[type.body, { color: colors.muted, marginTop: spacing.sm, textAlign: "center" }]}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  } as ViewStyle,
  btnText: { fontSize: 15, fontWeight: "600", letterSpacing: 0.3 } as TextStyle,
  input: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 15,
    color: colors.onSurface,
    backgroundColor: colors.surface,
    fontFamily: "System",
  },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  } as ViewStyle,
});
