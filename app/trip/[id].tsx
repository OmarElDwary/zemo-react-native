import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  Share,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/query-client";
import Colors from "@/constants/colors";

interface JoinRequest {
  id: string;
  tripId: string;
  requesterPhone: string;
  requesterName: string;
  pickup: string;
  dropoff: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: string;
}

interface TripDetail {
  id: string;
  name: string;
  type: string;
  pickupHub: string;
  dropoffHub: string;
  stopPoints: Array<{
    id: string;
    name: string;
    type: string;
    order: number;
  }>;
  vehicles: Array<{
    id: string;
    name: string;
    seats: number;
  }>;
  driverAssignments: Array<{
    id: string;
    driverPhone: string;
    driverFirstName: string;
    driverLastName: string;
    vehicleId: string;
    segmentFrom: string;
    segmentTo: string;
  }>;
  scheduleType: string;
  scheduleDate: string;
  scheduleTime: string;
  endTime: string;
  joinCode: string;
  organizerPhone: string;
  organizerName: string;
  createdAt: string;
  joinRequests: JoinRequest[];
}

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const { data: trip, isLoading } = useQuery<TripDetail>({
    queryKey: ["/api/trips", id],
  });

  const acceptMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("POST", `/api/join-requests/${requestId}/accept`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("POST", `/api/join-requests/${requestId}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const handleShare = async () => {
    if (!trip) return;
    try {
      await Share.share({
        message: `Join my trip "${trip.name}" on Zemo! Use code: ${trip.joinCode}`,
      });
    } catch {}
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingCenter]}>
        <StatusBar style="light" />
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!trip) {
    return (
      <View style={[styles.container, styles.loadingCenter]}>
        <StatusBar style="light" />
        <Feather name="alert-circle" size={40} color={Colors.textMuted} />
        <Text style={styles.emptyText}>Trip not found</Text>
        <Pressable
          onPress={() => router.back()}
          style={styles.emptyBtn}
        >
          <Text style={styles.emptyBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const pendingRequests = trip.joinRequests.filter((r) => r.status === "pending");
  const acceptedRequests = trip.joinRequests.filter((r) => r.status === "accepted");
  const rejectedRequests = trip.joinRequests.filter((r) => r.status === "rejected");
  const totalSeats = trip.vehicles.reduce((sum, v) => sum + v.seats, 0);

  const scheduleText =
    trip.scheduleType === "now"
      ? "Starting now"
      : trip.scheduleType === "scheduled"
        ? `${trip.scheduleDate || "Date TBD"} at ${trip.scheduleTime || "Time TBD"}`
        : trip.scheduleType === "recurring"
          ? `Recurring at ${trip.scheduleTime || "Time TBD"}`
          : "Draft";

  const routeStops = [
    { name: trip.pickupHub, type: "start" },
    ...trip.stopPoints.sort((a, b) => a.order - b.order).map((s) => ({ name: s.name, type: s.type })),
    { name: trip.dropoffHub, type: "end" },
  ];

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
          <View style={styles.topActions}>
            <Pressable
              onPress={handleShare}
              style={styles.topActionBtn}
            >
              <Feather name="share" size={18} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <View style={styles.tripHeader}>
          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, { backgroundColor: "rgba(255, 107, 53, 0.15)" }]}>
              <View style={[styles.statusDotSmall, { backgroundColor: Colors.primary }]} />
              <Text style={[styles.statusText, { color: Colors.primary }]}>
                {trip.scheduleType === "now" ? "Active" : trip.scheduleType === "draft" ? "Draft" : "Scheduled"}
              </Text>
            </View>
            <View style={[styles.typeBadge]}>
              <Feather name={trip.type === "round-trip" ? "repeat" : "arrow-right"} size={12} color={Colors.textMuted} />
              <Text style={styles.typeText}>{trip.type === "round-trip" ? "Round Trip" : "One-Way"}</Text>
            </View>
          </View>
          <Text style={styles.tripTitle}>{trip.name}</Text>
          <View style={styles.tripMeta}>
            <View style={styles.metaItem}>
              <Feather name="calendar" size={14} color={Colors.textMuted} />
              <Text style={styles.metaText}>{scheduleText}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="user" size={14} color={Colors.textMuted} />
              <Text style={styles.metaText}>by {trip.organizerName}</Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryCards}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{routeStops.length}</Text>
            <Text style={styles.summaryLabel}>Stops</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{acceptedRequests.length}</Text>
            <Text style={styles.summaryLabel}>Riders</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{totalSeats}</Text>
            <Text style={styles.summaryLabel}>Seats</Text>
          </View>
        </View>

        <View style={styles.joinCodeSection}>
          <View style={styles.joinCodeCard}>
            <View style={styles.joinCodeLeft}>
              <Text style={styles.joinCodeLabel}>JOIN CODE</Text>
              <Text style={styles.joinCodeValue}>{trip.joinCode}</Text>
            </View>
            <Pressable
              onPress={handleShare}
              style={({ pressed }) => [styles.shareBtn, pressed && styles.btnPressed]}
            >
              <Feather name="share-2" size={16} color={Colors.primary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route</Text>
          <View style={styles.routeCard}>
            {routeStops.map((stop, i) => (
              <View key={i}>
                <View style={styles.routeStop}>
                  <View style={styles.routeIndicator}>
                    <View
                      style={[
                        styles.routeDot,
                        i === 0 && styles.routeDotStart,
                        i === routeStops.length - 1 && styles.routeDotEnd,
                      ]}
                    />
                  </View>
                  <View style={styles.routeInfo}>
                    <Text style={styles.routeName}>{stop.name}</Text>
                    <Text style={styles.routeType}>
                      {i === 0 ? "Pickup Hub" : i === routeStops.length - 1 ? "Drop-off Hub" : stop.type === "rest" ? "Rest Stop" : stop.type === "pickup" ? "Pickup Stop" : "Drop-off Stop"}
                    </Text>
                  </View>
                </View>
                {i < routeStops.length - 1 && (
                  <View style={styles.routeLineWrap}>
                    <View style={styles.routeLineSegment} />
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>

        {trip.driverAssignments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Drivers</Text>
            {trip.driverAssignments.map((driver, i) => {
              const vehicle = trip.vehicles.find((v) => v.id === driver.vehicleId);
              return (
                <View key={i} style={styles.driverCard}>
                  <View style={styles.driverAvatar}>
                    <Feather name="truck" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.driverInfo}>
                    <Text style={styles.driverName}>
                      {driver.driverFirstName} {driver.driverLastName}
                    </Text>
                    <Text style={styles.driverVehicle}>
                      {vehicle?.name || "Vehicle"} ({vehicle?.seats || 0} seats)
                    </Text>
                    {driver.segmentFrom && driver.segmentTo && (
                      <Text style={styles.driverSegment}>
                        {driver.segmentFrom} → {driver.segmentTo}
                      </Text>
                    )}
                  </View>
                  <Pressable onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}>
                    <Feather name="phone" size={18} color={Colors.primary} />
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {pendingRequests.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pending Requests</Text>
              <View style={styles.pendingCountBadge}>
                <Text style={styles.pendingCountText}>{pendingRequests.length}</Text>
              </View>
            </View>
            {pendingRequests.map((req) => (
              <View key={req.id} style={styles.requestCard}>
                <View style={styles.requestTop}>
                  <View style={styles.requestAvatar}>
                    <Feather name="user" size={16} color={Colors.warning} />
                  </View>
                  <View style={styles.requestInfo}>
                    <Text style={styles.requestName}>{req.requesterName || "Unknown"}</Text>
                    <Text style={styles.requestPhone}>{req.requesterPhone}</Text>
                  </View>
                </View>
                <View style={styles.requestStops}>
                  <View style={styles.requestStopRow}>
                    <View style={[styles.requestStopDot, { backgroundColor: Colors.success }]} />
                    <Text style={styles.requestStopLabel}>Pickup:</Text>
                    <Text style={styles.requestStopValue}>{req.pickup}</Text>
                  </View>
                  <View style={styles.requestStopRow}>
                    <View style={[styles.requestStopDot, { backgroundColor: Colors.primary }]} />
                    <Text style={styles.requestStopLabel}>Drop-off:</Text>
                    <Text style={styles.requestStopValue}>{req.dropoff}</Text>
                  </View>
                </View>
                <View style={styles.requestActions}>
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      rejectMutation.mutate(req.id);
                    }}
                    style={({ pressed }) => [styles.rejectBtn, pressed && styles.btnPressed]}
                    disabled={rejectMutation.isPending}
                  >
                    <Feather name="x" size={16} color={Colors.error} />
                    <Text style={styles.rejectBtnText}>Decline</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      acceptMutation.mutate(req.id);
                    }}
                    style={({ pressed }) => [styles.acceptBtn, pressed && styles.btnPressed]}
                    disabled={acceptMutation.isPending}
                  >
                    <Feather name="check" size={16} color={Colors.black} />
                    <Text style={styles.acceptBtnText}>Accept</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {acceptedRequests.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Riders</Text>
              <Text style={styles.riderCountText}>
                {acceptedRequests.length} / {totalSeats} seats
              </Text>
            </View>
            {acceptedRequests.map((req) => (
              <View key={req.id} style={styles.riderRow}>
                <View style={[styles.riderDot, { backgroundColor: Colors.success }]} />
                <View style={styles.riderInfo}>
                  <Text style={styles.riderName}>{req.requesterName || "Unknown"}</Text>
                  <Text style={styles.riderStop}>
                    {req.pickup} → {req.dropoff}
                  </Text>
                </View>
                <Text style={[styles.riderStatus, { color: Colors.success }]}>accepted</Text>
              </View>
            ))}
          </View>
        )}

        {rejectedRequests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Declined</Text>
            {rejectedRequests.map((req) => (
              <View key={req.id} style={[styles.riderRow, { opacity: 0.5 }]}>
                <View style={[styles.riderDot, { backgroundColor: Colors.error }]} />
                <View style={styles.riderInfo}>
                  <Text style={styles.riderName}>{req.requesterName || "Unknown"}</Text>
                  <Text style={styles.riderStop}>
                    {req.pickup} → {req.dropoff}
                  </Text>
                </View>
                <Text style={[styles.riderStatus, { color: Colors.error }]}>declined</Text>
              </View>
            ))}
          </View>
        )}

        {trip.joinRequests.length === 0 && (
          <View style={styles.emptyRiders}>
            <Feather name="users" size={24} color={Colors.textMuted} />
            <Text style={styles.emptyRidersText}>
              No join requests yet. Share the join code to invite riders.
            </Text>
          </View>
        )}

        <View style={styles.actionButtons}>
          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
          >
            <Feather name="user-plus" size={18} color={Colors.primary} />
            <Text style={styles.secondaryBtnLabel}>Invite Riders</Text>
          </Pressable>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
    marginTop: 12,
  },
  emptyBtn: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  emptyBtnText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topActions: {
    flexDirection: "row",
    gap: 8,
  },
  topActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  tripHeader: {
    marginBottom: 24,
    gap: 8,
  },
  statusRow: {
    flexDirection: "row",
    gap: 8,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusDotSmall: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
  },
  typeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  typeText: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  tripTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  tripMeta: {
    flexDirection: "row",
    gap: 18,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metaText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  summaryCards: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    gap: 4,
  },
  summaryNum: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
  },
  summaryLabel: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  joinCodeSection: {
    marginBottom: 24,
  },
  joinCodeCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 18,
  },
  joinCodeLeft: {
    gap: 4,
  },
  joinCodeLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.2,
  },
  joinCodeValue: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
    letterSpacing: 2,
  },
  shareBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    marginBottom: 24,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  routeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
  },
  routeStop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  routeIndicator: {
    width: 20,
    alignItems: "center",
  },
  routeDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    backgroundColor: "transparent",
  },
  routeDotStart: {
    borderColor: Colors.success,
    backgroundColor: Colors.success,
  },
  routeDotEnd: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  routeInfo: {
    flex: 1,
    gap: 2,
  },
  routeName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  routeType: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  routeLineWrap: {
    marginLeft: 9,
    height: 22,
    justifyContent: "center",
  },
  routeLineSegment: {
    width: 2,
    height: 22,
    backgroundColor: Colors.border,
  },
  driverCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  driverInfo: {
    flex: 1,
    gap: 3,
  },
  driverName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  driverVehicle: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  driverSegment: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.primary,
  },
  pendingCountBadge: {
    backgroundColor: Colors.warning,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: "center",
  },
  pendingCountText: {
    fontSize: 12,
    fontFamily: "Outfit_700Bold",
    color: Colors.black,
  },
  requestCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 186, 8, 0.2)",
  },
  requestTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  requestAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 186, 8, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  requestInfo: {
    flex: 1,
    gap: 2,
  },
  requestName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  requestPhone: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  requestStops: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  requestStopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  requestStopDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  requestStopLabel: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
    width: 55,
  },
  requestStopValue: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  requestActions: {
    flexDirection: "row",
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.error,
  },
  rejectBtnText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.error,
  },
  acceptBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.success,
  },
  acceptBtnText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  riderCountText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  riderRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    gap: 12,
  },
  riderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  riderInfo: {
    flex: 1,
    gap: 2,
  },
  riderName: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  riderStop: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  riderStatus: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    textTransform: "capitalize",
  },
  emptyRiders: {
    alignItems: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 28,
    marginBottom: 24,
  },
  emptyRidersText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 21,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  secondaryBtnLabel: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.primary,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
