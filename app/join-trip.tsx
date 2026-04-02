import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { apiRequest } from "@/lib/query-client";
import Colors from "@/constants/colors";

interface TripInfo {
  id: string;
  name: string;
  type: string;
  pickupHub: string;
  dropoffHub: string;
  scheduleType: string;
  scheduleDate: string;
  scheduleTime: string;
  organizerName: string;
  riders: number;
  seats: number;
}

export default function JoinTripScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const [joinCode, setJoinCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [tripInfo, setTripInfo] = useState<TripInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLookup = async () => {
  const code = joinCode.trim().toUpperCase();
  if (!code) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    return;
  }

  setCodeError("");
  setIsLoading(true);

  // TEMP MOCK FOR TESTING - remove when backend is ready
  if (code === "TEST01") {
    const mockTrip: TripInfo = {
      id: "mock-trip-1",
      name: "Test Join Trip - Nasr City to Smart Village",
      type: "one-way",
      pickupHub: "Nasr City Hub",
      dropoffHub: "Smart Village Tech Park",
      scheduleType: "scheduled",
      scheduleDate: "2026-04-02",
      scheduleTime: "08:00 AM",
      organizerName: "Alex Morgan",
      riders: 2,
      seats: 14,
    };
    setTripInfo(mockTrip);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setIsLoading(false);
    return;
  }

  // Original API call below (comment out if you want mock only)
  try {
    const res = await apiRequest("GET", `/api/trips/lookup?code=${encodeURIComponent(code)}`);
    const data = await res.json();
    setTripInfo(data);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (err: any) {
    setCodeError(err.message || "Failed to find trip. Please check the code.");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } finally {
    setIsLoading(false);
  }
};

  const handleJoin = () => {
    if (!tripInfo) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/join-trip-pickup",
      params: {
        tripId: tripInfo.id,
        tripName: tripInfo.name,
        pickupHub: tripInfo.pickupHub,
        dropoffHub: tripInfo.dropoffHub,
      },
    });
  };

  const scheduleText = tripInfo
    ? tripInfo.scheduleType === "now"
      ? "Starting now"
      : tripInfo.scheduleType === "scheduled"
        ? `${tripInfo.scheduleDate || "Date TBD"} at ${tripInfo.scheduleTime || "Time TBD"}`
        : tripInfo.scheduleType === "recurring"
          ? `Recurring at ${tripInfo.scheduleTime || "Time TBD"}`
          : "Draft"
    : "";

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
          <Text style={styles.topTitle}>Join Trip</Text>
          <View style={{ width: 44 }} />
        </View>

        {!tripInfo ? (
          <View style={styles.codeSection}>
            <View style={styles.codeIconWrap}>
              <Feather name="log-in" size={32} color={Colors.primary} />
            </View>
            <Text style={styles.codeTitle}>Enter Trip Code</Text>
            <Text style={styles.codeSubtitle}>
              Ask the trip organizer for the join code to connect to their trip
            </Text>

            <View style={styles.codeInputWrap}>
              <TextInput
                style={styles.codeInput}
                placeholder="TRIP-XXXXX"
                placeholderTextColor={Colors.textMuted}
                value={joinCode}
                onChangeText={(t) => {
                  setJoinCode(t.toUpperCase());
                  if (codeError) setCodeError("");
                }}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </View>

            {codeError ? (
              <Text style={styles.errorText}>{codeError}</Text>
            ) : null}

            <Pressable
              onPress={handleLookup}
              disabled={isLoading}
              style={({ pressed }) => [
                styles.lookupBtn,
                pressed && styles.lookupBtnPressed,
                isLoading && styles.lookupBtnDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <Text style={styles.lookupBtnText}>Find Trip</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <View style={styles.tripFoundSection}>
            <View style={styles.tripCard}>
              <View style={styles.tripCardHeader}>
                <View style={styles.foundBadge}>
                  <Feather name="check-circle" size={14} color={Colors.success} />
                  <Text style={styles.foundBadgeText}>Trip Found</Text>
                </View>
              </View>

              <Text style={styles.tripCardTitle}>{tripInfo.name}</Text>

              <View style={styles.tripDetailRows}>
                {scheduleText ? (
                  <View style={styles.tripDetailRow}>
                    <Feather name="calendar" size={14} color={Colors.textMuted} />
                    <Text style={styles.tripDetailText}>{scheduleText}</Text>
                  </View>
                ) : null}
                <View style={styles.tripDetailRow}>
                  <Feather name="user" size={14} color={Colors.textMuted} />
                  <Text style={styles.tripDetailText}>
                    Organized by {tripInfo.organizerName}
                  </Text>
                </View>
                <View style={styles.tripDetailRow}>
                  <Feather name="users" size={14} color={Colors.textMuted} />
                  <Text style={styles.tripDetailText}>
                    {tripInfo.riders} riders joined ({tripInfo.seats} seats
                    available)
                  </Text>
                </View>
              </View>

              <View style={styles.tripRoute}>
                <View style={styles.tripRouteItem}>
                  <View
                    style={[
                      styles.tripRouteDot,
                      { backgroundColor: Colors.success },
                    ]}
                  />
                  <View>
                    <Text style={styles.tripRouteLabel}>From</Text>
                    <Text style={styles.tripRouteName}>
                      {tripInfo.pickupHub}
                    </Text>
                  </View>
                </View>
                <View style={styles.tripRouteLine} />
                <View style={styles.tripRouteItem}>
                  <View
                    style={[
                      styles.tripRouteDot,
                      { backgroundColor: Colors.primary },
                    ]}
                  />
                  <View>
                    <Text style={styles.tripRouteLabel}>To</Text>
                    <Text style={styles.tripRouteName}>
                      {tripInfo.dropoffHub}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTripInfo(null);
                setJoinCode("");
              }}
              style={styles.differentTripBtn}
            >
              <Feather name="search" size={16} color={Colors.textSecondary} />
              <Text style={styles.differentTripText}>Search different trip</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {tripInfo && (
        <View style={[styles.bottomBar, { paddingBottom: (insets.bottom || webBottomInset) + 12 }]}>
          <Pressable
            onPress={handleJoin}
            style={({ pressed }) => [
              styles.joinBtn,
              pressed && styles.joinBtnPressed,
            ]}
          >
            <Feather name="log-in" size={18} color={Colors.black} />
            <Text style={styles.joinBtnText}>Join This Trip</Text>
          </Pressable>
        </View>
      )}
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
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 20,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  codeSection: {
    alignItems: "center",
    gap: 12,
    marginTop: 40,
  },
  codeIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  codeTitle: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  codeSubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 21,
    paddingHorizontal: 16,
  },
  codeInputWrap: {
    width: "100%",
    marginTop: 20,
  },
  codeInput: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingHorizontal: 20,
    height: 60,
    fontSize: 20,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    textAlign: "center",
    letterSpacing: 3,
    outlineStyle: "none" as any,
  },
  errorText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.error,
  },
  lookupBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  lookupBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  lookupBtnDisabled: {
    opacity: 0.6,
  },
  lookupBtnText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  tripFoundSection: {
    gap: 16,
  },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 22,
    gap: 14,
  },
  tripCardHeader: {
    flexDirection: "row",
  },
  foundBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(74, 222, 128, 0.12)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  foundBadgeText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.success,
  },
  tripCardTitle: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  tripDetailRows: {
    gap: 8,
  },
  tripDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tripDetailText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  tripRoute: {
    backgroundColor: Colors.background,
    borderRadius: 14,
    padding: 16,
    gap: 4,
    marginTop: 4,
  },
  tripRouteItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  tripRouteDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  tripRouteLabel: {
    fontSize: 11,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  tripRouteName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  tripRouteLine: {
    width: 2,
    height: 16,
    backgroundColor: Colors.border,
    marginLeft: 4,
  },
  differentTripBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  differentTripText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.textSecondary,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  joinBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  joinBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  joinBtnText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
});
