import { useEffect, useRef } from "react";
import { StyleSheet, View, Text, Pressable, Platform } from "react-native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

export default function IntroScreen() {
  const insets = useSafeAreaInsets();

  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.6);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslateY = useSharedValue(20);
  const buttonOpacity = useSharedValue(0);
  const buttonTranslateY = useSharedValue(30);
  const lineWidth = useSharedValue(0);
  const accentGlow = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withDelay(
      300,
      withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) })
    );
    logoScale.value = withDelay(
      300,
      withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.2)) })
    );

    lineWidth.value = withDelay(
      800,
      withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) })
    );

    taglineOpacity.value = withDelay(
      1100,
      withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) })
    );
    taglineTranslateY.value = withDelay(
      1100,
      withTiming(0, { duration: 600, easing: Easing.out(Easing.cubic) })
    );

    buttonOpacity.value = withDelay(
      1500,
      withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) })
    );
    buttonTranslateY.value = withDelay(
      1500,
      withTiming(0, { duration: 600, easing: Easing.out(Easing.cubic) })
    );

    accentGlow.value = withDelay(
      600,
      withTiming(1, { duration: 1200, easing: Easing.out(Easing.cubic) })
    );
  }, []);

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const lineAnimStyle = useAnimatedStyle(() => ({
    width: interpolate(lineWidth.value, [0, 1], [0, 80]),
    opacity: lineWidth.value,
  }));

  const taglineAnimStyle = useAnimatedStyle(() => ({
    opacity: taglineOpacity.value,
    transform: [{ translateY: taglineTranslateY.value }],
  }));

  const buttonAnimStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ translateY: buttonTranslateY.value }],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(accentGlow.value, [0, 1], [0, 0.15]),
    transform: [{ scale: interpolate(accentGlow.value, [0, 1], [0.5, 1]) }],
  }));

  const handleGetStarted = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/login");
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={["#0B1120", "#0F172A", "#0B1120"]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <Animated.View style={[styles.glowOrb, glowAnimStyle]} />

      <View
        style={[
          styles.content,
          {
            paddingTop: (insets.top || webTopInset) + 60,
            paddingBottom: (insets.bottom || webBottomInset) + 40,
          },
        ]}
      >
        <View style={styles.topSection}>
          <Animated.View style={[styles.logoContainer, logoAnimStyle]}>
            <View style={styles.logoIcon}>
              <Ionicons name="navigate" size={32} color={Colors.primary} />
            </View>
            <Text style={styles.logoText}>Zemo</Text>
          </Animated.View>

          <Animated.View style={[styles.dividerLine, lineAnimStyle]} />

          <Animated.View style={taglineAnimStyle}>
            <Text style={styles.tagline}>Organize trips.</Text>
            <Text style={styles.tagline}>Coordinate drivers.</Text>
            <Text style={styles.taglineAccent}>Move together.</Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.bottomSection, buttonAnimStyle]}>
          <Pressable
            onPress={handleGetStarted}
            style={({ pressed }) => [
              styles.getStartedButton,
              pressed && styles.getStartedButtonPressed,
            ]}
          >
            <LinearGradient
              colors={[Colors.primary, Colors.accent]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.buttonGradient}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.white} />
            </LinearGradient>
          </Pressable>

          <Text style={styles.versionText}>v1.0</Text>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  topSection: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
  },
  logoContainer: {
    alignItems: "center",
    gap: 16,
  },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(14, 165, 233, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontSize: 48,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    letterSpacing: 4,
  },
  dividerLine: {
    height: 2,
    backgroundColor: Colors.primary,
    borderRadius: 1,
  },
  tagline: {
    fontSize: 18,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 28,
  },
  taglineAccent: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.accent,
    textAlign: "center",
    lineHeight: 28,
  },
  glowOrb: {
    position: "absolute",
    top: "30%",
    left: "50%",
    marginLeft: -150,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Colors.primary,
  },
  bottomSection: {
    width: "100%",
    alignItems: "center",
    gap: 16,
  },
  getStartedButton: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
  },
  getStartedButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  buttonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    paddingHorizontal: 32,
    gap: 10,
  },
  getStartedText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.white,
  },
  versionText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
});
