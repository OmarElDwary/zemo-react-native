import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

const TRIP_DATA: Record<string, any> = {
  "1": {
    title: "Cairo Airport Pickup",
    date: "Today, 3:30 PM",
    status: "active",
    organizer: "John Doe",
    stops: [
      { name: "Maadi", time: "3:30 PM", riders: 2 },
      { name: "Heliopolis", time: "4:00 PM", riders: 1 },
      { name: "Cairo Airport", time: "4:30 PM", riders: 0 },
    ],
    drivers: [{ name: "Omar Hassan", vehicle: "Toyota Hiace", seats: 8 }],
    riders: [
      { name: "Ahmed Ali", stop: "Maadi", status: "confirmed" },
      { name: "Sara Ibrahim", stop: "Maadi", status: "confirmed" },
      { name: "Youssef Kamel", stop: "Heliopolis", status: "pending" },
      { name: "Mona Hamed", stop: "Heliopolis", status: "confirmed" },
      { name: "Khaled Nasser", stop: "Maadi", status: "declined" },
    ],
  },
  "2": {
    title: "Weekend Beach Trip",
    date: "Sat, Feb 14",
    status: "upcoming",
    organizer: "John Doe",
    stops: [
      { name: "Downtown Cairo", time: "7:00 AM", riders: 4 },
      { name: "Giza", time: "7:30 AM", riders: 2 },
      { name: "Gas Station", time: "8:00 AM", riders: 0 },
      { name: "Ain Sokhna Beach", time: "10:00 AM", riders: 0 },
    ],
    drivers: [
      { name: "Omar Hassan", vehicle: "Toyota Hiace", seats: 8 },
      { name: "Ali Mostafa", vehicle: "Hyundai H1", seats: 6 },
    ],
    riders: [
      { name: "Ahmed Ali", stop: "Downtown Cairo", status: "confirmed" },
      { name: "Sara Ibrahim", stop: "Downtown Cairo", status: "confirmed" },
      { name: "Youssef Kamel", stop: "Giza", status: "pending" },
      { name: "Mona Hamed", stop: "Downtown Cairo", status: "confirmed" },
      { name: "Nour Ahmed", stop: "Giza", status: "confirmed" },
      { name: "Hassan Tarek", stop: "Downtown Cairo", status: "pending" },
      { name: "Layla Samir", stop: "Giza", status: "confirmed" },
      { name: "Karim Adel", stop: "Downtown Cairo", status: "confirmed" },
    ],
  },
};

export default function TripDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const trip = TRIP_DATA[id || "1"] || TRIP_DATA["1"];

  const statusColor =
    trip.status === "active"
      ? Colors.success
      : trip.status === "upcoming"
        ? Colors.primary
        : Colors.textMuted;

  const confirmedCount = trip.riders.filter(
    (r: any) => r.status === "confirmed"
  ).length;
  const pendingCount = trip.riders.filter(
    (r: any) => r.status === "pending"
  ).length;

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
              onPress={() =>
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              }
              style={styles.topActionBtn}
            >
              <Feather name="edit-2" size={18} color={Colors.textMuted} />
            </Pressable>
            <Pressable
              onPress={() =>
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              }
              style={styles.topActionBtn}
            >
              <Feather name="share" size={18} color={Colors.textMuted} />
            </Pressable>
          </View>
        </View>

        <View style={styles.tripHeader}>
          <View style={styles.statusRow}>
            <View
              style={[styles.statusBadge, { backgroundColor: `${statusColor}20` }]}
            >
              <View
                style={[styles.statusDotSmall, { backgroundColor: statusColor }]}
              />
              <Text style={[styles.statusText, { color: statusColor }]}>
                {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
              </Text>
            </View>
          </View>
          <Text style={styles.tripTitle}>{trip.title}</Text>
          <View style={styles.tripMeta}>
            <View style={styles.metaItem}>
              <Feather name="calendar" size={14} color={Colors.textMuted} />
              <Text style={styles.metaText}>{trip.date}</Text>
            </View>
            <View style={styles.metaItem}>
              <Feather name="user" size={14} color={Colors.textMuted} />
              <Text style={styles.metaText}>by {trip.organizer}</Text>
            </View>
          </View>
        </View>

        <View style={styles.summaryCards}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{trip.stops.length}</Text>
            <Text style={styles.summaryLabel}>Stops</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{trip.riders.length}</Text>
            <Text style={styles.summaryLabel}>Riders</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{trip.drivers.length}</Text>
            <Text style={styles.summaryLabel}>Drivers</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Route</Text>
          <View style={styles.routeCard}>
            {trip.stops.map((stop: any, i: number) => (
              <View key={i}>
                <View style={styles.routeStop}>
                  <View style={styles.routeIndicator}>
                    <View
                      style={[
                        styles.routeDot,
                        i === 0 && styles.routeDotStart,
                        i === trip.stops.length - 1 && styles.routeDotEnd,
                      ]}
                    />
                  </View>
                  <View style={styles.routeInfo}>
                    <Text style={styles.routeName}>{stop.name}</Text>
                    <Text style={styles.routeTime}>{stop.time}</Text>
                  </View>
                  {stop.riders > 0 && (
                    <View style={styles.ridersBadge}>
                      <Text style={styles.ridersNum}>{stop.riders}</Text>
                      <Feather
                        name="users"
                        size={12}
                        color={Colors.textMuted}
                      />
                    </View>
                  )}
                </View>
                {i < trip.stops.length - 1 && (
                  <View style={styles.routeLineWrap}>
                    <View style={styles.routeLineSegment} />
                  </View>
                )}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Drivers</Text>
          {trip.drivers.map((driver: any, i: number) => (
            <View key={i} style={styles.driverCard}>
              <View style={styles.driverAvatar}>
                <Feather name="truck" size={18} color={Colors.primary} />
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{driver.name}</Text>
                <Text style={styles.driverVehicle}>
                  {driver.vehicle} ({driver.seats} seats)
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                }
              >
                <Feather name="phone" size={18} color={Colors.primary} />
              </Pressable>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Riders</Text>
            <View style={styles.riderCounts}>
              <Text style={styles.countConfirmed}>{confirmedCount} confirmed</Text>
              <Text style={styles.countPending}>{pendingCount} pending</Text>
            </View>
          </View>
          {trip.riders.map((rider: any, i: number) => (
            <View key={i} style={styles.riderRow}>
              <View
                style={[
                  styles.riderDot,
                  {
                    backgroundColor:
                      rider.status === "confirmed"
                        ? Colors.success
                        : rider.status === "pending"
                          ? Colors.warning
                          : Colors.error,
                  },
                ]}
              />
              <View style={styles.riderInfo}>
                <Text style={styles.riderName}>{rider.name}</Text>
                <Text style={styles.riderStop}>{rider.stop}</Text>
              </View>
              <Text
                style={[
                  styles.riderStatus,
                  {
                    color:
                      rider.status === "confirmed"
                        ? Colors.success
                        : rider.status === "pending"
                          ? Colors.warning
                          : Colors.error,
                  },
                ]}
              >
                {rider.status}
              </Text>
            </View>
          ))}
        </View>

        {trip.status !== "past" && (
          <View style={styles.actionButtons}>
            <Pressable
              onPress={() =>
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              }
              style={({ pressed }) => [
                styles.secondaryBtn,
                pressed && styles.btnPressed,
              ]}
            >
              <Feather name="user-plus" size={18} color={Colors.primary} />
              <Text style={styles.secondaryBtnLabel}>Invite Riders</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
              }
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.btnPressed,
              ]}
            >
              <Feather name="navigation" size={18} color={Colors.black} />
              <Text style={styles.primaryBtnLabel}>
                {trip.status === "active" ? "Track Trip" : "Start Trip"}
              </Text>
            </Pressable>
          </View>
        )}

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
    marginBottom: 28,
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
  routeTime: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  ridersBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ridersNum: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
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
  riderCounts: {
    flexDirection: "row",
    gap: 10,
  },
  countConfirmed: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.success,
  },
  countPending: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.warning,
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
  primaryBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: Colors.primary,
  },
  primaryBtnLabel: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
