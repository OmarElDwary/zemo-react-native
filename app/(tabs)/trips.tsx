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
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import Colors from "@/constants/colors";

type Filter = "all" | "organized" | "joined";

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
  createdAt: string;
}

export default function TripsTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [filter, setFilter] = useState<Filter>("all");

  const { data: trips = [], isLoading, isRefetching } = useQuery<TripItem[]>({
    queryKey: ["/api/my-trips?phone=01012345678"],
    staleTime: 10000,
  });

  const filtered =
    filter === "all"
      ? trips
      : filter === "organized"
        ? trips.filter((t) => t.role === "organizer")
        : trips.filter((t) => t.role === "passenger");

  const scheduleText = (trip: TripItem) => {
    if (trip.scheduleType === "now") return "Starting now";
    if (trip.scheduleType === "scheduled") {
      return `${trip.scheduleDate || "Date TBD"} at ${trip.scheduleTime || "Time TBD"}`;
    }
    if (trip.scheduleType === "recurring") return `Recurring at ${trip.scheduleTime || "Time TBD"}`;
    return "Draft";
  };

  const roleLabel = (role: string) => {
    if (role === "organizer") return "Organizer";
    if (role === "driver") return "Driver";
    if (role === "passenger") return "Passenger";
    return role;
  };

  const roleColor = (role: string) => {
    if (role === "organizer") return Colors.primary;
    if (role === "passenger") return Colors.success;
    return Colors.warning;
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
            onRefresh={() => queryClient.invalidateQueries({ queryKey: ["/api/my-trips?phone=01012345678"] })}
            tintColor={Colors.primary}
          />
        }
      >
        <Text style={styles.pageTitle}>My Trips</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {(["all", "organized", "joined"] as Filter[]).map((f) => (
            <Pressable
              key={f}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setFilter(f);
              }}
              style={[styles.filterChip, filter === f && styles.filterActive]}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === f && styles.filterTextActive,
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Feather name="navigation" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No trips yet</Text>
            <Text style={styles.emptySubtitle}>
              Create a trip or join one using a trip code
            </Text>
          </View>
        ) : (
          <View style={styles.tripList}>
            {filtered.map((trip) => (
              <Pressable
                key={trip.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push(`/trip/${trip.id}`);
                }}
                style={({ pressed }) => [
                  styles.tripCard,
                  pressed && styles.tripCardPressed,
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleRow}>
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor:
                            trip.scheduleType === "now"
                              ? Colors.success
                              : trip.scheduleType === "draft"
                                ? Colors.textMuted
                                : Colors.primary,
                        },
                      ]}
                    />
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {trip.name}
                    </Text>
                  </View>
                  <View style={[styles.roleBadge, { backgroundColor: `${roleColor(trip.role)}15` }]}>
                    <Text style={[styles.roleText, { color: roleColor(trip.role) }]}>
                      {roleLabel(trip.role)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.cardDate}>{scheduleText(trip)}</Text>

                <View style={styles.cardRoute}>
                  <View style={[styles.routeDotSmall, { backgroundColor: Colors.success }]} />
                  <Text style={styles.cardRouteText} numberOfLines={1}>
                    {trip.pickupHub}
                  </Text>
                  <Feather name="arrow-right" size={12} color={Colors.textMuted} />
                  <View style={[styles.routeDotSmall, { backgroundColor: Colors.primary }]} />
                  <Text style={styles.cardRouteText} numberOfLines={1}>
                    {trip.dropoffHub}
                  </Text>
                </View>

                <View style={styles.cardStats}>
                  <View style={styles.statItem}>
                    <Feather name="map-pin" size={13} color={Colors.textMuted} />
                    <Text style={styles.statText}>
                      {(trip.stopPoints?.length || 0) + 2} stops
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Feather name="truck" size={13} color={Colors.textMuted} />
                    <Text style={styles.statText}>
                      {trip.vehicles?.length || 0} vehicles
                    </Text>
                  </View>
                  <View style={styles.statItem}>
                    <Feather name="users" size={13} color={Colors.textMuted} />
                    <Text style={styles.statText}>
                      {trip.driverAssignments?.length || 0} drivers
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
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
  pageTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    marginBottom: 20,
  },
  filters: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
    paddingRight: 20,
  },
  filterChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: Colors.surface,
  },
  filterActive: {
    backgroundColor: Colors.primary,
  },
  filterText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  filterTextActive: {
    color: Colors.black,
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
  tripList: {
    gap: 12,
  },
  tripCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  tripCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    flex: 1,
  },
  roleBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  roleText: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
  },
  cardDate: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginLeft: 16,
  },
  cardRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 16,
    marginRight: 8,
  },
  routeDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardRouteText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    flex: 1,
  },
  cardStats: {
    flexDirection: "row",
    gap: 18,
    marginLeft: 16,
    marginTop: 2,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
});
