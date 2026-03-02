import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";

interface TripItem {
  id: string;
  name: string;
  type: string;
  pickupHub: string;
  dropoffHub: string;
  stopPoints: any[];
  vehicles: any[];
  driverAssignments: any[];
  scheduleType: string;
  scheduleDate: string;
  scheduleTime: string;
  joinCode: string;
  organizerName: string;
  role: string;
  status: string;
  createdAt: string;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getScheduleLabel(trip: TripItem): string {
  if (trip.scheduleType === "now") return "Starting now";
  if (trip.scheduleType === "scheduled") {
    return `${trip.scheduleDate || "Date TBD"} at ${trip.scheduleTime || "Time TBD"}`;
  }
  if (trip.scheduleType === "recurring") return `Daily at ${trip.scheduleTime || "Time TBD"}`;
  return "Draft";
}

export default function HomeTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const { phone, firstName, lastName } = useUser();

  const { data: trips = [], isLoading, isRefetching } = useQuery<TripItem[]>({
    queryKey: [`/api/my-trips?phone=${encodeURIComponent(phone)}`],
    staleTime: 10000,
    enabled: !!phone,
  });

  const greeting = useMemo(() => getGreeting(), []);

  const activeTrip = trips.find((t) => t.scheduleType === "now" && t.status !== "completed");
  const upcomingTrips = trips.filter(
    (t) => t.scheduleType !== "now" && t.status !== "completed"
  );

  const totalRiders = (trip: TripItem) => {
    return (trip.driverAssignments?.length || 0) + (trip.vehicles?.reduce((sum: number, v: any) => sum + (v.seats || 0), 0) || 0);
  };

  const totalStops = (trip: TripItem) => {
    return (trip.stopPoints?.length || 0) + 2;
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
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(phone)}`] })}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.topRow}>
          <View>
            <Text style={styles.greeting}>{greeting}</Text>
            <Text style={styles.userName}>{firstName || "User"}</Text>
          </View>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.avatarBtn}
          >
            <Text style={styles.avatarText}>{(firstName?.[0] || "").toUpperCase()}{(lastName?.[0] || "").toUpperCase()}</Text>
          </Pressable>
        </View>

        <View style={styles.quickActions}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/(tabs)/create-trip");
            }}
            style={({ pressed }) => [
              styles.quickAction,
              pressed && styles.quickActionPressed,
            ]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: "rgba(255, 107, 53, 0.12)" }]}>
              <Feather name="plus-circle" size={22} color={Colors.primary} />
            </View>
            <Text style={styles.quickLabel}>New Trip</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/join-trip");
            }}
            style={({ pressed }) => [
              styles.quickAction,
              pressed && styles.quickActionPressed,
            ]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: "rgba(74, 222, 128, 0.12)" }]}>
              <Feather name="log-in" size={22} color={Colors.success} />
            </View>
            <Text style={styles.quickLabel}>Join Trip</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/my-vehicle");
            }}
            style={({ pressed }) => [
              styles.quickAction,
              pressed && styles.quickActionPressed,
            ]}
          >
            <View style={[styles.quickIconWrap, { backgroundColor: "rgba(255, 186, 8, 0.12)" }]}>
              <Feather name="truck" size={22} color={Colors.warning} />
            </View>
            <Text style={styles.quickLabel}>My Vehicle</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : trips.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Feather name="navigation" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptySubtitle}>
              Create a trip or join one using a trip code
            </Text>
          </View>
        ) : (
          <>
            {activeTrip && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Active Now</Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push(`/trip/${activeTrip.id}`);
                  }}
                  style={({ pressed }) => [
                    styles.activeCard,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.activeDot} />
                  <View style={styles.cardContent}>
                    <Text style={styles.cardTitle}>{activeTrip.name}</Text>
                    <Text style={styles.cardTime}>{getScheduleLabel(activeTrip)}</Text>
                    <View style={styles.cardMeta}>
                      <View style={styles.metaItem}>
                        <Feather name="map-pin" size={13} color={Colors.textMuted} />
                        <Text style={styles.metaText}>{totalStops(activeTrip)} stops</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Feather name="truck" size={13} color={Colors.textMuted} />
                        <Text style={styles.metaText}>{activeTrip.vehicles?.length || 0} vehicles</Text>
                      </View>
                    </View>
                  </View>
                  <Feather name="chevron-right" size={20} color={Colors.textMuted} />
                </Pressable>
              </View>
            )}

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {upcomingTrips.length > 0 ? "Upcoming Trips" : "My Trips"}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push("/(tabs)/trips");
                  }}
                >
                  <Text style={styles.seeAll}>See all</Text>
                </Pressable>
              </View>

              {upcomingTrips.length === 0 ? (
                <View style={styles.emptySection}>
                  <Text style={styles.emptySectionText}>No upcoming trips</Text>
                </View>
              ) : (
                upcomingTrips.map((trip) => (
                  <Pressable
                    key={trip.id}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push(`/trip/${trip.id}`);
                    }}
                    style={({ pressed }) => [
                      styles.tripCard,
                      pressed && styles.cardPressed,
                    ]}
                  >
                    <View style={styles.tripIconWrap}>
                      <Feather name="map" size={20} color={Colors.primary} />
                    </View>
                    <View style={styles.tripInfo}>
                      <Text style={styles.tripTitle}>{trip.name}</Text>
                      <Text style={styles.tripDate}>{getScheduleLabel(trip)}</Text>
                    </View>
                    <View style={styles.tripStats}>
                      <Text style={styles.tripStatNum}>{trip.vehicles?.length || 0}</Text>
                      <Feather name="truck" size={14} color={Colors.textMuted} />
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          </>
        )}

        <View style={{ height: 20 }} />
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
    paddingBottom: 20,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 28,
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  userName: {
    fontSize: 26,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 16,
    fontFamily: "Outfit_700Bold",
    color: Colors.black,
  },
  quickActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
  },
  quickAction: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    gap: 10,
  },
  quickActionPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  quickIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textSecondary,
  },
  loadingWrap: {
    paddingVertical: 60,
    alignItems: "center",
  },
  emptyWrap: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    marginTop: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
  },
  emptySection: {
    paddingVertical: 20,
    alignItems: "center",
  },
  emptySectionText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  section: {
    marginBottom: 28,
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
  seeAll: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  activeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
  },
  cardContent: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  cardTime: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.primary,
  },
  cardMeta: {
    flexDirection: "row",
    gap: 16,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  tripIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  tripInfo: {
    flex: 1,
    gap: 3,
  },
  tripTitle: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  tripDate: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  tripStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  tripStatNum: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textSecondary,
  },
});
