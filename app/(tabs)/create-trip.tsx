import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  Share,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getApiUrl, apiRequest } from "@/lib/query-client";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";

type TripType = "one-way" | "round-trip" | null;
type ScheduleType = "now" | "scheduled" | "draft" | "recurring" | null;
type RecurringFreq = "daily" | "weekly" | "monthly";
type StopPointType = "pickup" | "dropoff" | "rest";

interface StopPoint {
  id: string;
  name: string;
  type: StopPointType;
  riderFirstName: string;
  riderLastName: string;
  riderPhone: string;
  order: number;
}

interface DriverAssignment {
  id: string;
  driverPhone: string;
  driverFirstName: string;
  driverLastName: string;
  vehicleId: string;
  segmentFrom: string;
  segmentTo: string;
}

const TOTAL_STEPS = 9;

interface SavedVehicle {
  id: string;
  name: string;
  plateLetters: string;
  plateNumbers: string;
  seats: string;
  type: string;
}

const RECENT_PICKUP_HUBS = [
  { id: "1", name: "North Factory - Gate 1", address: "12th Industrial Zone, 6th of October" },
  { id: "2", name: "Zemo University Hub", address: "Main Entrance, Campus East" },
  { id: "3", name: "Headquarters Office", address: "Smart Village, Building B4" },
];

const RECENT_DROPOFF_HUBS = [
  { id: "1", name: "Maadi Residential", address: "Street 9, Maadi, Cairo" },
  { id: "2", name: "New Cairo Hub", address: "5th Settlement, Near AUC" },
  { id: "3", name: "Heliopolis Square", address: "Korba, Heliopolis" },
];

export default function CreateTripTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const { phone, firstName, lastName } = useUser();

  const { data: savedVehicles = [], isLoading: vehiclesLoading } = useQuery<SavedVehicle[]>({
    queryKey: ['/api/vehicles', `?phone=${encodeURIComponent(phone)}`],
    enabled: !!phone,
  });

  const [step, setStep] = useState(1);

  const [tripName, setTripName] = useState("");
  const [tripType, setTripType] = useState<TripType>(null);
  const [pickupHub, setPickupHub] = useState("");
  const [dropoffHub, setDropoffHub] = useState("");

  const [stopPoints, setStopPoints] = useState<StopPoint[]>([]);
  const [newStopName, setNewStopName] = useState("");
  const [newStopType, setNewStopType] = useState<StopPointType>("pickup");
  const [newRiderFirstName, setNewRiderFirstName] = useState("");
  const [newRiderLastName, setNewRiderLastName] = useState("");
  const [newRiderPhone, setNewRiderPhone] = useState("");

  const [vehicleMode, setVehicleMode] = useState<"my" | "driver" | null>(null);
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);
  const [driverAssignments, setDriverAssignments] = useState<DriverAssignment[]>([]);
  const [expandedDriver, setExpandedDriver] = useState<string | null>(null);
  const [newDriverPhone, setNewDriverPhone] = useState("");

  const [scheduleType, setScheduleType] = useState<ScheduleType>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [returnTime, setReturnTime] = useState("");
  const [returnEndTime, setReturnEndTime] = useState("");
  const [recurringFreq, setRecurringFreq] = useState<RecurringFreq>("daily");
  const [skipDays, setSkipDays] = useState<string[]>([]);
  const [recurringExceptions, setRecurringExceptions] = useState<string[]>([]);
  const [newException, setNewException] = useState("");

  const [joinCode, setJoinCode] = useState("");
  const [codeCopied, setCodeCopied] = useState(false);
  const [tripCreated, setTripCreated] = useState(false);

  const allRoutePoints = [
    pickupHub,
    ...stopPoints.map((s) => s.name),
    dropoffHub,
  ].filter(Boolean);

  const goNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const goBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStep((s) => Math.max(s - 1, 1));
  };

  const toggleVehicle = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedVehicles((prev) => {
      const next = prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id];
      setDriverAssignments((da) =>
        da.map((a) => (a.vehicleId === id && !next.includes(id) ? { ...a, vehicleId: "" } : a))
      );
      return next;
    });
  };

  const [driverLookupLoading, setDriverLookupLoading] = useState(false);

  const addDriver = async () => {
    const phone = newDriverPhone.trim();
    if (!phone) return;
    if (driverAssignments.some((a) => a.driverPhone === phone)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    setDriverLookupLoading(true);
    let firstName = "";
    let lastName = "";
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/users/lookup-phone?phone=${encodeURIComponent(phone)}`, baseUrl);
      const res = await fetch(url.toString());
      if (res.ok) {
        const data = await res.json();
        firstName = data.firstName || "";
        lastName = data.lastName || "";
      }
    } catch (err: any) {
      setDriverLookupLoading(false);
      Alert.alert("Driver Lookup Failed", err?.message || "Could not look up driver. They will be added without name details.");
    }
    setDriverLookupLoading(false);

    const id = Date.now().toString() + Math.random().toString(36).substr(2, 5);
    const defaultVehicle = selectedVehicles.length > 0 ? selectedVehicles[0] : "";
    setDriverAssignments((da) => [
      ...da,
      {
        id,
        driverPhone: phone,
        driverFirstName: firstName,
        driverLastName: lastName,
        vehicleId: defaultVehicle,
        segmentFrom: allRoutePoints[0] || "",
        segmentTo: allRoutePoints[allRoutePoints.length - 1] || "",
      },
    ]);
    setExpandedDriver(id);
    setNewDriverPhone("");
  };

  const removeDriver = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDriverAssignments((da) => da.filter((a) => a.id !== id));
    if (expandedDriver === id) setExpandedDriver(null);
  };

  const updateAssignment = (assignmentId: string, field: keyof DriverAssignment, value: string) => {
    setDriverAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? { ...a, [field]: value } : a))
    );
  };

  const canAddStop = () => {
    if (!newStopName.trim()) return false;
    if ((newStopType === "pickup" || newStopType === "dropoff") && (!newRiderFirstName.trim() || !newRiderLastName.trim() || !newRiderPhone.trim())) return false;
    return true;
  };

  const addStopPoint = () => {
    if (!canAddStop()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 4);
    setStopPoints((prev) => [
      ...prev,
      {
        id,
        name: newStopName.trim(),
        type: newStopType,
        riderFirstName: (newStopType === "pickup" || newStopType === "dropoff") ? newRiderFirstName.trim() : "",
        riderLastName: (newStopType === "pickup" || newStopType === "dropoff") ? newRiderLastName.trim() : "",
        riderPhone: (newStopType === "pickup" || newStopType === "dropoff") ? newRiderPhone.trim() : "",
        order: prev.length + 1,
      },
    ]);
    setNewStopName("");
    setNewRiderFirstName("");
    setNewRiderLastName("");
    setNewRiderPhone("");
  };

  const removeStopPoint = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStopPoints((prev) => prev.filter((s) => s.id !== id));
  };

  const copyCode = async () => {
    try {
      if (Platform.OS === "web" && navigator?.clipboard) {
        await navigator.clipboard.writeText(joinCode);
      }
    } catch {}
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const shareCode = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await Share.share({ message: `Join my trip on Zemo! Use code: ${joinCode}` });
    } catch {}
  };

  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    setIsCreating(true);
    try {
      const vehicles = vehicleMode === "my"
        ? savedVehicles.filter((v) => selectedVehicles.includes(v.id))
        : [];
      const tripData = {
        name: tripName || "Unnamed Trip",
        type: tripType || "one-way",
        pickupHub,
        dropoffHub,
        stopPoints,
        vehicleMode,
        vehicles: vehicles.map((v) => ({ id: v.id, name: v.name, seats: Number(v.seats) })),
        driverAssignments,
        scheduleType: scheduleType || "draft",
        scheduleDate,
        scheduleTime,
        endTime,
        returnTime,
        returnEndTime,
        organizerPhone: phone,
        organizerName: `${firstName} ${lastName}`.trim(),
      };

      const response = await apiRequest("POST", "/api/trips", tripData);
      const createdTrip = await response.json();
      setJoinCode(createdTrip.joinCode || "");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTripCreated(true);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const message = err?.message || "Something went wrong while creating your trip. Please try again.";
      Alert.alert("Trip Creation Failed", message);
    } finally {
      setIsCreating(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setTripName("");
    setTripType(null);
    setPickupHub("");
    setDropoffHub("");
    setStopPoints([]);
    setNewStopName("");
    setNewStopType("pickup");
    setNewRiderFirstName("");
    setNewRiderLastName("");
    setNewRiderPhone("");
    setVehicleMode(null);
    setSelectedVehicles([]);
    setDriverAssignments([]);
    setExpandedDriver(null);
    setNewDriverPhone("");
    setScheduleType(null);
    setScheduleDate("");
    setScheduleTime("");
    setEndTime("");
    setReturnTime("");
    setReturnEndTime("");
    setSkipDays([]);
    setRecurringExceptions([]);
    setNewException("");
    setTripCreated(false);
    setCodeCopied(false);
    setJoinCode("");
  };

  const canProceedForStep = () => {
    if (step === 1) return tripType !== null;
    if (step === 2) return pickupHub.trim().length > 0;
    if (step === 3) return dropoffHub.trim().length > 0;
    if (step === 4) return true;
    if (step === 5) return vehicleMode !== null && (vehicleMode === "driver" || selectedVehicles.length > 0);
    if (step === 6) return driverAssignments.length > 0 && (vehicleMode === "driver" || driverAssignments.every((a) => a.vehicleId));
    if (step === 7) return scheduleType !== null;
    return true;
  };

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Trip Details</Text>
        <Text style={styles.stepSubtitle}>Set up the basics for your trip</Text>
      </View>
      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>TRIP NAME (OPTIONAL)</Text>
        <View style={styles.inputWrap}>
          <Feather name="edit-3" size={16} color={Colors.textMuted} />
          <TextInput
            style={styles.input}
            placeholder="e.g. Daily Office Commute"
            placeholderTextColor={Colors.textMuted}
            value={tripName}
            onChangeText={setTripName}
          />
        </View>
      </View>
      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>TRIP TYPE</Text>
        <View style={styles.typeRow}>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setTripType("one-way"); }}
            style={[styles.typeCard, tripType === "one-way" && styles.typeCardActive]}
          >
            <Feather name="arrow-right" size={22} color={tripType === "one-way" ? Colors.primary : Colors.textMuted} />
            <Text style={[styles.typeLabel, tripType === "one-way" && styles.typeLabelActive]}>One-way</Text>
            <Text style={styles.typeDesc}>Start to end</Text>
          </Pressable>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setTripType("round-trip"); }}
            style={[styles.typeCard, tripType === "round-trip" && styles.typeCardActive]}
          >
            <Feather name="repeat" size={22} color={tripType === "round-trip" ? Colors.primary : Colors.textMuted} />
            <Text style={[styles.typeLabel, tripType === "round-trip" && styles.typeLabelActive]}>Round trip</Text>
            <Text style={styles.typeDesc}>Start & return</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

  const renderHubStep = (
    title: string, subtitle: string, value: string, setValue: (v: string) => void,
    placeholder: string, recentHubs: typeof RECENT_PICKUP_HUBS, dotColor: string
  ) => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.hubSearchWrap}>
        <View style={[styles.hubSearchDot, { backgroundColor: dotColor }]} />
        <TextInput
          style={styles.hubSearchInput}
          placeholder={placeholder}
          placeholderTextColor={Colors.textMuted}
          value={value}
          onChangeText={setValue}
        />
        {value.length > 0 && (
          <Pressable onPress={() => setValue("")} hitSlop={8}>
            <Feather name="x" size={16} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>
      <Pressable
        onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        style={({ pressed }) => [styles.pinOnMapCard, pressed && { opacity: 0.8 }]}
      >
        <MaterialIcons name="my-location" size={28} color={Colors.primary} />
        <Text style={styles.pinOnMapText}>PIN ON MAP</Text>
      </Pressable>
      <View style={styles.recentHubsSection}>
        <Text style={styles.recentHubsLabel}>RECENTLY USED HUBS</Text>
        <View style={styles.recentHubsList}>
          {recentHubs.map((hub) => {
            const isSelected = value === hub.name;
            return (
              <Pressable
                key={hub.id}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setValue(hub.name); }}
                style={[styles.recentHubCard, isSelected && styles.recentHubCardActive]}
              >
                <View style={[styles.recentHubIcon, isSelected && styles.recentHubIconActive]}>
                  <Feather name="map-pin" size={18} color={isSelected ? Colors.black : Colors.primary} />
                </View>
                <View style={styles.recentHubInfo}>
                  <Text style={styles.recentHubName}>{hub.name}</Text>
                  <Text style={styles.recentHubAddress}>{hub.address}</Text>
                </View>
                {isSelected && <Feather name="check" size={18} color={Colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  const getStopDotColor = (type: StopPointType) => {
    if (type === "pickup") return Colors.accent;
    if (type === "dropoff") return "#60A5FA";
    return Colors.textMuted;
  };

  const getStopLabel = (type: StopPointType) => {
    if (type === "pickup") return "Pickup";
    if (type === "dropoff") return "Drop-off";
    return "Rest";
  };

  const needsRiderInfo = newStopType === "pickup" || newStopType === "dropoff";

  const renderStopPoints = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Stop Points</Text>
        <Text style={styles.stepSubtitle}>
          Add intermediate stops along the route - pickup or drop-off points for riders, or rest stops on long trips.
        </Text>
      </View>

      <View style={styles.routePreview}>
        <View style={styles.routePreviewItem}>
          <View style={[styles.routePreviewDot, { backgroundColor: Colors.success }]} />
          <Text style={styles.routePreviewText}>{pickupHub}</Text>
          <Text style={styles.routePreviewTag}>START</Text>
        </View>
        {stopPoints.map((sp) => (
          <View key={sp.id}>
            <View style={styles.routePreviewLine} />
            <View style={styles.routePreviewItem}>
              <View style={[styles.routePreviewDot, { backgroundColor: getStopDotColor(sp.type) }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.routePreviewText}>{sp.name}</Text>
                <Text style={styles.routePreviewType}>
                  {getStopLabel(sp.type)}
                  {(sp.type === "pickup" || sp.type === "dropoff") && sp.riderFirstName
                    ? ` \u00B7 ${sp.riderFirstName} ${sp.riderLastName}`
                    : ""}
                </Text>
              </View>
              <Pressable onPress={() => removeStopPoint(sp.id)} hitSlop={8}>
                <Feather name="x" size={16} color={Colors.error} />
              </Pressable>
            </View>
          </View>
        ))}
        <View style={styles.routePreviewLine} />
        <View style={styles.routePreviewItem}>
          <View style={[styles.routePreviewDot, { backgroundColor: Colors.primary }]} />
          <Text style={styles.routePreviewText}>{dropoffHub}</Text>
          <Text style={styles.routePreviewTag}>END</Text>
        </View>
      </View>

      <View style={styles.addStopSection}>
        <Text style={styles.fieldLabel}>ADD A STOP</Text>
        <View style={styles.stopTypeRow}>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setNewStopType("pickup"); setNewRiderFirstName(""); setNewRiderLastName(""); setNewRiderPhone(""); }}
            style={[styles.stopTypeChip, newStopType === "pickup" && styles.stopTypeChipActive]}
          >
            <Feather name="log-in" size={14} color={newStopType === "pickup" ? Colors.black : Colors.textMuted} />
            <Text style={[styles.stopTypeText, newStopType === "pickup" && styles.stopTypeTextActive]}>Pickup</Text>
          </Pressable>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setNewStopType("dropoff"); setNewRiderFirstName(""); setNewRiderLastName(""); setNewRiderPhone(""); }}
            style={[styles.stopTypeChip, newStopType === "dropoff" && styles.stopTypeChipActive]}
          >
            <Feather name="log-out" size={14} color={newStopType === "dropoff" ? Colors.black : Colors.textMuted} />
            <Text style={[styles.stopTypeText, newStopType === "dropoff" && styles.stopTypeTextActive]}>Drop-off</Text>
          </Pressable>
          <Pressable
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setNewStopType("rest"); setNewRiderFirstName(""); setNewRiderLastName(""); setNewRiderPhone(""); }}
            style={[styles.stopTypeChip, newStopType === "rest" && styles.stopTypeChipActive]}
          >
            <Feather name="coffee" size={14} color={newStopType === "rest" ? Colors.black : Colors.textMuted} />
            <Text style={[styles.stopTypeText, newStopType === "rest" && styles.stopTypeTextActive]}>Rest</Text>
          </Pressable>
        </View>

        {needsRiderInfo && (
          <View style={styles.riderInfoCard}>
            <View style={styles.riderInfoHeader}>
              <Feather name="user" size={14} color={Colors.primary} />
              <Text style={styles.riderInfoTitle}>Rider Details</Text>
            </View>
            <View style={styles.riderFieldRow}>
              <View style={[styles.riderField, { flex: 1 }]}>
                <View style={styles.riderInputWrap}>
                  <Feather name="user" size={14} color={Colors.textMuted} />
                  <TextInput
                    style={styles.riderInput}
                    placeholder="First name"
                    placeholderTextColor={Colors.textMuted}
                    value={newRiderFirstName}
                    onChangeText={setNewRiderFirstName}
                  />
                </View>
              </View>
              <View style={[styles.riderField, { flex: 1 }]}>
                <View style={styles.riderInputWrap}>
                  <Feather name="user" size={14} color={Colors.textMuted} />
                  <TextInput
                    style={styles.riderInput}
                    placeholder="Last name"
                    placeholderTextColor={Colors.textMuted}
                    value={newRiderLastName}
                    onChangeText={setNewRiderLastName}
                  />
                </View>
              </View>
            </View>
            <View style={styles.riderInputWrap}>
              <Feather name="phone" size={14} color={Colors.textMuted} />
              <TextInput
                style={styles.riderInput}
                placeholder="Phone number"
                placeholderTextColor={Colors.textMuted}
                value={newRiderPhone}
                onChangeText={setNewRiderPhone}
                keyboardType="phone-pad"
              />
            </View>
          </View>
        )}

        <View style={styles.addStopRow}>
          <View style={styles.addStopInputWrap}>
            <Feather name="map-pin" size={16} color={Colors.textMuted} />
            <TextInput
              style={styles.addStopInput}
              placeholder={needsRiderInfo ? "Enter location for this stop" : "Enter rest stop location"}
              placeholderTextColor={Colors.textMuted}
              value={newStopName}
              onChangeText={setNewStopName}
              onSubmitEditing={addStopPoint}
            />
          </View>
          <Pressable
            onPress={addStopPoint}
            disabled={!canAddStop()}
            accessibilityState={{ disabled: !canAddStop() }}
            style={[styles.addStopBtn, !canAddStop() && styles.addStopBtnDisabled]}
          >
            <Feather name="plus" size={20} color={Colors.black} />
          </Pressable>
        </View>
      </View>

      {stopPoints.length === 0 && (
        <View style={styles.emptyStopsCard}>
          <Feather name="info" size={16} color={Colors.primary} />
          <Text style={styles.emptyStopsText}>
            No stops added yet. This step is optional - you can continue without adding stops if your trip goes directly from start to end.
          </Text>
        </View>
      )}
    </View>
  );

  const renderVehicles = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Vehicles</Text>
        <Text style={styles.stepSubtitle}>Who will provide the vehicle for this trip?</Text>
      </View>

      <View style={styles.vehicleModeRow}>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setVehicleMode("my");
          }}
          style={[styles.vehicleModeCard, vehicleMode === "my" && styles.vehicleModeCardActive]}
        >
          <View style={[styles.vehicleModeIcon, vehicleMode === "my" && styles.vehicleModeIconActive]}>
            <Feather name="user" size={22} color={vehicleMode === "my" ? Colors.black : Colors.primary} />
          </View>
          <Text style={[styles.vehicleModeTitle, vehicleMode === "my" && styles.vehicleModeTitleActive]}>My Vehicle</Text>
          <Text style={styles.vehicleModeDesc}>Use a vehicle from your account</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setVehicleMode("driver");
            setSelectedVehicles([]);
          }}
          style={[styles.vehicleModeCard, vehicleMode === "driver" && styles.vehicleModeCardActive]}
        >
          <View style={[styles.vehicleModeIcon, vehicleMode === "driver" && styles.vehicleModeIconActive]}>
            <Feather name="truck" size={22} color={vehicleMode === "driver" ? Colors.black : Colors.primary} />
          </View>
          <Text style={[styles.vehicleModeTitle, vehicleMode === "driver" && styles.vehicleModeTitleActive]}>Driver's Vehicle</Text>
          <Text style={styles.vehicleModeDesc}>Driver provides their own vehicle</Text>
        </Pressable>
      </View>

      {vehicleMode === "my" && (
        <>
          <Text style={[styles.fieldLabel, { marginTop: 20 }]}>SELECT VEHICLE</Text>
          {vehiclesLoading ? (
            <View style={{ paddingVertical: 24, alignItems: "center" }}>
              <ActivityIndicator size="small" color={Colors.primary} />
            </View>
          ) : savedVehicles.length === 0 ? (
            <View style={styles.emptyStopsCard}>
              <Feather name="info" size={16} color={Colors.primary} />
              <Text style={styles.emptyStopsText}>
                No vehicles found. Add a vehicle to your account first.
              </Text>
            </View>
          ) : (
            <View style={styles.selectList}>
              {savedVehicles.map((v) => {
                const selected = selectedVehicles.includes(v.id);
                return (
                  <Pressable
                    key={v.id}
                    onPress={() => toggleVehicle(v.id)}
                    style={[styles.selectCard, selected && styles.selectCardActive]}
                  >
                    <View style={styles.selectIconWrap}>
                      <Feather name="truck" size={20} color={Colors.primary} />
                    </View>
                    <View style={styles.selectInfo}>
                      <Text style={styles.selectName}>{v.name}</Text>
                      <Text style={styles.selectMeta}>{v.plateLetters} | {v.plateNumbers} - {v.seats} seats</Text>
                    </View>
                    <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                      {selected && <Feather name="check" size={14} color={Colors.black} />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
          <Pressable
            style={styles.addNewLink}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push("/my-vehicle");
            }}
          >
            <Feather name="plus" size={14} color={Colors.primary} />
            <Text style={styles.addNewText}>Add new vehicle</Text>
          </Pressable>

          {selectedVehicles.length > 1 && (
            <View style={styles.infoNote}>
              <Feather name="info" size={16} color={Colors.primary} />
              <Text style={styles.infoNoteText}>
                Multiple vehicles selected. You'll assign each driver to a specific vehicle in the next step.
              </Text>
            </View>
          )}
        </>
      )}

      {vehicleMode === "driver" && (
        <View style={[styles.infoNote, { marginTop: 20 }]}>
          <Feather name="info" size={16} color={Colors.primary} />
          <Text style={styles.infoNoteText}>
            Each driver must have a vehicle assigned to their account before they can accept the trip invite.
          </Text>
        </View>
      )}
    </View>
  );

  const renderDrivers = () => {
    const selectedVehiclesList = savedVehicles.filter((v) => selectedVehicles.includes(v.id));
    const phoneExists = driverAssignments.some((a) => a.driverPhone === newDriverPhone.trim());

    return (
      <View style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Assign Drivers</Text>
          <Text style={styles.stepSubtitle}>
            {vehicleMode === "driver"
              ? `Enter each driver's phone number${allRoutePoints.length > 2 ? " and assign route segment" : ""}. Driver must have a vehicle on their account to accept.`
              : `Enter each driver's phone number, then assign a vehicle${allRoutePoints.length > 2 ? " and route segment" : ""}`}
          </Text>
        </View>

        <View style={styles.addDriverSection}>
          <Text style={styles.fieldLabel}>ADD DRIVER</Text>
          <View style={styles.addStopRow}>
            <View style={styles.addStopInputWrap}>
              <Feather name="phone" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.addStopInput}
                placeholder="Enter driver phone number"
                placeholderTextColor={Colors.textMuted}
                value={newDriverPhone}
                onChangeText={setNewDriverPhone}
                keyboardType="phone-pad"
                onSubmitEditing={addDriver}
              />
            </View>
            <Pressable
              onPress={addDriver}
              disabled={!newDriverPhone.trim() || phoneExists || driverLookupLoading}
              accessibilityState={{ disabled: !newDriverPhone.trim() || phoneExists || driverLookupLoading }}
              style={[styles.addStopBtn, (!newDriverPhone.trim() || phoneExists || driverLookupLoading) && styles.addStopBtnDisabled]}
            >
              {driverLookupLoading
                ? <ActivityIndicator size="small" color={Colors.black} />
                : <Feather name="plus" size={20} color={Colors.black} />}
            </Pressable>
          </View>
          {phoneExists && (
            <Text style={styles.duplicatePhoneText}>This phone number has already been added</Text>
          )}
        </View>

        {driverAssignments.length > 0 && (
          <View style={styles.selectList}>
            {driverAssignments.map((assignment) => {
              const isExpanded = expandedDriver === assignment.id;
              const assignedVehicle = savedVehicles.find((v) => v.id === assignment.vehicleId);

              return (
                <View key={assignment.id}>
                  <Pressable
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setExpandedDriver(isExpanded ? null : assignment.id);
                    }}
                    style={[styles.selectCard, styles.selectCardActive]}
                  >
                    <View style={[styles.selectIconWrap, { backgroundColor: "rgba(74, 222, 128, 0.1)" }]}>
                      <Feather name="user" size={20} color={Colors.success} />
                    </View>
                    <View style={styles.selectInfo}>
                      {assignment.driverFirstName ? (
                        <>
                          <Text style={styles.selectName}>{assignment.driverFirstName} {assignment.driverLastName}</Text>
                          <Text style={styles.driverPhoneSub}>{assignment.driverPhone}</Text>
                        </>
                      ) : (
                        <Text style={styles.selectName}>{assignment.driverPhone}</Text>
                      )}
                      {!isExpanded && vehicleMode === "my" && assignedVehicle && (
                        <Text style={styles.assignmentPreview}>
                          {assignedVehicle.name}
                          {assignment.segmentFrom && assignment.segmentTo
                            ? ` | ${assignment.segmentFrom} \u2192 ${assignment.segmentTo}`
                            : ""}
                        </Text>
                      )}
                      {!isExpanded && vehicleMode === "driver" && (
                        <Text style={styles.assignmentPreview}>
                          Driver's vehicle
                          {assignment.segmentFrom && assignment.segmentTo
                            ? ` | ${assignment.segmentFrom} \u2192 ${assignment.segmentTo}`
                            : ""}
                        </Text>
                      )}
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setExpandedDriver(isExpanded ? null : assignment.id);
                        }}
                        hitSlop={8}
                      >
                        <Feather name={isExpanded ? "chevron-up" : "chevron-down"} size={18} color={Colors.primary} />
                      </Pressable>
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation?.();
                          removeDriver(assignment.id);
                        }}
                        hitSlop={8}
                      >
                        <Feather name="x" size={18} color={Colors.error} />
                      </Pressable>
                    </View>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.assignmentPanel}>
                      {vehicleMode === "my" && (
                      <View style={styles.assignmentField}>
                        <Text style={styles.assignmentLabel}>ASSIGNED VEHICLE</Text>
                        <View style={styles.assignmentChips}>
                          {selectedVehiclesList.map((v) => (
                            <Pressable
                              key={v.id}
                              onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                updateAssignment(assignment.id, "vehicleId", v.id);
                              }}
                              style={[
                                styles.vehicleChip,
                                assignment.vehicleId === v.id && styles.vehicleChipActive,
                              ]}
                            >
                              <Feather
                                name="truck"
                                size={12}
                                color={assignment.vehicleId === v.id ? Colors.black : Colors.primary}
                              />
                              <Text
                                style={[
                                  styles.vehicleChipText,
                                  assignment.vehicleId === v.id && styles.vehicleChipTextActive,
                                ]}
                              >
                                {v.name}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                      )}

                      {vehicleMode === "driver" && (
                        <View style={styles.infoNote}>
                          <Feather name="truck" size={14} color={Colors.primary} />
                          <Text style={styles.infoNoteText}>Vehicle will be provided by the driver</Text>
                        </View>
                      )}

                      {(allRoutePoints.length > 2 || tripType === "round-trip") && (
                        <View style={styles.assignmentField}>
                          <Text style={styles.assignmentLabel}>ROUTE SEGMENT</Text>
                          <View style={styles.segmentRow}>
                            <View style={styles.segmentField}>
                              <Text style={styles.segmentFieldLabel}>From</Text>
                              <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.segmentChips}
                              >
                                {allRoutePoints.map((p, i) => (
                                  <Pressable
                                    key={`from-${i}`}
                                    onPress={() => {
                                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                      updateAssignment(assignment.id, "segmentFrom", p);
                                    }}
                                    style={[
                                      styles.pointChip,
                                      assignment.segmentFrom === p && styles.pointChipActive,
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.pointChipText,
                                        assignment.segmentFrom === p && styles.pointChipTextActive,
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {p}
                                    </Text>
                                  </Pressable>
                                ))}
                              </ScrollView>
                            </View>
                            <View style={styles.segmentField}>
                              <Text style={styles.segmentFieldLabel}>To</Text>
                              <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.segmentChips}
                              >
                                {allRoutePoints.map((p, i) => (
                                  <Pressable
                                    key={`to-${i}`}
                                    onPress={() => {
                                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                      updateAssignment(assignment.id, "segmentTo", p);
                                    }}
                                    style={[
                                      styles.pointChip,
                                      assignment.segmentTo === p && styles.pointChipActive,
                                    ]}
                                  >
                                    <Text
                                      style={[
                                        styles.pointChipText,
                                        assignment.segmentTo === p && styles.pointChipTextActive,
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {p}
                                    </Text>
                                  </Pressable>
                                ))}
                              </ScrollView>
                            </View>
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}

        {driverAssignments.length === 0 && (
          <View style={styles.emptyStopsCard}>
            <Feather name="info" size={16} color={Colors.primary} />
            <Text style={styles.emptyStopsText}>
              No drivers added yet. Enter a phone number above to add a driver to this trip.
            </Text>
          </View>
        )}

        {tripType === "round-trip" && driverAssignments.length >= 2 && (
          <View style={styles.infoNote}>
            <Feather name="repeat" size={16} color={Colors.primary} />
            <Text style={styles.infoNoteText}>
              Round trip with multiple drivers: Assign one driver from start to end, and another driver from end back to start using the route segments above.
            </Text>
          </View>
        )}

        {driverAssignments.length > 1 && tripType !== "round-trip" && (
          <View style={styles.infoNote}>
            <Feather name="info" size={16} color={Colors.primary} />
            <Text style={styles.infoNoteText}>
              Multi-driver trip: Use route segments to define which part of the trip each driver covers.
            </Text>
          </View>
        )}
      </View>
    );
  };

  const getExceptionPlaceholder = () => {
    if (recurringFreq === "daily") return "DD / MM / YYYY";
    if (recurringFreq === "weekly") return "DD / MM / YYYY (week of)";
    return "MM / YYYY";
  };

  const getExceptionLabel = () => {
    if (recurringFreq === "daily") return "SKIP SPECIFIC DAYS";
    if (recurringFreq === "weekly") return "SKIP SPECIFIC WEEKS";
    return "SKIP SPECIFIC MONTHS";
  };

  const getExceptionHint = () => {
    if (recurringFreq === "daily") return "Add dates when no trip should run (e.g. holidays)";
    if (recurringFreq === "weekly") return "Add dates to skip the entire week containing that day";
    return "Add months to skip (e.g. vacation month)";
  };

  const addException = () => {
    const val = newException.trim();
    if (!val || recurringExceptions.includes(val)) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRecurringExceptions((prev) => [...prev, val]);
    setNewException("");
  };

  const removeException = (val: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRecurringExceptions((prev) => prev.filter((e) => e !== val));
  };

  const renderReturnTripSection = () => {
    if (tripType !== "round-trip" || scheduleType === "draft" || !scheduleType) return null;
    return (
      <View style={styles.returnTripSection}>
        <View style={styles.returnTripHeader}>
          <Feather name="corner-down-left" size={16} color={Colors.primary} />
          <Text style={styles.returnTripTitle}>RETURN TRIP</Text>
        </View>
        <View style={styles.formField}>
          <Text style={styles.fieldLabel}>START TIME</Text>
          <View style={styles.inputWrap}>
            <Feather name="clock" size={16} color={Colors.textMuted} />
            <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={returnTime} onChangeText={setReturnTime} keyboardType="number-pad" />
          </View>
        </View>
        <View style={styles.formField}>
          <View style={styles.optionalLabelRow}>
            <Text style={styles.fieldLabel}>END TIME</Text>
            <Text style={styles.optionalTag}>Optional</Text>
          </View>
          <View style={styles.inputWrap}>
            <Feather name="clock" size={16} color={Colors.textMuted} />
            <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={returnEndTime} onChangeText={setReturnEndTime} keyboardType="number-pad" />
          </View>
        </View>
      </View>
    );
  };

  const renderSchedule = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Schedule</Text>
        <Text style={styles.stepSubtitle}>When should this trip run?</Text>
      </View>
      <View style={styles.scheduleOptions}>
        {([
          { type: "now" as const, icon: "zap" as const, label: "Start Now", desc: "Trip starts immediately" },
          { type: "scheduled" as const, icon: "calendar" as const, label: "Schedule", desc: "Set a future date & time" },
          { type: "recurring" as const, icon: "repeat" as const, label: "Recurring", desc: "Daily, weekly, or monthly" },
          { type: "draft" as const, icon: "file-text" as const, label: "Save as Draft", desc: "Finish setup later" },
        ] as const).map((opt) => (
          <Pressable
            key={opt.type}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setScheduleType(opt.type); }}
            style={[styles.scheduleCard, scheduleType === opt.type && styles.scheduleCardActive]}
          >
            <View style={[styles.scheduleIconWrap, scheduleType === opt.type && styles.scheduleIconActive]}>
              <Feather name={opt.icon} size={20} color={scheduleType === opt.type ? Colors.black : Colors.primary} />
            </View>
            <View style={styles.scheduleInfo}>
              <Text style={[styles.scheduleLabel, scheduleType === opt.type && styles.scheduleLabelActive]}>{opt.label}</Text>
              <Text style={styles.scheduleDesc}>{opt.desc}</Text>
            </View>
            <View style={[styles.radio, scheduleType === opt.type && styles.radioActive]}>
              {scheduleType === opt.type && <View style={styles.radioInner} />}
            </View>
          </Pressable>
        ))}
      </View>

      {scheduleType === "scheduled" && (
        <View style={styles.dateTimeSection}>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>DATE</Text>
            <View style={styles.inputWrap}>
              <Feather name="calendar" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="DD / MM / YYYY" placeholderTextColor={Colors.textMuted} value={scheduleDate} onChangeText={setScheduleDate} keyboardType="number-pad" />
            </View>
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>START TIME</Text>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={scheduleTime} onChangeText={setScheduleTime} keyboardType="number-pad" />
            </View>
          </View>
          <View style={styles.formField}>
            <View style={styles.optionalLabelRow}>
              <Text style={styles.fieldLabel}>END TIME</Text>
              <Text style={styles.optionalTag}>Optional</Text>
            </View>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={endTime} onChangeText={setEndTime} keyboardType="number-pad" />
            </View>
          </View>
        </View>
      )}

      {scheduleType === "now" && (
        <View style={styles.dateTimeSection}>
          <View style={styles.formField}>
            <View style={styles.optionalLabelRow}>
              <Text style={styles.fieldLabel}>END TIME</Text>
              <Text style={styles.optionalTag}>Optional</Text>
            </View>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={endTime} onChangeText={setEndTime} keyboardType="number-pad" />
            </View>
          </View>
        </View>
      )}

      {scheduleType === "recurring" && (
        <View style={styles.recurringSection}>
          <Text style={styles.fieldLabel}>FREQUENCY</Text>
          <View style={styles.freqRow}>
            {(["daily", "weekly", "monthly"] as RecurringFreq[]).map((f) => (
              <Pressable key={f} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setRecurringFreq(f); setSkipDays([]); setRecurringExceptions([]); setNewException(""); }} style={[styles.freqChip, recurringFreq === f && styles.freqChipActive]}>
                <Text style={[styles.freqText, recurringFreq === f && styles.freqTextActive]}>{f.charAt(0).toUpperCase() + f.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.formField, { marginTop: 16 }]}>
            <Text style={styles.fieldLabel}>START TIME</Text>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={scheduleTime} onChangeText={setScheduleTime} keyboardType="number-pad" />
            </View>
          </View>
          <View style={styles.formField}>
            <View style={styles.optionalLabelRow}>
              <Text style={styles.fieldLabel}>END TIME</Text>
              <Text style={styles.optionalTag}>Optional</Text>
            </View>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput style={styles.input} placeholder="HH : MM" placeholderTextColor={Colors.textMuted} value={endTime} onChangeText={setEndTime} keyboardType="number-pad" />
            </View>
          </View>

          {recurringFreq === "daily" && (
            <View style={styles.exceptionsSection}>
              <Text style={styles.fieldLabel}>EXCEPTION DAYS</Text>
              <View style={styles.dayPickerRow}>
                {([ { key: "Sun", label: "S" }, { key: "Mon", label: "M" }, { key: "Tue", label: "T" }, { key: "Wed", label: "W" }, { key: "Thu", label: "T" }, { key: "Fri", label: "F" }, { key: "Sat", label: "S" } ] as const).map((d) => {
                  const active = !skipDays.includes(d.key);
                  return (
                    <Pressable
                      key={d.key}
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setSkipDays((prev) => prev.includes(d.key) ? prev.filter((x) => x !== d.key) : [...prev, d.key]);
                      }}
                      style={[styles.dayCircle, active && styles.dayCircleActive]}
                    >
                      <Text style={[styles.dayCircleText, active && styles.dayCircleTextActive]}>{d.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {skipDays.length > 0 && (
                <Text style={styles.skipDaysHint}>
                  Skipping: {skipDays.join(", ")}
                </Text>
              )}
            </View>
          )}

          {recurringFreq !== "daily" && (
            <View style={styles.exceptionsSection}>
              <View style={styles.optionalLabelRow}>
                <Text style={styles.fieldLabel}>{getExceptionLabel()}</Text>
                <Text style={styles.optionalTag}>Optional</Text>
              </View>
              <Text style={styles.exceptionHint}>{getExceptionHint()}</Text>
              <View style={styles.addStopRow}>
                <View style={styles.addStopInputWrap}>
                  <Feather name="calendar" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.addStopInput}
                    placeholder={getExceptionPlaceholder()}
                    placeholderTextColor={Colors.textMuted}
                    value={newException}
                    onChangeText={setNewException}
                    keyboardType="number-pad"
                    onSubmitEditing={addException}
                  />
                </View>
                <Pressable
                  onPress={addException}
                  disabled={!newException.trim()}
                  style={[styles.addStopBtn, !newException.trim() && styles.addStopBtnDisabled]}
                >
                  <Feather name="plus" size={20} color={Colors.black} />
                </Pressable>
              </View>
              {recurringExceptions.length > 0 && (
                <View style={styles.exceptionChips}>
                  {recurringExceptions.map((ex) => (
                    <View key={ex} style={styles.exceptionChip}>
                      <Feather name="x-circle" size={14} color={Colors.error} />
                      <Text style={styles.exceptionChipText}>{ex}</Text>
                      <Pressable onPress={() => removeException(ex)} hitSlop={8}>
                        <Feather name="x" size={14} color={Colors.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>
      )}

      {renderReturnTripSection()}
    </View>
  );

  const renderJoinCode = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Join Code</Text>
        <Text style={styles.stepSubtitle}>Share this code so passengers can join your trip</Text>
      </View>
      <View style={styles.codeCard}>
        <Text style={styles.codeLabel}>YOUR TRIP CODE</Text>
        <Text style={styles.codeText}>{joinCode}</Text>
        <View style={styles.codeActions}>
          <Pressable onPress={copyCode} style={({ pressed }) => [styles.codeActionBtn, pressed && styles.codeActionPressed]}>
            <Feather name={codeCopied ? "check" : "copy"} size={18} color={Colors.primary} />
            <Text style={styles.codeActionText}>{codeCopied ? "Copied" : "Copy"}</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.codeInfoCard}>
        <Feather name="info" size={16} color={Colors.primary} />
        <Text style={styles.codeInfoText}>
          Passengers will use this code to join your trip and submit their pickup and drop-off locations.
        </Text>
      </View>
    </View>
  );

  const renderReview = () => {
    const vehicles = savedVehicles.filter((v) => selectedVehicles.includes(v.id));

    return (
      <View style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Review Trip</Text>
          <Text style={styles.stepSubtitle}>Confirm everything looks good</Text>
        </View>
        <View style={styles.reviewCard}>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>TRIP</Text>
            <Text style={styles.reviewValue}>{tripName || "Unnamed Trip"}</Text>
            <Text style={styles.reviewMeta}>{tripType === "round-trip" ? "Round Trip" : "One-way"}</Text>
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>ROUTE</Text>
            <View style={styles.reviewRoute}>
              <View style={styles.reviewRouteItem}>
                <View style={[styles.reviewDot, { backgroundColor: Colors.success }]} />
                <Text style={styles.reviewValue}>{pickupHub}</Text>
              </View>
              {stopPoints.map((sp) => (
                <View key={sp.id}>
                  <View style={styles.reviewRouteLine} />
                  <View style={styles.reviewRouteItem}>
                    <View style={[styles.reviewDot, { backgroundColor: getStopDotColor(sp.type) }]} />
                    <View>
                      <Text style={styles.reviewValue}>{sp.name}</Text>
                      <Text style={styles.reviewMeta}>
                        {getStopLabel(sp.type)}
                        {sp.riderFirstName ? ` \u00B7 ${sp.riderFirstName} ${sp.riderLastName}` : ""}
                        {sp.riderPhone ? ` \u00B7 ${sp.riderPhone}` : ""}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
              <View style={styles.reviewRouteLine} />
              <View style={styles.reviewRouteItem}>
                <View style={[styles.reviewDot, { backgroundColor: Colors.primary }]} />
                <Text style={styles.reviewValue}>{dropoffHub}</Text>
              </View>
            </View>
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>VEHICLES</Text>
            {vehicleMode === "driver" ? (
              <Text style={styles.reviewValue}>Provided by driver(s)</Text>
            ) : (
              vehicles.map((v) => (
                <Text key={v.id} style={styles.reviewValue}>{v.name} ({v.seats} seats)</Text>
              ))
            )}
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>DRIVER ASSIGNMENTS</Text>
            {driverAssignments.map((assignment) => {
              const vehicle = savedVehicles.find((v) => v.id === assignment.vehicleId);
              return (
                <View key={assignment.id} style={styles.reviewDriverRow}>
                  {assignment.driverFirstName ? (
                    <>
                      <Text style={styles.reviewValue}>{assignment.driverFirstName} {assignment.driverLastName}</Text>
                      <Text style={styles.reviewMeta}>{assignment.driverPhone}</Text>
                    </>
                  ) : (
                    <Text style={styles.reviewValue}>{assignment.driverPhone}</Text>
                  )}
                  {vehicleMode === "my" && vehicle ? (
                    <Text style={styles.reviewMeta}>
                      {vehicle.name}
                      {assignment.segmentFrom && assignment.segmentTo
                        ? ` | ${assignment.segmentFrom} \u2192 ${assignment.segmentTo}`
                        : ""}
                    </Text>
                  ) : vehicleMode === "driver" ? (
                    <Text style={styles.reviewMeta}>
                      Driver's vehicle
                      {assignment.segmentFrom && assignment.segmentTo
                        ? ` | ${assignment.segmentFrom} \u2192 ${assignment.segmentTo}`
                        : ""}
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>SCHEDULE</Text>
            <Text style={styles.reviewValue}>
              {scheduleType === "now"
                ? "Starts immediately"
                : scheduleType === "scheduled"
                  ? `${scheduleDate || "Date TBD"} at ${scheduleTime || "Time TBD"}`
                  : scheduleType === "recurring"
                    ? `${recurringFreq.charAt(0).toUpperCase() + recurringFreq.slice(1)} at ${scheduleTime || "Time TBD"}`
                    : "Draft (not scheduled)"}
            </Text>
            {endTime ? (
              <Text style={styles.reviewMeta}>Ends at {endTime}</Text>
            ) : null}
            {scheduleType === "recurring" && recurringFreq === "daily" && skipDays.length > 0 && (
              <Text style={styles.reviewMeta}>
                Skips: {skipDays.join(", ")}
              </Text>
            )}
            {scheduleType === "recurring" && recurringFreq !== "daily" && recurringExceptions.length > 0 && (
              <Text style={styles.reviewMeta}>
                Skips: {recurringExceptions.join(", ")}
              </Text>
            )}
            {tripType === "round-trip" && returnTime ? (
              <Text style={styles.reviewMeta}>
                Return: {returnTime}{returnEndTime ? ` - ${returnEndTime}` : ""}
              </Text>
            ) : null}
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>JOIN CODE</Text>
            <Text style={[styles.reviewValue, { color: Colors.primary }]}>{joinCode}</Text>
          </View>
        </View>
      </View>
    );
  };

  if (tripCreated) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View style={[styles.successScreen, { paddingTop: (insets.top || webTopInset) + 40 }]}>
          <View style={styles.successIconWrap}>
            <Feather name="check" size={40} color={Colors.black} />
          </View>
          <Text style={styles.successTitle}>Trip Created</Text>
          <Text style={styles.successSubtitle}>Your trip is ready. Share the join code with your passengers.</Text>
          <View style={styles.successCodeCard}>
            <Text style={styles.successCodeLabel}>JOIN CODE</Text>
            <Text style={styles.successCode}>{joinCode}</Text>
            <View style={styles.successCodeActions}>
              <Pressable onPress={copyCode} style={styles.successActionBtn}>
                <Feather name={codeCopied ? "check" : "copy"} size={18} color={Colors.primary} />
                <Text style={styles.successActionText}>{codeCopied ? "Copied" : "Copy Code"}</Text>
              </Pressable>
              <Pressable onPress={shareCode} style={styles.successActionBtn}>
                <Feather name="share-2" size={18} color={Colors.primary} />
                <Text style={styles.successActionText}>Share</Text>
              </Pressable>
            </View>
          </View>
          <Pressable onPress={() => { resetForm(); router.navigate("/"); }} style={({ pressed }) => [styles.doneHomeBtn, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
            <Text style={styles.doneHomeBtnText}>Done</Text>
          </Pressable>
          <Pressable onPress={resetForm} style={({ pressed }) => [styles.newTripBtn, pressed && styles.newTripBtnPressed]}>
            <Feather name="plus" size={18} color={Colors.primary} />
            <Text style={styles.newTripBtnText}>Create Another Trip</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const stepTitles = [
    "Trip Details", "Pickup Hub", "Drop-off Hub", "Stop Points",
    "Vehicles", "Drivers", "Schedule", "Join Code", "Review",
  ];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: (insets.top || webTopInset) + 8 }]}>
        {step > 1 ? (
          <Pressable onPress={goBack} style={styles.headerBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color={Colors.text} />
          </Pressable>
        ) : (
          <View style={styles.headerBtn} />
        )}
        <View style={styles.progressContainer}>
          <Text style={styles.headerTitle}>{stepTitles[step - 1]}</Text>
          <View style={styles.progressSegments}>
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.progressSegment,
                  i < step && styles.progressSegmentActive,
                ]}
              />
            ))}
          </View>
        </View>
        <View style={styles.headerBtn} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && renderStep1()}
        {step === 2 && renderHubStep("Where does it start?", "Set the main pickup point or hub for this trip.", pickupHub, setPickupHub, "Search for pickup location...", RECENT_PICKUP_HUBS, Colors.success)}
        {step === 3 && renderHubStep("Where does it end?", "Set the main drop-off point or hub for this trip.", dropoffHub, setDropoffHub, "Search for drop-off location...", RECENT_DROPOFF_HUBS, Colors.primary)}
        {step === 4 && renderStopPoints()}
        {step === 5 && renderVehicles()}
        {step === 6 && renderDrivers()}
        {step === 7 && renderSchedule()}
        {step === 8 && renderJoinCode()}
        {step === 9 && renderReview()}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Platform.OS === "web" ? 10 : Math.max(insets.bottom, 16) }]}>
        {step < TOTAL_STEPS ? (
          <Pressable
            onPress={goNext}
            disabled={!canProceedForStep()}
            style={({ pressed }) => [
              styles.nextBtn,
              pressed && styles.nextBtnPressed,
              !canProceedForStep() && styles.nextBtnDisabled,
            ]}
          >
            <Text style={styles.nextBtnText}>
              {step === 4 ? (stopPoints.length > 0 ? "Continue" : "Skip & Continue") : step === 8 ? "Review Trip" : "Continue"}
            </Text>
            <Feather name="arrow-right" size={18} color={Colors.black} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleCreate}
            style={({ pressed }) => [styles.nextBtn, pressed && styles.nextBtnPressed]}
          >
            <Feather name="check" size={18} color={Colors.black} />
            <Text style={styles.nextBtnText}>Create Trip</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, gap: 8 },
  headerBtn: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.text, textAlign: "center" },
  progressContainer: { flex: 1, gap: 8, alignItems: "center" },
  progressSegments: { flexDirection: "row", gap: 3, width: "100%" },
  progressSegment: { flex: 1, height: 3, borderRadius: 1.5, backgroundColor: Colors.surface },
  progressSegmentActive: { backgroundColor: Colors.primary },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  stepContent: { gap: 24 },
  stepHeader: { gap: 6, marginBottom: 4 },
  stepTitle: { fontSize: 26, fontFamily: "Outfit_700Bold", color: Colors.text },
  stepSubtitle: { fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.textMuted, lineHeight: 22 },
  formField: { gap: 8 },
  fieldLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.2, marginLeft: 2 },
  inputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 16, height: 52, gap: 12 },
  input: { flex: 1, fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.text, outlineStyle: "none" as any },
  typeRow: { flexDirection: "row", gap: 12 },
  typeCard: { flex: 1, backgroundColor: Colors.surface, borderRadius: 14, padding: 20, alignItems: "center", gap: 10, borderWidth: 1.5, borderColor: "transparent" },
  typeCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.06)" },
  typeLabel: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.textSecondary },
  typeLabelActive: { color: Colors.text },
  typeDesc: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  hubSearchWrap: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, paddingHorizontal: 16, height: 56, gap: 12, borderWidth: 1, borderColor: Colors.border },
  hubSearchDot: { width: 12, height: 12, borderRadius: 6 },
  hubSearchInput: { flex: 1, fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.text, outlineStyle: "none" as any },
  pinOnMapCard: { backgroundColor: Colors.surface, borderRadius: 16, paddingVertical: 32, alignItems: "center", justifyContent: "center", gap: 10, borderWidth: 1, borderColor: Colors.border, borderStyle: "dashed" },
  pinOnMapText: { fontSize: 12, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.5 },
  recentHubsSection: { gap: 12 },
  recentHubsLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.2, marginLeft: 2 },
  recentHubsList: { gap: 10 },
  recentHubCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 14, borderWidth: 1.5, borderColor: "transparent" },
  recentHubCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.04)" },
  recentHubIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center" },
  recentHubIconActive: { backgroundColor: Colors.primary },
  recentHubInfo: { flex: 1, gap: 3 },
  recentHubName: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.text },
  recentHubAddress: { fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textMuted },

  routePreview: { backgroundColor: Colors.surface, borderRadius: 16, padding: 18 },
  routePreviewItem: { flexDirection: "row", alignItems: "center", gap: 12 },
  routePreviewDot: { width: 12, height: 12, borderRadius: 6 },
  routePreviewText: { flex: 1, fontSize: 15, fontFamily: "Outfit_500Medium", color: Colors.text },
  routePreviewType: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  routePreviewTag: { fontSize: 10, fontFamily: "Outfit_700Bold", color: Colors.textMuted, letterSpacing: 1, backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  routePreviewLine: { width: 2, height: 20, backgroundColor: Colors.border, marginLeft: 5, marginVertical: 2 },

  addStopSection: { gap: 10 },
  stopTypeRow: { flexDirection: "row", gap: 10 },
  stopTypeChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 10, backgroundColor: Colors.surface },
  stopTypeChipActive: { backgroundColor: Colors.primary },
  stopTypeText: { fontSize: 14, fontFamily: "Outfit_500Medium", color: Colors.textMuted },
  stopTypeTextActive: { color: Colors.black },
  riderInfoCard: { backgroundColor: Colors.surface, borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: Colors.border },
  riderInfoHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  riderInfoTitle: { fontSize: 13, fontFamily: "Outfit_600SemiBold", color: Colors.primary },
  riderFieldRow: { flexDirection: "row", gap: 10 },
  riderField: { gap: 4 },
  riderInputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.background, borderRadius: 10, paddingHorizontal: 12, height: 44, gap: 8, borderWidth: 1, borderColor: Colors.border },
  riderInput: { flex: 1, fontSize: 14, fontFamily: "Outfit_400Regular", color: Colors.text, outlineStyle: "none" as any },
  addStopRow: { flexDirection: "row", gap: 10 },
  addStopInputWrap: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 12, paddingHorizontal: 16, height: 50, gap: 10, borderWidth: 1, borderColor: Colors.border },
  addStopInput: { flex: 1, fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.text, outlineStyle: "none" as any },
  addStopBtn: { width: 50, height: 50, borderRadius: 12, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  addStopBtnDisabled: { opacity: 0.4 },
  emptyStopsCard: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(255, 107, 53, 0.08)", borderRadius: 12, padding: 14 },
  emptyStopsText: { flex: 1, fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textSecondary, lineHeight: 19 },

  vehicleModeRow: { flexDirection: "row", gap: 12 },
  vehicleModeCard: { flex: 1, backgroundColor: Colors.surface, borderRadius: 16, padding: 20, alignItems: "center", gap: 10, borderWidth: 1.5, borderColor: "transparent" },
  vehicleModeCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.06)" },
  vehicleModeIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center" },
  vehicleModeIconActive: { backgroundColor: Colors.primary },
  vehicleModeTitle: { fontSize: 14, fontFamily: "Outfit_600SemiBold", color: Colors.textSecondary, textAlign: "center" },
  vehicleModeTitleActive: { color: Colors.text },
  vehicleModeDesc: { fontSize: 11, fontFamily: "Outfit_400Regular", color: Colors.textMuted, textAlign: "center", lineHeight: 16 },

  selectList: { gap: 10 },
  selectCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 14, borderWidth: 1.5, borderColor: "transparent" },
  selectCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.04)" },
  selectIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center" },
  selectInfo: { flex: 1, gap: 3 },
  selectName: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.text },
  selectMeta: { fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  checkbox: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  checkboxActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  addDriverSection: { gap: 10 },
  duplicatePhoneText: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.error, marginTop: 2 },

  driverPhoneSub: { fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textMuted, marginTop: 1 },
  assignmentPreview: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.primary, marginTop: 2 },

  assignmentPanel: { backgroundColor: Colors.surface, marginTop: -1, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, paddingHorizontal: 16, paddingVertical: 14, gap: 16, borderWidth: 1.5, borderTopWidth: 0, borderColor: Colors.primary },
  assignmentField: { gap: 8 },
  assignmentLabel: { fontSize: 10, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.2 },
  assignmentChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  vehicleChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  vehicleChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  vehicleChipText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.textSecondary },
  vehicleChipTextActive: { color: Colors.black },

  segmentRow: { gap: 10 },
  segmentField: { gap: 6 },
  segmentFieldLabel: { fontSize: 12, fontFamily: "Outfit_500Medium", color: Colors.textSecondary },
  segmentChips: { gap: 6, paddingRight: 8 },
  pointChip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 8, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  pointChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  pointChipText: { fontSize: 12, fontFamily: "Outfit_500Medium", color: Colors.textSecondary, maxWidth: 120 },
  pointChipTextActive: { color: Colors.black },

  infoNote: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(255, 107, 53, 0.08)", borderRadius: 12, padding: 14 },
  infoNoteText: { flex: 1, fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textSecondary, lineHeight: 19 },

  scheduleOptions: { gap: 10 },
  scheduleCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.surface, borderRadius: 14, padding: 16, gap: 14, borderWidth: 1.5, borderColor: "transparent" },
  scheduleCardActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.04)" },
  scheduleIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center" },
  scheduleIconActive: { backgroundColor: Colors.primary },
  scheduleInfo: { flex: 1, gap: 2 },
  scheduleLabel: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.text },
  scheduleLabelActive: { color: Colors.text },
  scheduleDesc: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  radioActive: { borderColor: Colors.primary },
  radioInner: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  optionalLabelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  optionalTag: { fontSize: 10, fontFamily: "Outfit_500Medium", color: Colors.textMuted, backgroundColor: "rgba(255,255,255,0.06)", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: "hidden" },
  dateTimeSection: { gap: 14, marginTop: 8 },
  recurringSection: { marginTop: 8, gap: 8 },
  returnTripSection: { marginTop: 20, gap: 14, borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 20 },
  returnTripHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  returnTripTitle: { fontSize: 13, fontFamily: "Outfit_700Bold", color: Colors.primary, letterSpacing: 1.2 },
  exceptionsSection: { marginTop: 16, gap: 8 },
  dayPickerRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  dayCircle: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  dayCircleActive: { borderColor: Colors.primary, backgroundColor: "rgba(255, 107, 53, 0.12)" },
  dayCircleText: { fontSize: 14, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted },
  dayCircleTextActive: { color: Colors.primary },
  skipDaysHint: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.textMuted, marginTop: 4 },
  exceptionHint: { fontSize: 12, fontFamily: "Outfit_400Regular", color: Colors.textMuted, marginBottom: 4 },
  exceptionChips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  exceptionChip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(239, 68, 68, 0.08)", borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: "rgba(239, 68, 68, 0.2)" },
  exceptionChipText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.text },
  freqRow: { flexDirection: "row", gap: 10 },
  freqChip: { flex: 1, paddingVertical: 12, borderRadius: 12, backgroundColor: Colors.surface, alignItems: "center" },
  freqChipActive: { backgroundColor: Colors.primary },
  freqText: { fontSize: 14, fontFamily: "Outfit_500Medium", color: Colors.textMuted },
  freqTextActive: { color: Colors.black },

  codeCard: { backgroundColor: Colors.surface, borderRadius: 20, padding: 28, alignItems: "center", gap: 8, borderWidth: 1, borderColor: Colors.border },
  codeLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.5 },
  codeText: { fontSize: 32, fontFamily: "Outfit_700Bold", color: Colors.primary, letterSpacing: 4, marginVertical: 8 },
  codeActions: { flexDirection: "row", gap: 16, marginTop: 8 },
  codeActionBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 18, backgroundColor: Colors.background, borderRadius: 12 },
  codeActionPressed: { opacity: 0.7 },
  codeActionText: { fontSize: 14, fontFamily: "Outfit_500Medium", color: Colors.primary },
  shareOptions: { gap: 10 },
  shareRow: { flexDirection: "row", gap: 12 },
  shareBtn: { flex: 1, backgroundColor: Colors.surface, borderRadius: 14, paddingVertical: 18, alignItems: "center", gap: 10 },
  shareBtnPressed: { opacity: 0.8 },
  shareIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  shareBtnText: { fontSize: 13, fontFamily: "Outfit_500Medium", color: Colors.textSecondary },
  codeInfoCard: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(255, 107, 53, 0.08)", borderRadius: 12, padding: 14 },
  codeInfoText: { flex: 1, fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textSecondary, lineHeight: 19 },

  reviewCard: { backgroundColor: Colors.surface, borderRadius: 18, padding: 22 },
  reviewSection: { gap: 4, paddingVertical: 4 },
  reviewLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.2 },
  reviewValue: { fontSize: 16, fontFamily: "Outfit_500Medium", color: Colors.text },
  reviewMeta: { fontSize: 13, fontFamily: "Outfit_400Regular", color: Colors.textMuted },
  reviewDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 12 },
  reviewRoute: { gap: 4, marginTop: 4 },
  reviewRouteItem: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewDot: { width: 10, height: 10, borderRadius: 5 },
  reviewRouteLine: { width: 2, height: 16, backgroundColor: Colors.border, marginLeft: 4 },
  reviewDriverRow: { marginBottom: 6 },

  bottomBar: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.background },
  nextBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 17, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  nextBtnPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.black },

  successScreen: { flex: 1, alignItems: "center", paddingHorizontal: 24, gap: 12 },
  successIconWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.success, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  successTitle: { fontSize: 28, fontFamily: "Outfit_700Bold", color: Colors.text },
  successSubtitle: { fontSize: 15, fontFamily: "Outfit_400Regular", color: Colors.textMuted, textAlign: "center", lineHeight: 22 },
  successCodeCard: { backgroundColor: Colors.surface, borderRadius: 18, padding: 24, alignItems: "center", gap: 8, width: "100%", marginTop: 16 },
  successCodeLabel: { fontSize: 11, fontFamily: "Outfit_600SemiBold", color: Colors.textMuted, letterSpacing: 1.5 },
  successCode: { fontSize: 28, fontFamily: "Outfit_700Bold", color: Colors.primary, letterSpacing: 3 },
  successCodeActions: { flexDirection: "row", gap: 16, marginTop: 8 },
  successActionBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 16, backgroundColor: Colors.background, borderRadius: 12 },
  successActionText: { fontSize: 14, fontFamily: "Outfit_500Medium", color: Colors.primary },
  doneHomeBtn: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 17, paddingHorizontal: 60, marginTop: 24, alignItems: "center" },
  doneHomeBtnText: { fontSize: 17, fontFamily: "Outfit_600SemiBold", color: Colors.black },
  newTripBtn: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 14, paddingHorizontal: 24, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.primary, marginTop: 12 },
  newTripBtnPressed: { opacity: 0.8 },
  newTripBtnText: { fontSize: 15, fontFamily: "Outfit_600SemiBold", color: Colors.primary },
});
