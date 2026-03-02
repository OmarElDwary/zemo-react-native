import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import Colors from "@/constants/colors";

const RECENT_PICKUP_HUBS = [
  { id: "1", name: "North Factory - Gate 1", address: "12th Industrial Zone, 6th of October" },
  { id: "2", name: "Zemo University Hub", address: "Main Entrance, Campus East" },
  { id: "3", name: "Headquarters Office", address: "Smart Village, Building B4" },
];

export default function JoinTripPickupScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const params = useLocalSearchParams<{
    tripId: string;
    tripName: string;
    pickupHub: string;
    dropoffHub: string;
  }>();

  const [pickup, setPickup] = useState("");

  const [pickupError, setPickupError] = useState("");

  const handleNext = () => {
    if (!pickup.trim()) {
      setPickupError("Please enter a pickup location");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setPickupError("");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/join-trip-dropoff",
      params: {
        tripId: params.tripId,
        tripName: params.tripName,
        pickupHub: params.pickupHub,
        dropoffHub: params.dropoffHub,
        pickup: pickup.trim(),
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: (insets.top || webTopInset) + 12 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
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
          <Text style={styles.topTitle}>Your Pickup</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.stepContent}>
          <View style={styles.stepHeader}>
            <Text style={styles.stepTitle}>Where to pick you up?</Text>
            <Text style={styles.stepSubtitle}>
              Set your pickup point so the driver knows where to find you.
            </Text>
          </View>

          <View style={styles.hubSearchWrap}>
            <View style={[styles.hubSearchDot, { backgroundColor: Colors.success }]} />
            <TextInput
              style={styles.hubSearchInput}
              placeholder="Search for pickup location..."
              placeholderTextColor={Colors.textMuted}
              value={pickup}
              onChangeText={(t) => {
                setPickup(t);
                if (pickupError) setPickupError("");
              }}
            />
            {pickup.length > 0 && (
              <Pressable onPress={() => setPickup("")} hitSlop={8}>
                <Feather name="x" size={16} color={Colors.textMuted} />
              </Pressable>
            )}
          </View>

          {pickupError ? (
            <Text style={styles.errorText}>{pickupError}</Text>
          ) : null}

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              Alert.alert("Map Selection Coming Soon", "Map selection feature will be available in a future update.", [{ text: "OK" }]);
            }}
            style={({ pressed }) => [styles.pinOnMapCard, pressed && { opacity: 0.8 }]}
          >
            <MaterialIcons name="my-location" size={28} color={Colors.primary} />
            <Text style={styles.pinOnMapText}>PIN ON MAP</Text>
          </Pressable>

          <View style={styles.recentHubsSection}>
            <Text style={styles.recentHubsLabel}>RECENTLY USED LOCATIONS</Text>
            <View style={styles.recentHubsList}>
              {RECENT_PICKUP_HUBS.map((hub) => {
                const isSelected = pickup === hub.name;
                return (
                  <Pressable
                    key={hub.id}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setPickup(hub.name);
                      if (pickupError) setPickupError("");
                    }}
                    style={[styles.recentHubCard, isSelected && styles.recentHubCardActive]}
                  >
                    <View style={[styles.recentHubIcon, isSelected && styles.recentHubIconActive]}>
                      <Feather name="map-pin" size={18} color={isSelected ? Colors.black : Colors.primary} />
                    </View>
                    <View style={styles.recentHubInfo}>
                      <Text style={styles.recentHubName}>{hub.name}</Text>
                      <Text style={styles.recentHubAddress}>{hub.address}</Text>
                    </View>
                    {isSelected && <Feather name="check" size={18} color={Colors.primary} />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: (insets.bottom || webBottomInset) + 12 }]}>
        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.nextBtn,
            pressed && styles.nextBtnPressed,
          ]}
        >
          <Text style={styles.nextBtnText}>Next</Text>
          <Feather name="arrow-right" size={18} color={Colors.black} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  backBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surface, alignItems: "center", justifyContent: "center" },
  topTitle: { fontSize: 20, fontFamily: "Outfit_600SemiBold", color: Colors.text },
  stepContent: { gap: 24 },
  stepHeader: { gap: 6, marginBottom: 4 },
  stepTitle: { fontSize: 26, fontFamily: "Outfit_700Bold", color: Colors.text },
  stepSubtitle: { fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.textMuted, lineHeight: 22 },
  hubSearchWrap: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 16, height: 56, gap: 12, borderWidth: 1, borderColor: Colors.border },
  hubSearchDot: { width: 12, height: 12, borderRadius: 6 },
  hubSearchInput: { flex: 1, fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.text, outlineStyle: "none" as any },
  pinOnMapCard: { backgroundColor: Colors.surface, borderRadius: 16, paddingVertical: 32, alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1, borderColor: Colors.border, borderStyle: "dashed" },
  pinOnMapText: { fontSize: 12, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.5 },
  recentHubsSection: { gap: 12 },
  recentHubsLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.2, marginLeft: 2 },
  recentHubsList: { gap: 10 },
  recentHubCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 14, borderWidth: 1.5, borderColor: "transparent" },
  recentHubCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.04)" },
  recentHubIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center" },
  recentHubIconActive: { backgroundColor: Colors.primary },
  recentHubInfo: { flex: 1, gap: 3 },
  recentHubName: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.text },
  recentHubAddress: { fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border },
  nextBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 17, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  nextBtnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.black },
  errorText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.error, marginTop: -12 },
});
