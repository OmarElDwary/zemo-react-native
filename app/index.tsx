import { useEffect } from "react";
import { StyleSheet, View, Text, Pressable, Platform, Dimensions } from "react-native";
import { router, Redirect } from "expo-router";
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
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";

const { width } = Dimensions.get("window");

export default function IntroScreen() {
  const { isLoggedIn, isLoading } = useUser();
  const insets = useSafeAreaInsets();

  const bar1 = useSharedValue(0);
  const bar2 = useSharedValue(0);
  const bar3 = useSharedValue(0);
  const nameReveal = useSharedValue(0);
  const descReveal = useSharedValue(0);
  const ctaReveal = useSharedValue(0);

  useEffect(() => {
    bar1.value = withDelay(200, withSpring(1, { damping: 14, stiffness: 90 }));
    bar2.value = withDelay(350, withSpring(1, { damping: 14, stiffness: 90 }));
    bar3.value = withDelay(500, withSpring(1, { damping: 14, stiffness: 90 }));
    nameReveal.value = withDelay(700, withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }));
    descReveal.value = withDelay(1000, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    ctaReveal.value = withDelay(1300, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
  }, []);

  const bar1Style = useAnimatedStyle(() => ({
    transform: [{ scaleY: bar1.value }],
    opacity: bar1.value,
  }));
  const bar2Style = useAnimatedStyle(() => ({
    transform: [{ scaleY: bar2.value }],
    opacity: bar2.value,
  }));
  const bar3Style = useAnimatedStyle(() => ({
    transform: [{ scaleY: bar3.value }],
    opacity: bar3.value,
  }));

  const nameStyle = useAnimatedStyle(() => ({
    opacity: nameReveal.value,
    transform: [{ translateX: interpolate(nameReveal.value, [0, 1], [-20, 0]) }],
  }));

  const descStyle = useAnimatedStyle(() => ({
    opacity: descReveal.value,
    transform: [{ translateY: interpolate(descReveal.value, [0, 1], [10, 0]) }],
  }));

  const ctaStyle = useAnimatedStyle(() => ({
    opacity: ctaReveal.value,
    transform: [{ translateY: interpolate(ctaReveal.value, [0, 1], [16, 0]) }],
  }));

  const handleContinue = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/(tabs)");
  };

  if (isLoading) return null;
  if (!isLoggedIn) return <Redirect href="/(tabs)" />;

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.bgAccent} />

      <View
        style={[
          styles.content,
          {
            paddingTop: (insets.top || webTopInset) + 60,
            paddingBottom: (insets.bottom || webBottomInset) + 32,
          },
        ]}
      >
        <View style={styles.topArea}>
          <View style={styles.barsRow}>
            <Animated.View style={[styles.bar, styles.barTall, bar1Style]} />
            <Animated.View style={[styles.bar, styles.barMed, bar2Style]} />
            <Animated.View style={[styles.bar, styles.barShort, bar3Style]} />
          </View>

          <Animated.View style={nameStyle}>
            <Text style={styles.brandName}>ZEMO</Text>
          </Animated.View>

          <Animated.View style={descStyle}>
            <Text style={styles.desc}>
              The smarter way to{"\n"}coordinate group trips
            </Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.bottomArea, ctaStyle]}>
          <View style={styles.features}>
            <FeatureRow icon="map-pin" label="Multi-stop routes" />
            <FeatureRow icon="users" label="Role-based access" />
            <FeatureRow icon="navigation" label="Driver coordination" />
          </View>

          <Pressable
            onPress={handleContinue}
            style={({ pressed }) => [
              styles.ctaBtn,
              pressed && styles.ctaPressed,
            ]}
          >
            <Text style={styles.ctaLabel}>Get Started</Text>
            <Feather name="arrow-right" size={18} color={Colors.black} />
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

function FeatureRow({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Feather name={icon as any} size={16} color={Colors.primary} />
      </View>
      <Text style={styles.featureLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  bgAccent: {
    position: "absolute",
    top: -width * 0.6,
    right: -width * 0.3,
    width: width * 1.2,
    height: width * 1.2,
    borderRadius: width * 0.6,
    backgroundColor: "rgba(255, 107, 53, 0.06)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: "space-between",
  },
  topArea: {
    gap: 28,
  },
  barsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    marginBottom: 12,
  },
  bar: {
    width: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  barTall: {
    height: 40,
  },
  barMed: {
    height: 28,
    backgroundColor: Colors.accent,
  },
  barShort: {
    height: 18,
    backgroundColor: Colors.primary,
    opacity: 0.5,
  },
  brandName: {
    fontSize: 56,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    letterSpacing: 8,
  },
  desc: {
    fontSize: 18,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    lineHeight: 28,
  },
  bottomArea: {
    gap: 32,
  },
  features: {
    gap: 14,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureLabel: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    color: Colors.textSecondary,
  },
  ctaBtn: {
    backgroundColor: Colors.primary,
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
  ctaLabel: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
});
