import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import Colors from "@/constants/colors";

type Filter = "all" | "active" | "upcoming" | "past";

const TRIPS = [
  {
    id: "1",
    title: "Cairo Airport Pickup",
    date: "Today, 3:30 PM",
    stops: 3,
    riders: 5,
    drivers: 1,
    status: "active" as const,
    role: "organizer" as const,
  },
  {
    id: "2",
    title: "Weekend Beach Trip",
    date: "Sat, Feb 14",
    stops: 4,
    riders: 8,
    drivers: 2,
    status: "upcoming" as const,
    role: "organizer" as const,
  },
  {
    id: "3",
    title: "Office Commute",
    date: "Mon, Feb 16",
    stops: 6,
    riders: 12,
    drivers: 3,
    status: "upcoming" as const,
    role: "passenger" as const,
  },
  {
    id: "4",
    title: "Company Retreat",
    date: "Feb 10",
    stops: 5,
    riders: 20,
    drivers: 4,
    status: "past" as const,
    role: "driver" as const,
  },
  {
    id: "5",
    title: "Airport Drop-off",
    date: "Feb 8",
    stops: 2,
    riders: 3,
    drivers: 1,
    status: "past" as const,
    role: "passenger" as const,
  },
];

export default function TripsTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = filter === "all" ? TRIPS : TRIPS.filter((t) => t.status === filter);

  const statusColor = (status: string) => {
    if (status === "active") return Colors.success;
    if (status === "upcoming") return Colors.primary;
    return Colors.textMuted;
  };

  const roleLabel = (role: string) => {
    if (role === "organizer") return "Organizer";
    if (role === "driver") return "Driver";
    if (role === "passenger") return "Passenger";
    return role;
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
      >
        <Text style={styles.pageTitle}>My Trips</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {(["all", "active", "upcoming", "past"] as Filter[]).map((f) => (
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
                      { backgroundColor: statusColor(trip.status) },
                    ]}
                  />
                  <Text style={styles.cardTitle}>{trip.title}</Text>
                </View>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>{roleLabel(trip.role)}</Text>
                </View>
              </View>

              <Text style={styles.cardDate}>{trip.date}</Text>

              <View style={styles.cardStats}>
                <View style={styles.statItem}>
                  <Feather name="map-pin" size={13} color={Colors.textMuted} />
                  <Text style={styles.statText}>{trip.stops} stops</Text>
                </View>
                <View style={styles.statItem}>
                  <Feather name="users" size={13} color={Colors.textMuted} />
                  <Text style={styles.statText}>{trip.riders} riders</Text>
                </View>
                <View style={styles.statItem}>
                  <Feather name="truck" size={13} color={Colors.textMuted} />
                  <Text style={styles.statText}>{trip.drivers} drivers</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>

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
    backgroundColor: "rgba(255, 107, 53, 0.12)",
  },
  roleText: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  cardDate: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginLeft: 16,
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
