import {
  StyleSheet,
  View,
  Text,
  TextInput,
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

const SAVED_VEHICLES = [
  {
    id: "1",
    name: "Toyota Hiace",
    plate: "ABC 1234",
    color: "White",
    seats: 8,
    type: "Van",
    isDefault: true,
  },
  {
    id: "2",
    name: "Hyundai H1",
    plate: "XYZ 5678",
    color: "Silver",
    seats: 6,
    type: "Van",
    isDefault: false,
  },
];

export default function MyVehicleScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const [showAddForm, setShowAddForm] = useState(false);
  const [vehicleName, setVehicleName] = useState("");
  const [plate, setPlate] = useState("");
  const [vehicleColor, setVehicleColor] = useState("");
  const [seats, setSeats] = useState("");
  const [vehicleType, setVehicleType] = useState("Sedan");

  const vehicleTypes = ["Sedan", "SUV", "Van", "Bus", "Pickup"];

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
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowAddForm(!showAddForm);
            }}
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
            <Text style={styles.formTitle}>Add New Vehicle</Text>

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
              <Text style={styles.fieldLabel}>LICENSE PLATE</Text>
              <View style={styles.inputWrap}>
                <Feather name="hash" size={16} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. ABC 1234"
                  placeholderTextColor={Colors.textMuted}
                  value={plate}
                  onChangeText={setPlate}
                  autoCapitalize="characters"
                />
              </View>
            </View>

            <View style={styles.formRow}>
              <View style={[styles.formField, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>COLOR</Text>
                <View style={styles.inputWrap}>
                  <Feather name="droplet" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="Color"
                    placeholderTextColor={Colors.textMuted}
                    value={vehicleColor}
                    onChangeText={setVehicleColor}
                  />
                </View>
              </View>

              <View style={[styles.formField, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>SEATS</Text>
                <View style={styles.inputWrap}>
                  <Feather name="users" size={16} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder="4"
                    placeholderTextColor={Colors.textMuted}
                    value={seats}
                    onChangeText={setSeats}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>VEHICLE TYPE</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.typeChips}
              >
                {vehicleTypes.map((type) => (
                  <Pressable
                    key={type}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setVehicleType(type);
                    }}
                    style={[
                      styles.typeChip,
                      vehicleType === type && styles.typeChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeChipText,
                        vehicleType === type && styles.typeChipTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <Pressable
              onPress={() => {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success
                );
                setShowAddForm(false);
                setVehicleName("");
                setPlate("");
                setVehicleColor("");
                setSeats("");
              }}
              style={({ pressed }) => [
                styles.saveBtn,
                pressed && styles.saveBtnPressed,
              ]}
            >
              <Text style={styles.saveBtnText}>Save Vehicle</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.vehicleList}>
          {SAVED_VEHICLES.map((vehicle) => (
            <View key={vehicle.id} style={styles.vehicleCard}>
              <View style={styles.vehicleIconWrap}>
                <Feather
                  name={vehicle.type === "Van" ? "truck" : "navigation"}
                  size={24}
                  color={Colors.primary}
                />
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

                <View style={styles.vehicleDetails}>
                  <View style={styles.detailItem}>
                    <Feather name="hash" size={12} color={Colors.textMuted} />
                    <Text style={styles.detailText}>{vehicle.plate}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Feather
                      name="droplet"
                      size={12}
                      color={Colors.textMuted}
                    />
                    <Text style={styles.detailText}>{vehicle.color}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Feather name="users" size={12} color={Colors.textMuted} />
                    <Text style={styles.detailText}>
                      {vehicle.seats} seats
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.vehicleActions}>
                <Pressable
                  onPress={() =>
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                  }
                  style={styles.vehicleActionBtn}
                  hitSlop={8}
                >
                  <Feather name="edit-2" size={16} color={Colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() =>
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                  }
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
  formRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeChips: {
    flexDirection: "row",
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.background,
  },
  typeChipActive: {
    backgroundColor: Colors.primary,
  },
  typeChipText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  typeChipTextActive: {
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
  saveBtnText: {
    fontSize: 16,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  vehicleList: {
    gap: 14,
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
});
