import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Platform,
  ScrollView,
  ActivityIndicator,
  Share,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/query-client";
import Colors from "@/constants/colors";
import { useState } from "react";
import RouteMap from "@/components/RouteMap";
import { useUser } from "@/contexts/UserContext";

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

interface Coords {
  lat: number;
  lng: number;
}

interface DriverLocation {
  lat: number;
  lng: number;
  driverName: string;
  updatedAt: string;
}

interface TripDetail {
  id: string;
  name: string;
  type: string;
  pickupHub: string;
  pickupHubCoords?: Coords;
  dropoffHub: string;
  dropoffHubCoords?: Coords;
  driverLocation?: DriverLocation;
  stopPoints: Array<{
    id: string;
    name: string;
    type: string;
    order: number;
    coords?: Coords;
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
  const { phone: userPhone } = useUser();

  const [optionsMenuVisible, setOptionsMenuVisible] = useState(false);
  const [editDriverModal, setEditDriverModal] = useState(false);
  const [editingDriver, setEditingDriver] = useState<TripDetail["driverAssignments"][0] | null>(null);
  const [editFirstName, setEditFirstName] = useState("");
  const [editLastName, setEditLastName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editVehicleModal, setEditVehicleModal] = useState(false);
  const [editingVehicleIndex, setEditingVehicleIndex] = useState<number | null>(null);
  const [editVehicleName, setEditVehicleName] = useState("");
  const [editVehicleSeats, setEditVehicleSeats] = useState("");

  const [addDriverModal, setAddDriverModal] = useState(false);
  const [addFirstName, setAddFirstName] = useState("");
  const [addLastName, setAddLastName] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addVehicleId, setAddVehicleId] = useState("");
  const [addSegmentFrom, setAddSegmentFrom] = useState("");
  const [addSegmentTo, setAddSegmentTo] = useState("");

  const [addVehicleModal, setAddVehicleModal] = useState(false);
  const [addVehicleName, setAddVehicleName] = useState("");
  const [addVehicleSeats, setAddVehicleSeats] = useState("");
  const [fullMapVisible, setFullMapVisible] = useState(false);
  const [editNameModal, setEditNameModal] = useState(false);
  const [editTripName, setEditTripName] = useState("");

  const { data: trip, isLoading } = useQuery<TripDetail>({
    queryKey: ["/api/trips", id],
  });

  const isOrganizer = trip?.organizerPhone === userPhone;

  const acceptMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("POST", `/api/join-requests/${requestId}/accept`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (requestId: string) => {
      await apiRequest("POST", `/api/join-requests/${requestId}/reject`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const kickRiderMutation = useMutation({
    mutationFn: async (joinRequestId: string) => {
      await apiRequest("POST", `/api/trips/${id}/kick-rider`, { joinRequestId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: async (data: { assignmentId: string; driverFirstName: string; driverLastName: string; driverPhone: string }) => {
      await apiRequest("POST", `/api/trips/${id}/update-driver`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditDriverModal(false);
      setEditingDriver(null);
    },
  });

  const deleteTripMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/trips/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)/trips");
    },
  });

  const removeDriverMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      await apiRequest("POST", `/api/trips/${id}/kick-driver`, { assignmentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const removeVehicleMutation = useMutation({
    mutationFn: async (vehicleId: string) => {
      await apiRequest("POST", `/api/trips/${id}/remove-vehicle`, { vehicleId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const addDriverMutation = useMutation({
    mutationFn: async (data: { driverFirstName: string; driverLastName: string; driverPhone: string; vehicleId: string; segmentFrom: string; segmentTo: string }) => {
      await apiRequest("POST", `/api/trips/${id}/add-driver`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAddDriverModal(false);
      setAddFirstName("");
      setAddLastName("");
      setAddPhone("");
      setAddVehicleId("");
      setAddSegmentFrom("");
      setAddSegmentTo("");
    },
  });

  const updateVehicleMutation = useMutation({
    mutationFn: async (data: { vehicleId: string; name: string; seats: number }) => {
      await apiRequest("PATCH", `/api/trips/${id}/vehicles/${data.vehicleId}`, { name: data.name, seats: data.seats });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditVehicleModal(false);
      setEditingVehicleIndex(null);
    },
  });

  const addVehicleMutation = useMutation({
    mutationFn: async (data: { name: string; seats: number }) => {
      await apiRequest("POST", `/api/trips/${id}/add-vehicle`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAddVehicleModal(false);
      setAddVehicleName("");
      setAddVehicleSeats("");
    },
  });

  const updateTripNameMutation = useMutation({
    mutationFn: async (newName: string) => {
      await apiRequest("PATCH", `/api/trips/${id}`, { name: newName });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEditNameModal(false);
    },
  });

  const skipTomorrowMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/trips/${id}/skip-tomorrow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const skipMeTomorrowMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/trips/${id}/skip-me-tomorrow`, { phone: userPhone });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const leaveTripMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/trips/${id}/leave`, { phone: userPhone });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      router.replace("/(tabs)/trips");
    },
  });

  const deactivateCodeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/trips/${id}/deactivate-join-code`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const reactivateCodeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/trips/${id}/reactivate-join-code`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/trips", id] });
      queryClient.invalidateQueries({ queryKey: [`/api/my-trips?phone=${encodeURIComponent(userPhone)}`] });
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

  const handleKickRider = (req: JoinRequest) => {
    if (Platform.OS === "web") {
      if (confirm(`Remove ${req.requesterName || "this rider"} from the trip?`)) {
        kickRiderMutation.mutate(req.id);
      }
    } else {
      Alert.alert("Remove Rider", `Remove ${req.requesterName || "this rider"} from the trip?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => kickRiderMutation.mutate(req.id) },
      ]);
    }
  };

  const handleEditDriver = (da: TripDetail["driverAssignments"][0]) => {
    setEditingDriver(da);
    setEditFirstName(da.driverFirstName);
    setEditLastName(da.driverLastName);
    setEditPhone(da.driverPhone);
    setEditDriverModal(true);
  };

  const handleSaveDriver = () => {
    if (!editingDriver) return;
    updateDriverMutation.mutate({
      assignmentId: editingDriver.id,
      driverFirstName: editFirstName,
      driverLastName: editLastName,
      driverPhone: editPhone,
    });
  };

  const handleEditVehicle = (index: number) => {
    if (!trip) return;
    const v = trip.vehicles[index];
    setEditingVehicleIndex(index);
    setEditVehicleName(v.name);
    setEditVehicleSeats(String(v.seats));
    setEditVehicleModal(true);
  };

  const handleDeleteTrip = () => {
    setOptionsMenuVisible(false);
    if (Platform.OS === "web") {
      if (confirm("Are you sure you want to delete this trip? This cannot be undone.")) {
        deleteTripMutation.mutate();
      }
    } else {
      Alert.alert("Delete Trip", "Are you sure you want to delete this trip? This cannot be undone.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => deleteTripMutation.mutate() },
      ]);
    }
  };

  const handleRemoveDriver = (da: TripDetail["driverAssignments"][0]) => {
    const name = `${da.driverFirstName} ${da.driverLastName}`.trim() || "this driver";
    if (Platform.OS === "web") {
      if (confirm(`Remove ${name} from the trip?`)) {
        removeDriverMutation.mutate(da.id);
      }
    } else {
      Alert.alert("Remove Driver", `Remove ${name} from the trip?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => removeDriverMutation.mutate(da.id) },
      ]);
    }
  };

  const handleRemoveVehicle = (vehicle: TripDetail["vehicles"][0]) => {
    if (Platform.OS === "web") {
      if (confirm(`Remove ${vehicle.name} from the trip?`)) {
        removeVehicleMutation.mutate(vehicle.id);
      }
    } else {
      Alert.alert("Remove Vehicle", `Remove ${vehicle.name} from the trip?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => removeVehicleMutation.mutate(vehicle.id) },
      ]);
    }
  };

  const handleAddDriver = () => {
    addDriverMutation.mutate({
      driverFirstName: addFirstName,
      driverLastName: addLastName,
      driverPhone: addPhone,
      vehicleId: addVehicleId,
      segmentFrom: addSegmentFrom,
      segmentTo: addSegmentTo,
    });
  };

  const handleAddVehicle = () => {
    addVehicleMutation.mutate({
      name: addVehicleName,
      seats: parseInt(addVehicleSeats) || 0,
    });
  };

  const handleDeactivateJoinCode = () => {
    setOptionsMenuVisible(false);
    if (Platform.OS === "web") {
      if (confirm("Deactivate the join code? No new riders will be able to join.")) {
        deactivateCodeMutation.mutate();
      }
    } else {
      Alert.alert("Deactivate Join Code", "No new riders will be able to join. You can reactivate later.", [
        { text: "Cancel", style: "cancel" },
        { text: "Deactivate", style: "destructive", onPress: () => deactivateCodeMutation.mutate() },
      ]);
    }
  };

  const handleReactivateJoinCode = () => {
    setOptionsMenuVisible(false);
    reactivateCodeMutation.mutate();
  };

  const [organizerSkippedTomorrow, setOrganizerSkippedTomorrow] = useState(false);

  const handleSkipTomorrow = () => {
    setOptionsMenuVisible(false);
    if (Platform.OS === "web") {
      if (confirm("Cancel the entire trip for tomorrow? All riders will be notified.")) {
        skipTomorrowMutation.mutate();
      }
    } else {
      Alert.alert("Cancel Trip Tomorrow", "Cancel the entire trip for tomorrow? All riders will be notified.", [
        { text: "Keep", style: "cancel" },
        { text: "Cancel It", style: "destructive", onPress: () => {
          skipTomorrowMutation.mutate();
        }},
      ]);
    }
  };

  const handleSkipMeTomorrow = () => {
    setOptionsMenuVisible(false);
    if (organizerSkippedTomorrow) {
      setOrganizerSkippedTomorrow(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    if (Platform.OS === "web") {
      if (confirm("Skip tomorrow for yourself? The trip will continue without you.")) {
        setOrganizerSkippedTomorrow(true);
        skipMeTomorrowMutation.mutate();
      }
    } else {
      Alert.alert("Skip Tomorrow (Me)", "Skip tomorrow for yourself? The trip will continue without you.", [
        { text: "Cancel", style: "cancel" },
        { text: "Skip Me", onPress: () => {
          setOrganizerSkippedTomorrow(true);
          skipMeTomorrowMutation.mutate();
        }},
      ]);
    }
  };

  const handleLeaveTrip = () => {
    setOptionsMenuVisible(false);
    if (Platform.OS === "web") {
      if (confirm("Leave this trip? You can rejoin later with the join code.")) {
        leaveTripMutation.mutate();
      }
    } else {
      Alert.alert("Leave Trip", "Leave this trip? You can rejoin later with the join code.", [
        { text: "Cancel", style: "cancel" },
        { text: "Leave", style: "destructive", onPress: () => {
          leaveTripMutation.mutate();
        }},
      ]);
    }
  };

  const handleEditTrip = () => {
    setOptionsMenuVisible(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (Platform.OS === "web") {
      alert("Edit trip is not yet available. You can edit vehicles and drivers from the trip detail page.");
    } else {
      Alert.alert("Coming Soon", "Edit trip is not yet available. You can edit vehicles and drivers from the trip detail page.");
    }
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
        <Pressable onPress={() => router.back()} style={styles.emptyBtn}>
          <Text style={styles.emptyBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const pendingRequests = trip.joinRequests.filter((r) => r.status === "pending");
  const acceptedRequests = trip.joinRequests.filter((r) => r.status === "accepted");
  const totalSeats = trip.vehicles.reduce((sum, v) => sum + v.seats, 0);

  const scheduleText =
    trip.scheduleType === "now"
      ? "Starting now"
      : trip.scheduleType === "scheduled"
        ? `${trip.scheduleDate || "Date TBD"} at ${trip.scheduleTime || "Time TBD"}`
        : trip.scheduleType === "recurring"
          ? `Daily at ${trip.scheduleTime || "Time TBD"}`
          : "Draft";

  const routeStops = [
    { name: trip.pickupHub, type: "start", coords: trip.pickupHubCoords },
    ...trip.stopPoints.sort((a, b) => a.order - b.order).map((s) => ({ name: s.name, type: s.type, coords: s.coords })),
    { name: trip.dropoffHub, type: "end", coords: trip.dropoffHubCoords },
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
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setOptionsMenuVisible(true);
            }}
            style={styles.topActionBtn}
            hitSlop={12}
          >
            <Feather name="more-vertical" size={20} color={Colors.text} />
          </Pressable>
        </View>

        <View style={styles.tripHeader}>
          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, { backgroundColor: "rgba(255, 107, 53, 0.15)" }]}>
              <View style={[styles.statusDotSmall, { backgroundColor: Colors.primary }]} />
              <Text style={[styles.statusText, { color: Colors.primary }]}>
                {trip.scheduleType === "now" ? "Active" : trip.scheduleType === "draft" ? "Draft" : "Scheduled"}
              </Text>
            </View>
            <View style={styles.typeBadge}>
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

        {organizerSkippedTomorrow && (
          <Pressable
            onPress={handleSkipMeTomorrow}
            style={styles.skipBanner}
          >
            <View style={styles.skipBannerLeft}>
              <Feather name="alert-circle" size={18} color={Colors.warning} />
              <View>
                <Text style={styles.skipBannerTitle}>You're skipping tomorrow</Text>
                <Text style={styles.skipBannerSub}>Trip continues without you</Text>
              </View>
            </View>
            <View style={styles.skipBannerAction}>
              <Text style={styles.skipBannerActionText}>Undo</Text>
            </View>
          </Pressable>
        )}

        <View style={styles.summaryCards}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{routeStops.length}</Text>
            <Text style={styles.summaryLabel}>Stops</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNum}>{acceptedRequests.length}</Text>
            <Text style={styles.summaryLabel}>Riders</Text>
          </View>
        </View>

        <View style={styles.joinCodeSection}>
          <View style={styles.joinCodeCard}>
            {trip.joinCode ? (
              <>
                <View style={styles.joinCodeLeft}>
                  <Text style={styles.joinCodeLabel}>JOIN CODE</Text>
                  <Text style={styles.joinCodeValue}>{trip.joinCode}</Text>
                </View>
                <View style={styles.joinCodeActions}>
                  {isOrganizer && (
                    <Pressable
                      onPress={handleDeactivateJoinCode}
                      style={styles.joinCodeIconBtn}
                      hitSlop={8}
                    >
                      <Feather name="lock" size={16} color={Colors.warning} />
                    </Pressable>
                  )}
                  <Pressable onPress={handleShare} style={({ pressed }) => [styles.shareBtn, pressed && styles.btnPressed]}>
                    <Feather name="share-2" size={16} color={Colors.primary} />
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <View style={styles.joinCodeLeft}>
                  <Text style={styles.joinCodeLabel}>STATUS</Text>
                  <Text style={[styles.joinCodeValue, { color: Colors.success, letterSpacing: 1 }]}>FULLY LOADED</Text>
                </View>
                {isOrganizer && (
                  <Pressable
                    onPress={handleReactivateJoinCode}
                    style={({ pressed }) => [styles.shareBtn, pressed && styles.btnPressed]}
                  >
                    <Feather name="unlock" size={16} color={Colors.primary} />
                  </Pressable>
                )}
              </>
            )}
          </View>
        </View>

        <Pressable
          style={styles.section}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setFullMapVisible(true);
          }}
        >
          <Text style={styles.sectionTitle}>Route Map</Text>
          <RouteMap
            stops={routeStops}
            driverLocation={trip.driverLocation}
            compact
          />
        </Pressable>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Vehicles</Text>
            {isOrganizer && (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setAddVehicleName("");
                  setAddVehicleSeats("");
                  setAddVehicleModal(true);
                }}
                style={styles.sectionAddBtn}
                hitSlop={8}
              >
                <Feather name="plus" size={18} color={Colors.primary} />
              </Pressable>
            )}
          </View>
          {trip.vehicles.map((vehicle, i) => (
            <View key={vehicle.id} style={styles.vehicleCard}>
              <View style={styles.vehicleAvatar}>
                <MaterialCommunityIcons name="car" size={20} color={Colors.primary} />
              </View>
              <View style={styles.vehicleInfo}>
                <Text style={styles.vehicleName}>{vehicle.name}</Text>
                <Text style={styles.vehicleSeats}>{vehicle.seats} seats</Text>
              </View>
              {isOrganizer && (
                <View style={styles.cardActionRow}>
                  <Pressable
                    onPress={() => handleEditVehicle(i)}
                    style={styles.vehicleEditBtn}
                    hitSlop={8}
                  >
                    <Feather name="edit-2" size={16} color={Colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => handleRemoveVehicle(vehicle)}
                    style={styles.cardRemoveBtn}
                    hitSlop={8}
                  >
                    <Feather name="trash-2" size={16} color={Colors.error} />
                  </Pressable>
                </View>
              )}
            </View>
          ))}
          {trip.vehicles.length === 0 && (
            <Text style={styles.emptySubText}>No vehicles added yet</Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Drivers</Text>
            {isOrganizer && (
              <Pressable
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setAddFirstName("");
                  setAddLastName("");
                  setAddPhone("");
                  setAddVehicleId("");
                  setAddSegmentFrom("");
                  setAddSegmentTo("");
                  setAddDriverModal(true);
                }}
                style={styles.sectionAddBtn}
                hitSlop={8}
              >
                <Feather name="plus" size={18} color={Colors.primary} />
              </Pressable>
            )}
          </View>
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
                {isOrganizer && (
                  <View style={styles.cardActionRow}>
                    <Pressable
                      onPress={() => handleEditDriver(driver)}
                      style={styles.driverActionBtn}
                      hitSlop={8}
                    >
                      <Feather name="edit-2" size={16} color={Colors.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleRemoveDriver(driver)}
                      style={styles.cardRemoveBtn}
                      hitSlop={8}
                    >
                      <Feather name="trash-2" size={16} color={Colors.error} />
                    </Pressable>
                  </View>
                )}
              </View>
            );
          })}
          {trip.driverAssignments.length === 0 && (
            <Text style={styles.emptySubText}>No drivers assigned yet</Text>
          )}
        </View>

        {acceptedRequests.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Riders</Text>
              <Text style={styles.riderCountText}>
                {acceptedRequests.length} / {totalSeats} seats
              </Text>
            </View>
            {acceptedRequests.map((req) => (
              <View key={req.id} style={styles.riderCard}>
                <View style={styles.riderCardTop}>
                  <View style={styles.riderAvatar}>
                    <Feather name="user" size={16} color={Colors.success} />
                  </View>
                  <View style={styles.riderInfo}>
                    <Text style={styles.riderName}>{req.requesterName || "Unknown"}</Text>
                    <Text style={styles.riderPhone}>{req.requesterPhone}</Text>
                  </View>
                  {isOrganizer && (
                    <Pressable
                      onPress={() => handleKickRider(req)}
                      style={styles.kickBtn}
                      hitSlop={8}
                    >
                      <Feather name="user-minus" size={14} color={Colors.error} />
                    </Pressable>
                  )}
                </View>
                <View style={styles.riderRoute}>
                  <View style={[styles.riderRouteDot, { backgroundColor: Colors.success }]} />
                  <Text style={styles.riderRouteText} numberOfLines={1}>{req.pickup}</Text>
                  <Feather name="arrow-right" size={11} color={Colors.textMuted} />
                  <View style={[styles.riderRouteDot, { backgroundColor: Colors.primary }]} />
                  <Text style={styles.riderRouteText} numberOfLines={1}>{req.dropoff}</Text>
                </View>
              </View>
            ))}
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

        {trip.joinRequests.length === 0 && trip.driverAssignments.length === 0 && (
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

      <Modal
        visible={fullMapVisible}
        animationType="slide"
        onRequestClose={() => setFullMapVisible(false)}
      >
        <View style={[styles.fullMapContainer, { paddingTop: insets.top || webTopInset }]}>
          <View style={styles.fullMapHeader}>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setFullMapVisible(false);
              }}
              style={styles.fullMapCloseBtn}
              hitSlop={12}
            >
              <Feather name="x" size={22} color={Colors.text} />
            </Pressable>
            <Text style={styles.fullMapTitle}>{trip?.name || "Trip Map"}</Text>
            <View style={{ width: 44 }} />
          </View>
          <View style={styles.fullMapBody}>
            <RouteMap
              stops={routeStops}
              driverLocation={trip?.driverLocation}
              interactive
            />
          </View>
          <View style={[styles.fullMapBottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
            <View style={styles.fullMapStopsList}>
              {routeStops.map((stop, i) => (
                <View key={i} style={styles.fullMapStopItem}>
                  <View style={[styles.fullMapStopDot, { backgroundColor: stop.type === "start" ? Colors.success : stop.type === "end" ? Colors.primary : "#3B82F6" }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.fullMapStopName} numberOfLines={1}>{stop.name}</Text>
                    <Text style={styles.fullMapStopType}>
                      {stop.type === "start" ? "Pickup Hub" : stop.type === "end" ? "Drop-off Hub" : stop.type === "pickup" ? "Pickup Stop" : stop.type === "rest" ? "Rest Stop" : "Drop-off Stop"}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
            {trip?.driverLocation && (
              <View style={styles.fullMapDriverBar}>
                <View style={styles.fullMapDriverPulse} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fullMapDriverName}>{trip.driverLocation.driverName}</Text>
                  <Text style={styles.fullMapDriverStatus}>Currently on route</Text>
                </View>
                <Feather name="navigation" size={18} color="#22D3EE" />
              </View>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={optionsMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setOptionsMenuVisible(false)}
      >
        <Pressable style={styles.optionsOverlay} onPress={() => setOptionsMenuVisible(false)}>
          <View style={[styles.optionsMenu, { top: (insets.top || webTopInset) + 12, right: 20 }]}>
            {isOrganizer && (
              <Pressable
                onPress={handleEditTrip}
                style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
              >
                <Feather name="edit-3" size={18} color={Colors.text} />
                <Text style={styles.optionText}>Edit Trip</Text>
              </Pressable>
            )}

            {trip.scheduleType === "recurring" && (
              <Pressable
                onPress={handleSkipMeTomorrow}
                style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
              >
                <Feather name={organizerSkippedTomorrow ? "user-check" : "user-x"} size={18} color={organizerSkippedTomorrow ? Colors.success : Colors.primary} />
                <Text style={[styles.optionText, { color: organizerSkippedTomorrow ? Colors.success : Colors.primary }]}>
                  {organizerSkippedTomorrow ? "Rejoin Tomorrow" : "I'm Not Riding Tomorrow"}
                </Text>
              </Pressable>
            )}

            {isOrganizer && trip.scheduleType === "recurring" && (
              <Pressable
                onPress={handleSkipTomorrow}
                style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
              >
                <Feather name="skip-forward" size={18} color={Colors.warning} />
                <Text style={[styles.optionText, { color: Colors.warning }]}>Cancel Trip Tomorrow</Text>
              </Pressable>
            )}

            {isOrganizer && (
              trip.joinCode ? (
                <Pressable
                  onPress={handleDeactivateJoinCode}
                  style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
                >
                  <Feather name="lock" size={18} color={Colors.warning} />
                  <Text style={[styles.optionText, { color: Colors.warning }]}>Deactivate Join Code</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleReactivateJoinCode}
                  style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
                >
                  <Feather name="unlock" size={18} color={Colors.success} />
                  <Text style={[styles.optionText, { color: Colors.success }]}>Reactivate Join Code</Text>
                </Pressable>
              )
            )}

            <View style={styles.optionDivider} />

            <Pressable
              onPress={isOrganizer ? handleDeleteTrip : handleLeaveTrip}
              style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
            >
              <Feather name={isOrganizer ? "trash-2" : "log-out"} size={18} color={Colors.error} />
              <Text style={[styles.optionText, { color: Colors.error }]}>{isOrganizer ? "Delete Trip" : "Leave Trip"}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={editDriverModal}
        transparent
        animationType="slide"
        onRequestClose={() => setEditDriverModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setEditDriverModal(false)}>
          <Pressable style={styles.modalContent} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Edit Driver</Text>

            <Text style={styles.inputLabel}>First Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editFirstName}
              onChangeText={setEditFirstName}
              placeholderTextColor={Colors.textMuted}
              placeholder="First name"
            />

            <Text style={styles.inputLabel}>Last Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editLastName}
              onChangeText={setEditLastName}
              placeholderTextColor={Colors.textMuted}
              placeholder="Last name"
            />

            <Text style={styles.inputLabel}>Phone</Text>
            <TextInput
              style={styles.modalInput}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholderTextColor={Colors.textMuted}
              placeholder="Phone number"
              keyboardType="phone-pad"
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditDriverModal(false)}
                style={({ pressed }) => [styles.modalCancelBtn, pressed && styles.btnPressed]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveDriver}
                style={({ pressed }) => [styles.modalSaveBtn, pressed && styles.btnPressed]}
                disabled={updateDriverMutation.isPending}
              >
                {updateDriverMutation.isPending ? (
                  <ActivityIndicator color={Colors.black} size="small" />
                ) : (
                  <Text style={styles.modalSaveText}>Save</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={editVehicleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setEditVehicleModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setEditVehicleModal(false)}>
          <Pressable style={styles.modalContent} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Edit Vehicle</Text>

            <Text style={styles.inputLabel}>Vehicle Name</Text>
            <TextInput
              style={styles.modalInput}
              value={editVehicleName}
              onChangeText={setEditVehicleName}
              placeholderTextColor={Colors.textMuted}
              placeholder="e.g. Toyota HiAce"
            />

            <Text style={styles.inputLabel}>Seats</Text>
            <TextInput
              style={styles.modalInput}
              value={editVehicleSeats}
              onChangeText={setEditVehicleSeats}
              placeholderTextColor={Colors.textMuted}
              placeholder="Number of seats"
              keyboardType="number-pad"
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditVehicleModal(false)}
                style={({ pressed }) => [styles.modalCancelBtn, pressed && styles.btnPressed]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (editingVehicleIndex === null || !trip) return;
                  const vehicle = trip.vehicles[editingVehicleIndex];
                  updateVehicleMutation.mutate({
                    vehicleId: vehicle.id,
                    name: editVehicleName,
                    seats: parseInt(editVehicleSeats) || 0,
                  });
                }}
                style={({ pressed }) => [styles.modalSaveBtn, pressed && styles.btnPressed]}
              >
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={addDriverModal}
        transparent
        animationType="slide"
        onRequestClose={() => setAddDriverModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setAddDriverModal(false)}>
          <Pressable style={styles.modalContent} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Driver</Text>

            <Text style={styles.inputLabel}>First Name</Text>
            <TextInput
              style={styles.modalInput}
              value={addFirstName}
              onChangeText={setAddFirstName}
              placeholderTextColor={Colors.textMuted}
              placeholder="First name"
            />

            <Text style={styles.inputLabel}>Last Name</Text>
            <TextInput
              style={styles.modalInput}
              value={addLastName}
              onChangeText={setAddLastName}
              placeholderTextColor={Colors.textMuted}
              placeholder="Last name"
            />

            <Text style={styles.inputLabel}>Phone</Text>
            <TextInput
              style={styles.modalInput}
              value={addPhone}
              onChangeText={setAddPhone}
              placeholderTextColor={Colors.textMuted}
              placeholder="Phone number"
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Vehicle</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.vehiclePickerRow}>
              {trip.vehicles.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => setAddVehicleId(v.id)}
                  style={[styles.vehiclePickerItem, addVehicleId === v.id && styles.vehiclePickerItemActive]}
                >
                  <Text style={[styles.vehiclePickerText, addVehicleId === v.id && styles.vehiclePickerTextActive]}>
                    {v.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <Text style={styles.inputLabel}>Segment From</Text>
            <TextInput
              style={styles.modalInput}
              value={addSegmentFrom}
              onChangeText={setAddSegmentFrom}
              placeholderTextColor={Colors.textMuted}
              placeholder="Starting point"
            />

            <Text style={styles.inputLabel}>Segment To</Text>
            <TextInput
              style={styles.modalInput}
              value={addSegmentTo}
              onChangeText={setAddSegmentTo}
              placeholderTextColor={Colors.textMuted}
              placeholder="Ending point"
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setAddDriverModal(false)}
                style={({ pressed }) => [styles.modalCancelBtn, pressed && styles.btnPressed]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleAddDriver}
                style={({ pressed }) => [styles.modalSaveBtn, pressed && styles.btnPressed]}
                disabled={addDriverMutation.isPending}
              >
                {addDriverMutation.isPending ? (
                  <ActivityIndicator color={Colors.black} size="small" />
                ) : (
                  <Text style={styles.modalSaveText}>Add</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={addVehicleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setAddVehicleModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setAddVehicleModal(false)}>
          <Pressable style={styles.modalContent} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Add Vehicle</Text>

            <Text style={styles.inputLabel}>Vehicle Name</Text>
            <TextInput
              style={styles.modalInput}
              value={addVehicleName}
              onChangeText={setAddVehicleName}
              placeholderTextColor={Colors.textMuted}
              placeholder="e.g. Toyota HiAce"
            />

            <Text style={styles.inputLabel}>Seats</Text>
            <TextInput
              style={styles.modalInput}
              value={addVehicleSeats}
              onChangeText={setAddVehicleSeats}
              placeholderTextColor={Colors.textMuted}
              placeholder="Number of seats"
              keyboardType="number-pad"
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setAddVehicleModal(false)}
                style={({ pressed }) => [styles.modalCancelBtn, pressed && styles.btnPressed]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleAddVehicle}
                style={({ pressed }) => [styles.modalSaveBtn, pressed && styles.btnPressed]}
                disabled={addVehicleMutation.isPending}
              >
                {addVehicleMutation.isPending ? (
                  <ActivityIndicator color={Colors.black} size="small" />
                ) : (
                  <Text style={styles.modalSaveText}>Add</Text>
                )}
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
  topActionBtn: {
    width: 44,
    height: 44,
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
  vehicleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
  },
  vehicleAvatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  vehicleInfo: {
    flex: 1,
    gap: 3,
  },
  vehicleName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  vehicleSeats: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  vehicleEditBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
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
  driverActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  riderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  riderCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  riderAvatar: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(74, 222, 128, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  riderInfo: {
    flex: 1,
    gap: 2,
  },
  riderName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  riderPhone: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  riderRoute: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 50,
  },
  riderRouteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  riderRouteText: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    flex: 1,
  },
  kickBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 77, 77, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  riderCountText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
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
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  requestCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 12,
  },
  requestTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  requestAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255, 186, 8, 0.1)",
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
    gap: 6,
    marginLeft: 52,
  },
  requestStopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  requestStopDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  requestStopLabel: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  requestStopValue: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    flex: 1,
  },
  requestActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  rejectBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    justifyContent: "center",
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
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
  },
  acceptBtnText: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  emptyRiders: {
    alignItems: "center",
    gap: 10,
    paddingVertical: 30,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    marginBottom: 24,
  },
  emptyRidersText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    paddingHorizontal: 30,
  },
  actionButtons: {
    gap: 10,
    marginBottom: 10,
  },
  secondaryBtn: {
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
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.primary,
  },
  btnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  optionsOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  optionsMenu: {
    position: "absolute",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 6,
    minWidth: 200,
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
    elevation: 8,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  optionItemPressed: {
    backgroundColor: Colors.background,
  },
  optionText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  optionDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
    marginBottom: 6,
    marginTop: 8,
  },
  modalInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
    ...(Platform.OS === "web" ? { outlineStyle: "none" as any } : {}),
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
  },
  modalSaveText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  joinCodeActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  joinCodeIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(255, 186, 8, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionAddBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardRemoveBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 77, 77, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptySubText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    paddingVertical: 16,
  },
  vehiclePickerRow: {
    flexDirection: "row",
    maxHeight: 44,
    marginBottom: 4,
  },
  vehiclePickerItem: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 8,
  },
  vehiclePickerItemActive: {
    backgroundColor: "rgba(255, 107, 53, 0.15)",
    borderColor: Colors.primary,
  },
  vehiclePickerText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  vehiclePickerTextActive: {
    color: Colors.primary,
  },
  skipBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 186, 8, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 186, 8, 0.3)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
  },
  skipBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  skipBannerTitle: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.warning,
  },
  skipBannerSub: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginTop: 1,
  },
  skipBannerAction: {
    backgroundColor: "rgba(255, 186, 8, 0.2)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  skipBannerActionText: {
    fontSize: 13,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.warning,
  },
  fullMapContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  fullMapHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fullMapCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  fullMapTitle: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  fullMapBody: {
    flex: 1,
  },
  fullMapBottomBar: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
    maxHeight: 320,
  },
  fullMapStopsList: {
    gap: 4,
  },
  fullMapStopItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  fullMapStopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  fullMapStopName: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  fullMapStopType: {
    fontSize: 11,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  fullMapDriverBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(34, 211, 238, 0.08)",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(34, 211, 238, 0.2)",
  },
  fullMapDriverPulse: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#22D3EE",
  },
  fullMapDriverName: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: "#22D3EE",
  },
  fullMapDriverStatus: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
});
