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

  const [joinCode, setJoinCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [tripInfo, setTripInfo] = useState<TripInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [pickup, setPickup] = useState("");
  const [dropoff, setDropoff] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const handleLookup = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setCodeError("Please enter a trip code");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (code.length < 5) {
      setCodeError("Invalid code format");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setCodeError("");
    setIsLoading(true);
    try {
      const res = await apiRequest("GET", `/api/trips/lookup?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      setTripInfo(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("404")) {
        setCodeError("No trip found with this code. Check with the organizer.");
      } else {
        setCodeError("Something went wrong. Try again.");
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitStops = async () => {
    if (!pickup.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!dropoff.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!tripInfo) return;

    setIsSubmitting(true);
    setSubmitError("");
    try {
      await apiRequest("POST", `/api/trips/${tripInfo.id}/join-request`, {
        requesterPhone: "01012345678",
        requesterName: "John Doe",
        pickup: pickup.trim(),
        dropoff: dropoff.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSubmitted(true);
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("409")) {
        setSubmitError("You already have a request for this trip.");
      } else {
        setSubmitError("Failed to submit. Try again.");
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View
          style={[
            styles.successScreen,
            { paddingTop: (insets.top || webTopInset) + 40 },
          ]}
        >
          <View style={styles.successIconWrap}>
            <Feather name="clock" size={40} color={Colors.black} />
          </View>
          <Text style={styles.successTitle}>Request Sent</Text>
          <Text style={styles.successSubtitle}>
            Your join request has been sent to the trip organizer. You'll be
            notified once they accept your request.
          </Text>

          <View style={styles.successInfoCard}>
            <View style={styles.successInfoRow}>
              <Feather name="navigation" size={16} color={Colors.primary} />
              <Text style={styles.successInfoLabel}>Trip</Text>
              <Text style={styles.successInfoValue}>{tripInfo?.name}</Text>
            </View>
            <View style={styles.successDivider} />
            <View style={styles.successInfoRow}>
              <Feather name="map-pin" size={16} color={Colors.success} />
              <Text style={styles.successInfoLabel}>Pickup</Text>
              <Text style={styles.successInfoValue}>{pickup}</Text>
            </View>
            <View style={styles.successDivider} />
            <View style={styles.successInfoRow}>
              <Feather name="map-pin" size={16} color={Colors.primary} />
              <Text style={styles.successInfoLabel}>Drop-off</Text>
              <Text style={styles.successInfoValue}>{dropoff}</Text>
            </View>
          </View>

          <View style={styles.pendingBadge}>
            <Feather name="clock" size={14} color={Colors.warning} />
            <Text style={styles.pendingBadgeText}>Waiting for organizer approval</Text>
          </View>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            style={({ pressed }) => [
              styles.doneBtn,
              pressed && styles.doneBtnPressed,
            ]}
          >
            <Text style={styles.doneBtnText}>Done</Text>
          </Pressable>
        </View>
      </View>
    );
  }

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

            <View style={styles.stopsSection}>
              <Text style={styles.stopsTitle}>Your Stops</Text>
              <Text style={styles.stopsSubtitle}>
                Enter where you'd like to be picked up and dropped off
              </Text>

              <View style={styles.stopField}>
                <Text style={styles.stopFieldLabel}>PICKUP LOCATION</Text>
                <View style={styles.stopInputWrap}>
                  <View
                    style={[
                      styles.stopDot,
                      { backgroundColor: Colors.success },
                    ]}
                  />
                  <TextInput
                    style={styles.stopInput}
                    placeholder="Your pickup address"
                    placeholderTextColor={Colors.textMuted}
                    value={pickup}
                    onChangeText={setPickup}
                  />
                  <Feather name="map-pin" size={16} color={Colors.textMuted} />
                </View>
              </View>

              <View style={styles.stopField}>
                <Text style={styles.stopFieldLabel}>DROP-OFF LOCATION</Text>
                <View style={styles.stopInputWrap}>
                  <View
                    style={[
                      styles.stopDot,
                      { backgroundColor: Colors.primary },
                    ]}
                  />
                  <TextInput
                    style={styles.stopInput}
                    placeholder="Your drop-off address"
                    placeholderTextColor={Colors.textMuted}
                    value={dropoff}
                    onChangeText={setDropoff}
                  />
                  <Feather name="map-pin" size={16} color={Colors.textMuted} />
                </View>
              </View>

              <View style={styles.phoneAutoRow}>
                <Feather name="phone" size={14} color={Colors.textMuted} />
                <Text style={styles.phoneAutoText}>
                  Your phone number will be shared automatically from your
                  account
                </Text>
              </View>
            </View>

            {submitError ? (
              <Text style={styles.submitErrorText}>{submitError}</Text>
            ) : null}

            <Pressable
              onPress={handleSubmitStops}
              disabled={!pickup.trim() || !dropoff.trim() || isSubmitting}
              style={({ pressed }) => [
                styles.submitBtn,
                pressed && styles.submitBtnPressed,
                (!pickup.trim() || !dropoff.trim()) && styles.submitBtnDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={Colors.black} />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Send Join Request</Text>
                  <Feather name="arrow-right" size={18} color={Colors.black} />
                </>
              )}
            </Pressable>
          </View>
        )}
      </ScrollView>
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
    paddingBottom: 30,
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
    gap: 24,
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
  stopsSection: {
    gap: 14,
  },
  stopsTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  stopsSubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginTop: -6,
  },
  stopField: {
    gap: 6,
  },
  stopFieldLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.2,
    marginLeft: 2,
  },
  stopInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
  },
  stopDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  stopInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
    outlineStyle: "none" as any,
  },
  phoneAutoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 107, 53, 0.06)",
    borderRadius: 10,
    padding: 12,
  },
  phoneAutoText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    lineHeight: 18,
  },
  submitErrorText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.error,
    textAlign: "center",
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  submitBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  submitBtnDisabled: {
    opacity: 0.4,
  },
  submitBtnText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  successScreen: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  successIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.warning,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  successSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  successInfoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    width: "100%",
    marginTop: 16,
    gap: 0,
  },
  successInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  successInfoLabel: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
    width: 60,
  },
  successInfoValue: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  successDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  pendingBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 186, 8, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  pendingBadgeText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.warning,
  },
  doneBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    paddingHorizontal: 60,
    marginTop: 20,
  },
  doneBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  doneBtnText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
});
