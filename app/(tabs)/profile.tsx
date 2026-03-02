import {
  StyleSheet,
  View,
  Text,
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
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";

const MENU_SECTIONS = [
  {
    title: "Account",
    items: [
      { icon: "phone" as const, label: "Phone Number", value: "+20 1XX XXX XXXX" },
    ],
  },
  {
    title: "Trips",
    items: [
      { icon: "truck" as const, label: "My Vehicles", route: "/my-vehicle" },
    ],
  },
  {
    title: "Preferences",
    items: [
      { icon: "globe" as const, label: "Language", value: "English" },
      { icon: "moon" as const, label: "Appearance", value: "Dark" },
    ],
  },
];

export default function ProfileTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const { phone, firstName, lastName, logout } = useUser();

  const { data: stats, isLoading: statsLoading } = useQuery<{
    tripCount: number;
    driverCount: number;
    riderCount: number;
  }>({
    queryKey: [`/api/user-stats?phone=${encodeURIComponent(phone)}`],
    enabled: !!phone,
  });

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
        <View style={styles.profileHeader}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>{(firstName?.[0] || "").toUpperCase()}{(lastName?.[0] || "").toUpperCase()}</Text>
          </View>
          <Text style={styles.profileName}>{firstName} {lastName}</Text>
          <Text style={styles.profileType}>Personal Account</Text>

          <View style={styles.statsRow}>
            {statsLoading ? (
              <ActivityIndicator color={Colors.primary} />
            ) : (
              <>
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.tripCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Trips</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.driverCount ?? 0}</Text>
                  <Text style={styles.statLabel}>As Driver</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statNumber}>{stats?.riderCount ?? 0}</Text>
                  <Text style={styles.statLabel}>Rides</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {MENU_SECTIONS.map((section) => (
          <View key={section.title} style={styles.menuSection}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.menuCard}>
              {section.items.map((item, i) => (
                <Pressable
                  key={item.label}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    if ("route" in item && item.route) {
                      router.push(item.route as any);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.menuItem,
                    i < section.items.length - 1 && styles.menuItemBorder,
                    pressed && styles.menuItemPressed,
                  ]}
                >
                  <View style={styles.menuIconWrap}>
                    <Feather
                      name={item.icon}
                      size={18}
                      color={Colors.primary}
                    />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                  {"value" in item && item.value ? (
                    <Text style={styles.menuValue}>{item.value}</Text>
                  ) : (
                    <Feather
                      name="chevron-right"
                      size={18}
                      color={Colors.textMuted}
                    />
                  )}
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        <Pressable
          onPress={async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await logout();
            router.replace("/");
          }}
          style={({ pressed }) => [
            styles.logoutBtn,
            pressed && styles.logoutPressed,
          ]}
        >
          <Feather name="log-out" size={18} color={Colors.error} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>

        <Text style={styles.version}>Zemo v1.0.0</Text>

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
  profileHeader: {
    alignItems: "center",
    marginBottom: 32,
    gap: 6,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  avatarLargeText: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.black,
  },
  profileName: {
    fontSize: 24,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  profileType: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    marginTop: 18,
    gap: 0,
    width: "100%",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statNumber: {
    fontSize: 22,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.border,
  },
  menuSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
    textTransform: "uppercase",
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 14,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuItemPressed: {
    backgroundColor: Colors.surfaceLight,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  menuValue: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    marginBottom: 16,
  },
  logoutPressed: {
    opacity: 0.8,
  },
  logoutText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.error,
  },
  version: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
  },
});
