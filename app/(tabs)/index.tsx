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
import Colors from "@/constants/colors";

const SAMPLE_TRIPS = [
  {
    id: "1",
    title: "Cairo Airport Pickup",
    date: "Today, 3:30 PM",
    stops: 3,
    riders: 5,
    status: "active" as const,
  },
  {
    id: "2",
    title: "Weekend Beach Trip",
    date: "Sat, Feb 14",
    stops: 4,
    riders: 8,
    status: "upcoming" as const,
  },
  {
    id: "3",
    title: "Office Commute",
    date: "Mon, Feb 16",
    stops: 6,
    riders: 12,
    status: "upcoming" as const,
  },
];

export default function HomeTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const activeTrip = SAMPLE_TRIPS.find((t) => t.status === "active");
  const upcomingTrips = SAMPLE_TRIPS.filter((t) => t.status === "upcoming");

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
        <View style={styles.topRow}>
          <View>
            <Text style={styles.greeting}>Good afternoon</Text>
            <Text style={styles.userName}>John</Text>
          </View>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={styles.avatarBtn}
          >
            <Text style={styles.avatarText}>JD</Text>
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
                <Text style={styles.cardTitle}>{activeTrip.title}</Text>
                <Text style={styles.cardTime}>{activeTrip.date}</Text>
                <View style={styles.cardMeta}>
                  <View style={styles.metaItem}>
                    <Feather name="map-pin" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{activeTrip.stops} stops</Text>
                  </View>
                  <View style={styles.metaItem}>
                    <Feather name="users" size={13} color={Colors.textMuted} />
                    <Text style={styles.metaText}>{activeTrip.riders} riders</Text>
                  </View>
                </View>
              </View>
              <Feather name="chevron-right" size={20} color={Colors.textMuted} />
            </Pressable>
          </View>
        )}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Upcoming Trips</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push("/(tabs)/trips");
              }}
            >
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>

          {upcomingTrips.map((trip) => (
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
                <Text style={styles.tripTitle}>{trip.title}</Text>
                <Text style={styles.tripDate}>{trip.date}</Text>
              </View>
              <View style={styles.tripStats}>
                <Text style={styles.tripStatNum}>{trip.riders}</Text>
                <Feather name="users" size={14} color={Colors.textMuted} />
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
