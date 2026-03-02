import { useState, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  Keyboard,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";
import { apiRequest } from "@/lib/query-client";
import { useUser } from "@/contexts/UserContext";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login } = useUser();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const passwordRef = useRef<TextInput>(null);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const validatePhone = (value: string) => {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      setPhoneError("Phone number is required");
      return false;
    }
    if (digits.length < 8) {
      setPhoneError("Enter a valid phone number");
      return false;
    }
    setPhoneError("");
    return true;
  };

  const validatePassword = (value: string) => {
    if (!value.trim()) {
      setPasswordError("Password is required");
      return false;
    }
    if (value.length < 6) {
      setPasswordError("At least 6 characters");
      return false;
    }
    setPasswordError("");
    return true;
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    const isPhoneValid = validatePhone(phone);
    const isPasswordValid = validatePassword(password);
    if (!isPhoneValid || !isPasswordValid) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/login", {
        phone: phone.replace(/\D/g, ""),
        password,
      });
      const userData = await res.json();
      await login(userData.phone, userData.firstName || "", userData.lastName || "");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      let message = "Login failed. Please try again.";
      try {
        const raw = err?.message?.includes(": ")
          ? err.message.split(": ").slice(1).join(": ")
          : err?.message;
        const parsed = JSON.parse(raw);
        if (parsed?.error) message = parsed.error;
      } catch {
        if (err?.message) message = err.message;
      }
      Alert.alert("Login Error", message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: (insets.top || webTopInset) + 12,
            paddingBottom: (insets.bottom || webBottomInset) + 20,
          },
        ]}
        bottomOffset={60}
      >
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.backBtn}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </Pressable>

        <View style={styles.header}>
          <Text style={styles.title}>Welcome{"\n"}back.</Text>
          <Text style={styles.subtitle}>Sign in to your account</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>PHONE NUMBER</Text>
            <View style={[styles.inputWrap, phoneError && styles.inputWrapError]}>
              <Feather
                name="phone"
                size={18}
                color={phoneError ? Colors.error : Colors.textMuted}
              />
              <TextInput
                style={styles.input}
                placeholder="+20 1XX XXX XXXX"
                placeholderTextColor={Colors.textMuted}
                value={phone}
                onChangeText={(v) => {
                  setPhone(v);
                  if (phoneError) validatePhone(v);
                }}
                keyboardType="phone-pad"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
            </View>
            {phoneError ? <Text style={styles.err}>{phoneError}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>PASSWORD</Text>
            <View style={[styles.inputWrap, passwordError && styles.inputWrapError]}>
              <Feather
                name="lock"
                size={18}
                color={passwordError ? Colors.error : Colors.textMuted}
              />
              <TextInput
                ref={passwordRef}
                style={styles.input}
                placeholder="Enter password"
                placeholderTextColor={Colors.textMuted}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (passwordError) validatePassword(v);
                }}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowPassword(!showPassword);
                }}
                hitSlop={10}
              >
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={18}
                  color={Colors.textMuted}
                />
              </Pressable>
            </View>
            {passwordError ? <Text style={styles.err}>{passwordError}</Text> : null}
          </View>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/forgot-password");
            }}
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotLabel}>Forgot password?</Text>
          </Pressable>

          <Pressable
            onPress={handleLogin}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.signInBtn,
              pressed && !isLoading && styles.signInPressed,
              isLoading && styles.signInDisabled,
            ]}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.black} size="small" />
            ) : (
              <>
                <Text style={styles.signInLabel}>Sign In</Text>
                <Feather name="arrow-right" size={18} color={Colors.black} />
              </>
            )}
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>New to Zemo?</Text>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/create-account");
            }}
          >
            <Text style={styles.createText}>Create account</Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  header: {
    gap: 10,
    marginBottom: 44,
  },
  title: {
    fontSize: 36,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    lineHeight: 44,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  form: {
    gap: 22,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.5,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  inputWrapError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
    outlineStyle: "none" as any,
  },
  err: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.error,
    marginLeft: 2,
  },
  forgotBtn: {
    alignSelf: "flex-end",
    marginTop: -8,
  },
  forgotLabel: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  signInBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  signInPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  signInDisabled: {
    opacity: 0.6,
  },
  signInLabel: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  footer: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: 6,
    paddingBottom: 16,
    paddingTop: 40,
  },
  footerText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  createText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.primary,
  },
});
