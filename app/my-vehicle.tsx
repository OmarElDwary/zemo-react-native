import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { useUser } from "@/contexts/UserContext";
import { apiRequest, queryClient } from "@/lib/query-client";

type VehicleType = "Car" | "Micro" | "Mini" | "Bus";

interface Vehicle {
  id: string;
  ownerPhone: string;
  name: string;
  plateLetters: string;
  plateNumbers: string;
  seats: string;
  type: VehicleType;
  isDefault: boolean;
  createdAt: string;
}

const VEHICLE_TYPE_ICONS: Record<VehicleType, { name: string; family: "mci" | "feather" }> = {
  Car: { name: "car-side", family: "mci" },
  Micro: { name: "van-passenger", family: "mci" },
  Mini: { name: "bus-side", family: "mci" },
  Bus: { name: "bus-articulated-front", family: "mci" },
};

const VEHICLE_TYPES: VehicleType[] = ["Car", "Micro", "Mini", "Bus"];

function VehicleIcon({ type, size, color }: { type: VehicleType; size: number; color: string }) {
  const icon = VEHICLE_TYPE_ICONS[type];
  return <MaterialCommunityIcons name={icon.name as any} size={size} color={color} />;
}

export default function MyVehicleScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const { phone } = useUser();

  const vehiclesQuery = useQuery<Vehicle[]>({
    queryKey: [`/api/vehicles?phone=${encodeURIComponent(phone)}`],
    enabled: !!phone,
  });

  const vehicles = vehiclesQuery.data ?? [];

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [vehicleName, setVehicleName] = useState("");
  const [plateLetters, setPlateLetters] = useState("");
  const [plateNumbers, setPlateNumbers] = useState("");
  const [seats, setSeats] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("Car");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async (data: { ownerPhone: string; name: string; plateLetters: string; plateNumbers: string; seats: string; type: VehicleType; isDefault: boolean }) => {
      await apiRequest("POST", "/api/vehicles", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; plateLetters?: string; plateNumbers?: string; seats?: string; type?: VehicleType; isDefault?: boolean }) => {
      await apiRequest("PATCH", `/api/vehicles/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/vehicles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
    },
  });

  const resetForm = () => {
    setVehicleName("");
    setPlateLetters("");
    setPlateNumbers("");
    setSeats("");
    setVehicleType("Car");
    setEditingId(null);
  };

  const openAddForm = () => {
    resetForm();
    setEditingId(null);
    setShowAddForm(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const closeForm = () => {
    setShowAddForm(false);
    resetForm();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const startEdit = (vehicle: Vehicle) => {
    setVehicleName(vehicle.name);
    setPlateLetters(vehicle.plateLetters);
    setPlateNumbers(vehicle.plateNumbers);
    setSeats(vehicle.seats);
    setVehicleType(vehicle.type);
    setEditingId(vehicle.id);
    setShowAddForm(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const saveVehicle = () => {
    if (!vehicleName.trim() || !plateLetters.trim() || !plateNumbers.trim()) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    if (editingId) {
      updateMutation.mutate({
        id: editingId,
        name: vehicleName.trim(),
        plateLetters: plateLetters.trim(),
        plateNumbers: plateNumbers.trim(),
        seats: seats || "4",
        type: vehicleType,
      });
    } else {
      createMutation.mutate({
        ownerPhone: phone,
        name: vehicleName.trim(),
        plateLetters: plateLetters.trim(),
        plateNumbers: plateNumbers.trim(),
        seats: seats || "4",
        type: vehicleType,
        isDefault: vehicles.length === 0,
      });
    }

    setShowAddForm(false);
    resetForm();
  };

  const deleteVehicle = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setDeleteConfirmId(id);
  };

  const confirmDelete = () => {
    if (deleteConfirmId) {
      deleteMutation.mutate(deleteConfirmId);
      if (editingId === deleteConfirmId) closeForm();
      setDeleteConfirmId(null);
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const canSave = vehicleName.trim() && plateLetters.trim() && plateNumbers.trim() && !isSaving;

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
          <Text style={styles.topTitle}>My Vehicles</Text>
          <Pressable
            onPress={showAddForm ? closeForm : openAddForm}
            style={styles.addBtn}
            hitSlop={12}
          >
            <Feather
              name={showAddForm ? "x" : "plus"}
              size={22}
              color={Colors.primary}
            />
          </Pressable>
        </View>

        {showAddForm && (
          <View style={styles.addFormCard}>
            <Text style={styles.formTitle}>{editingId ? "Edit Vehicle" : "Add New Vehicle"}</Text>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>VEHICLE NAME</Text>
              <View style={styles.inputWrap}>
                <Feather name="truck" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Toyota Camry"
                  placeholderTextColor={Colors.textMuted}
                  value={vehicleName}
                  onChangeText={setVehicleName}
                />
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>NUMBER PLATE</Text>
              <View style={styles.plateRow}>
                <View style={styles.plateSection}>
                  <Text style={styles.plateSectionLabel}>Letters (max 3)</Text>
                  <View style={styles.plateInputWrap}>
                    <TextInput
                      style={styles.plateInput}
                      placeholder="أ ب ج"
                      placeholderTextColor={Colors.textMuted}
                      value={plateLetters}
                      onChangeText={(t) => {
                        const cleaned = t.replace(/[^٠-٩a-zA-Zأ-يء-ئ\s]/g, "");
                        if (cleaned.replace(/\s/g, "").length <= 3) setPlateLetters(cleaned);
                      }}
                      textAlign="center"
                    />
                  </View>
                </View>
                <View style={styles.plateDivider} />
                <View style={styles.plateSection}>
                  <Text style={styles.plateSectionLabel}>Numbers (max 4)</Text>
                  <View style={styles.plateInputWrap}>
                    <TextInput
                      style={styles.plateInput}
                      placeholder="1234"
                      placeholderTextColor={Colors.textMuted}
                      value={plateNumbers}
                      onChangeText={(t) => {
                        const nums = t.replace(/[^0-9٠-٩]/g, "");
                        if (nums.length <= 4) setPlateNumbers(nums);
                      }}
                      keyboardType="number-pad"
                      textAlign="center"
                    />
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formField, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>SEATS</Text>
                <View style={styles.inputWrap}>
                  <Feather name="users" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="4"
                    placeholderTextColor={Colors.textMuted}
                    value={seats}
                    onChangeText={(t) => {
                      const nums = t.replace(/[^0-9]/g, "");
                      if (nums.length <= 3) setSeats(nums);
                    }}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>VEHICLE TYPE</Text>
              <View style={styles.typeGrid}>
                {VEHICLE_TYPES.map((type) => (
                  <Pressable
                    key={type}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setVehicleType(type);
                    }}
                    style={[
                      styles.typeCard,
                      vehicleType === type && styles.typeCardActive,
                    ]}
                  >
                    <VehicleIcon
                      type={type}
                      size={28}
                      color={vehicleType === type ? Colors.black : Colors.primary}
                    />
                    <Text
                      style={[
                        styles.typeCardText,
                        vehicleType === type && styles.typeCardTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Pressable
              onPress={saveVehicle}
              disabled={!canSave}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.saveBtnPressed,
                !canSave && styles.saveBtnDisabled,
              ]}
            >
              <Text style={[styles.saveBtnText, !canSave && styles.saveBtnTextDisabled]}>
                {editingId ? "Update Vehicle" : "Save Vehicle"}
              </Text>
            </Pressable>
          </View>
        )}

        <View style={styles.vehicleList}>
          {vehiclesQuery.isLoading && (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          )}
          {!vehiclesQuery.isLoading && vehicles.length === 0 && (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="car-off" size={40} color={Colors.textMuted} />
              <Text style={styles.emptyText}>No vehicles added yet</Text>
            </View>
          )}
          {vehicles.map((vehicle) => (
            <View key={vehicle.id} style={styles.vehicleCard}>
              <View style={styles.vehicleIconWrap}>
                <VehicleIcon type={vehicle.type} size={26} color={Colors.primary} />
              </View>

              <View style={styles.vehicleInfo}>
                <View style={styles.vehicleNameRow}>
                  <Text style={styles.vehicleName}>{vehicle.name}</Text>
                  {vehicle.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultText}>Default</Text>
                    </View>
                  )}
                </View>

                <View style={styles.plateDisplay}>
                  <Text style={styles.plateDisplayLetters}>{vehicle.plateLetters}</Text>
                  <View style={styles.plateDisplayDivider} />
                  <Text style={styles.plateDisplayNumbers}>{vehicle.plateNumbers}</Text>
                </View>

                <View style={styles.vehicleDetails}>
                  <View style={styles.detailItem}>
                    <Feather name="users" size={12} color={Colors.textMuted} />
                    <Text style={styles.detailText}>{vehicle.seats} seats</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <VehicleIcon type={vehicle.type} size={13} color={Colors.textMuted} />
                    <Text style={styles.detailText}>{vehicle.type}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.vehicleActions}>
                <Pressable
                  onPress={() => startEdit(vehicle)}
                  style={styles.vehicleActionBtn}
                  hitSlop={8}
                >
                  <Feather name="edit-2" size={16} color={Colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => deleteVehicle(vehicle.id)}
                  style={styles.vehicleActionBtn}
                  hitSlop={8}
                >
                  <Feather name="trash-2" size={16} color={Colors.error} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <Feather name="info" size={18} color={Colors.primary} />
          <Text style={styles.infoText}>
            Your default vehicle will be automatically assigned when you drive
            for a trip. You can change it anytime.
          </Text>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>

      <Modal
        visible={deleteConfirmId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirmId(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconWrap}>
              <Feather name="trash-2" size={28} color={Colors.error} />
            </View>
            <Text style={styles.modalTitle}>Delete Vehicle</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to delete this vehicle?
            </Text>
            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setDeleteConfirmId(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalDeleteBtn}
                onPress={confirmDelete}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 20,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  addFormCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 20,
    marginBottom: 24,
    gap: 16,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  formTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    marginBottom: 4,
  },
  formField: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.2,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
    outlineStyle: "none" as any,
  },
  plateRow: {
    flexDirection: "row",
    gap: 0,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.background,
  },
  plateSection: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    gap: 4,
  },
  plateSectionLabel: {
    fontSize: 10,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  plateInputWrap: {
    width: "100%",
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  plateInput: {
    width: "100%",
    fontSize: 18,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    textAlign: "center",
    outlineStyle: "none" as any,
  },
  plateDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  formRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeGrid: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  typeCard: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  typeCardActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  typeCardText: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
  },
  typeCardTextActive: {
    color: Colors.black,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  saveBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  saveBtnDisabled: {
    backgroundColor: Colors.border,
  },
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  saveBtnTextDisabled: {
    color: Colors.textMuted,
  },
  vehicleList: {
    gap: 14,
  },
  emptyState: {
    alignItems: "center",
    gap: 12,
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  vehicleCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    gap: 14,
    alignItems: "flex-start",
  },
  vehicleIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  vehicleInfo: {
    flex: 1,
    gap: 8,
  },
  vehicleNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  vehicleName: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  defaultBadge: {
    backgroundColor: "rgba(74, 222, 128, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  defaultText: {
    fontSize: 11,
    fontFamily: "Outfit_500Medium",
    color: Colors.success,
  },
  plateDisplay: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignSelf: "flex-start",
    gap: 0,
  },
  plateDisplayLetters: {
    fontSize: 13,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
    paddingRight: 8,
  },
  plateDisplayDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.border,
  },
  plateDisplayNumbers: {
    fontSize: 13,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    paddingLeft: 8,
  },
  vehicleDetails: {
    flexDirection: "row",
    gap: 14,
    flexWrap: "wrap",
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  detailText: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  vehicleActions: {
    gap: 10,
  },
  vehicleActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "rgba(255, 107, 53, 0.08)",
    borderRadius: 14,
    padding: 16,
    marginTop: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 40,
  },
  modalBox: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  modalDeleteBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.error,
    alignItems: "center",
    justifyContent: "center",
  },
  modalDeleteText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: "#fff",
  },
});
