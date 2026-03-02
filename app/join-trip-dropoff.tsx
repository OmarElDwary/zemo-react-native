import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { apiRequest } from "@/lib/query-client";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";

const RECENT_DROPOFF_HUBS = [
  { id: "1", name: "Maadi Residential", address: "Street 9, Maadi, Cairo" },
  { id: "2", name: "New Cairo Hub", address: "5th Settlement, Near AUC" },
  { id: "3", name: "Heliopolis Square", address: "Korba, Heliopolis" },
];

export default function JoinTripDropoffScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;
  const { phone, firstName, lastName } = useUser();

  const params = useLocalSearchParams<{
    tripId: string;
    tripName: string;
    pickupHub: string;
    dropoffHub: string;
    pickup: string;
  }>();

  const [dropoff, setDropoff] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!dropoff.trim()) {
      setSubmitError("Please enter a drop-off location");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setIsSubmitting(true);
    setSubmitError("");
    try {
      await apiRequest("POST", `/api/trips/${params.tripId}/join-request`, {
        requesterPhone: phone,
        requesterName: `${firstName} ${lastName}`.trim(),
        pickup: params.pickup,
        dropoff: dropoff.trim(),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSubmitted(true);
    } catch (err: any) {
      setSubmitError(err.message || "Failed to send join request. Please try again.");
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
              <Text style={styles.successInfoValue}>{params.tripName}</Text>
            </View>
            <View style={styles.successDivider} />
            <View style={styles.successInfoRow}>
              <Feather name="map-pin" size={16} color={Colors.success} />
              <Text style={styles.successInfoLabel}>Pickup</Text>
              <Text style={styles.successInfoValue}>{params.pickup}</Text>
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
              router.navigate("/");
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
          <Text style={styles.topTitle}>Your Drop-off</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={styles.stepContent}>
          <View style={styles.stepHeader}>
            <Text style={styles.stepTitle}>Where to drop you off?</Text>
            <Text style={styles.stepSubtitle}>
              Set your drop-off point so the driver knows your destination.
            </Text>
          </View>

          <View style={styles.hubSearchWrap}>
            <View style={[styles.hubSearchDot, { backgroundColor: Colors.primary }]} />
            <TextInput
              style={styles.hubSearchInput}
              placeholder="Search for drop-off location..."
              placeholderTextColor={Colors.textMuted}
              value={dropoff}
              onChangeText={(t) => {
                setDropoff(t);
                if (submitError) setSubmitError("");
              }}
            />
            {dropoff.length > 0 && (
              <Pressable onPress={() => setDropoff("")} hitSlop={8}>
                <Feather name="x" size={16} color={Colors.textMuted} />
              </Pressable>
            )}
          </View>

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
              {RECENT_DROPOFF_HUBS.map((hub) => {
                const isSelected = dropoff === hub.name;
                return (
                  <Pressable
                    key={hub.id}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setDropoff(hub.name);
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

        {submitError ? (
          <Text style={styles.submitErrorText}>{submitError}</Text>
        ) : null}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: (insets.bottom || webBottomInset) + 12 }]}>
        <View style={styles.bottomSummary}>
          <View style={styles.bottomSummaryRow}>
            <View style={[styles.bottomSummaryDot, { backgroundColor: Colors.success }]} />
            <Text style={styles.bottomSummaryText} numberOfLines={1}>{params.pickup}</Text>
          </View>
          <Feather name="arrow-right" size={14} color={Colors.textMuted} />
          <View style={styles.bottomSummaryRow}>
            <View style={[styles.bottomSummaryDot, { backgroundColor: Colors.primary }]} />
            <Text style={styles.bottomSummaryText} numberOfLines={1}>{dropoff || "..."}</Text>
          </View>
        </View>
        <Pressable
          onPress={handleSubmit}
          disabled={isSubmitting}
          style={({ pressed }) => [
            styles.submitBtn,
            pressed && styles.submitBtnPressed,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={Colors.black} />
          ) : (
            <>
              <Text style={styles.submitBtnText}>Send Join Request</Text>
              <Feather name="send" size={16} color={Colors.black} />
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 140 },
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
  submitErrorText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.error, textAlign: "center", marginTop: 12 },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: Colors.background, borderTopWidth: 1, borderTopColor: Colors.border, gap: 10 },
  bottomSummary: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.surface, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  bottomSummaryRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  bottomSummaryDot: { width: 8, height: 8, borderRadius: 4 },
  bottomSummaryText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.textSecondary, flex: 1 },
  submitBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 17, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  submitBtnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.black },
  successScreen: { flex: 1, alignItems: "center", paddingHorizontal: 24, gap: 12 },
  successIconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.warning, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  successTitle: { fontSize: 28, fontFamily: "Outfit_700Bold", color: Colors.text },
  successSubtitle: { fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.textMuted, textAlign: "center", lineHeight: 22 },
  successInfoCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 20, width: "100%", marginTop: 16, gap: 0 },
  successInfoRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  successInfoLabel: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.textMuted, width: 60 },
  successInfoValue: { flex: 1, fontSize: 15, fontFamily: "Outfit_500Medium", color: Colors.text },
  successDivider: { height: 1, backgroundColor: Colors.border },
  pendingBadge: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(255, 186, 8, 0.12)", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, marginTop: 8 },
  pendingBadgeText: { fontSize: 14, fontFamily: "Outfit_500Medium", color: Colors.warning },
  doneBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 17, paddingHorizontal: 60, marginTop: 20 },
  doneBtnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  doneBtnText: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.black },
});
