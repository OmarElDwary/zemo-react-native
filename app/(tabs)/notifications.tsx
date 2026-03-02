import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";

const INITIAL_NOTIFICATIONS = [
  {
    id: "1",
    type: "trip" as const,
    title: "Trip starting soon",
    body: "Cairo Airport Pickup starts in 30 minutes",
    time: "30m ago",
    read: false,
  },
  {
    id: "2",
    type: "invite" as const,
    title: "Trip invitation",
    body: 'Ahmed invited you to "Weekend Beach Trip"',
    time: "2h ago",
    read: false,
  },
  {
    id: "3",
    type: "driver" as const,
    title: "Driver assigned",
    body: "Omar has been assigned as driver for Office Commute",
    time: "5h ago",
    read: true,
  },
  {
    id: "4",
    type: "update" as const,
    title: "Route updated",
    body: "A new stop was added to Company Retreat",
    time: "1d ago",
    read: true,
  },
  {
    id: "5",
    type: "complete" as const,
    title: "Trip completed",
    body: "Airport Drop-off has been completed",
    time: "3d ago",
    read: true,
  },
];

export default function NotificationsTab() {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const iconForType = (type: string) => {
    switch (type) {
      case "trip":
        return "clock" as const;
      case "invite":
        return "user-plus" as const;
      case "driver":
        return "truck" as const;
      case "update":
        return "refresh-cw" as const;
      case "complete":
        return "check-circle" as const;
      default:
        return "bell" as const;
    }
  };

  const colorForType = (type: string) => {
    switch (type) {
      case "trip":
        return Colors.warning;
      case "invite":
        return Colors.primary;
      case "driver":
        return Colors.success;
      case "update":
        return "#60A5FA";
      case "complete":
        return Colors.success;
      default:
        return Colors.textMuted;
    }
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
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        {unreadCount > 0 && (
          <Pressable
            onPress={markAllAsRead}
            style={styles.markAllBtn}
          >
            <Text style={styles.markAllText}>Mark all as read</Text>
          </Pressable>
        )}

        <View style={styles.notifList}>
          {notifications.map((notif) => (
            <Pressable
              key={notif.id}
              onPress={() => markNotificationAsRead(notif.id)}
              style={({ pressed }) => [
                styles.notifCard,
                !notif.read && styles.notifUnread,
                pressed && styles.notifPressed,
              ]}
            >
              <View
                style={[
                  styles.notifIconWrap,
                  {
                    backgroundColor: `${colorForType(notif.type)}18`,
                  },
                ]}
              >
                <Feather
                  name={iconForType(notif.type)}
                  size={18}
                  color={colorForType(notif.type)}
                />
              </View>
              <View style={styles.notifContent}>
                <View style={styles.notifTitleRow}>
                  <Text style={styles.notifTitle}>{notif.title}</Text>
                  {!notif.read && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifBody}>{notif.body}</Text>
                <Text style={styles.notifTime}>{notif.time}</Text>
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 6,
  },
  pageTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  badge: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  markAllBtn: {
    alignSelf: "flex-end",
    marginBottom: 16,
  },
  markAllText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  notifList: {
    gap: 10,
  },
  notifCard: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    alignItems: "flex-start",
  },
  notifUnread: {
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  notifPressed: {
    opacity: 0.85,
  },
  notifIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  notifContent: {
    flex: 1,
    gap: 4,
  },
  notifTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  notifTitle: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  notifBody: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  notifTime: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginTop: 2,
  },
});
