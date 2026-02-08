import { useEffect } from "react";
import { StyleSheet, View, Text, Pressable, Platform } from "react-native";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

export default function IntroScreen() {
  const insets = useSafeAreaInsets();

  const logoProgress = useSharedValue(0);
  const dotScale = useSharedValue(0);
  const textProgress = useSharedValue(0);
  const ctaProgress = useSharedValue(0);

  useEffect(() => {
    dotScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 100 }));
    logoProgress.value = withDelay(500, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
    textProgress.value = withDelay(900, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    ctaProgress.value = withDelay(1300, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
  }, []);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dotScale.value }],
    opacity: dotScale.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoProgress.value,
    transform: [{ translateY: interpolate(logoProgress.value, [0, 1], [30, 0]) }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textProgress.value,
    transform: [{ translateY: interpolate(textProgress.value, [0, 1], [20, 0]) }],
  }));

  const ctaStyle = useAnimatedStyle(() => ({
    opacity: ctaProgress.value,
    transform: [{ translateY: interpolate(ctaProgress.value, [0, 1], [20, 0]) }],
  }));

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/login");
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.bgPattern}>
        <View style={[styles.circle, styles.circle1]} />
        <View style={[styles.circle, styles.circle2]} />
        <View style={[styles.circle, styles.circle3]} />
      </View>

      <View
        style={[
          styles.content,
          {
            paddingTop: (insets.top || webTopInset) + 40,
            paddingBottom: (insets.bottom || webBottomInset) + 24,
          },
        ]}
      >
        <View style={styles.center}>
          <Animated.View style={[styles.dot, dotStyle]} />

          <Animated.View style={logoStyle}>
            <Text style={styles.brand}>zemo</Text>
          </Animated.View>

          <Animated.View style={textStyle}>
            <Text style={styles.headline}>Trip coordination,{"\n"}simplified.</Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.bottom, ctaStyle]}>
          <Pressable
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaPressed,
            ]}
          >
            <Text style={styles.ctaText}>Continue</Text>
            <Ionicons name="arrow-forward" size={18} color={Colors.white} />
          </Pressable>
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
  bgPattern: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  circle: {
    position: "absolute",
    borderRadius: 999,
  },
  circle1: {
    width: 400,
    height: 400,
    backgroundColor: "rgba(59, 130, 246, 0.06)",
    top: -100,
    right: -120,
  },
  circle2: {
    width: 300,
    height: 300,
    backgroundColor: "rgba(96, 165, 250, 0.05)",
    bottom: 100,
    left: -100,
  },
  circle3: {
    width: 200,
    height: 200,
    backgroundColor: "rgba(59, 130, 246, 0.04)",
    top: "45%",
    right: -40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 28,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
    marginBottom: 8,
  },
  brand: {
    fontSize: 52,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    letterSpacing: -1,
  },
  headline: {
    fontSize: 20,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 30,
  },
  bottom: {
    paddingBottom: 8,
  },
  ctaButton: {
    backgroundColor: Colors.text,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.white,
  },
});
