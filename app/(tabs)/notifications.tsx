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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { useUser } from "@/contexts/UserContext";
import Colors from "@/constants/colors";
import { useCallback } from "react";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  tripId: string;
}

function formatTimeAgo(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return `${Math.floor(diffDays / 30)}mo ago`;
}

export default function NotificationsTab() {
  const { phone } = useUser();
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const { data: notifications = [], isLoading, isRefetching } = useQuery<Notification[]>({
    queryKey: [`/api/notifications?phone=${encodeURIComponent(phone)}`],
    enabled: !!phone,
    staleTime: 10000,
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const onRefresh = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: [`/api/notifications?phone=${encodeURIComponent(phone)}`],
    });
  }, [phone]);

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
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        {isLoading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Feather name="bell-off" size={48} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySubtitle}>
              Activity from your trips and join requests will appear here
            </Text>
          </View>
        ) : (
          <View style={styles.notifList}>
            {notifications.map((notif) => (
              <Pressable
                key={notif.id}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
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
                  <Text style={styles.notifTime}>{formatTimeAgo(notif.time)}</Text>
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
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 40,
  },
  notifList: {
    gap: 10,
    marginTop: 16,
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
