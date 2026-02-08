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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import Colors from "@/constants/colors";

export default function CreateTripTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [tripName, setTripName] = useState("");
  const [stops, setStops] = useState([
    { id: "1", label: "Pickup point" },
    { id: "2", label: "Drop-off point" },
  ]);

  const addStop = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const newId = Date.now().toString();
    const newStops = [...stops];
    newStops.splice(stops.length - 1, 0, {
      id: newId,
      label: `Stop ${stops.length - 1}`,
    });
    setStops(newStops);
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
        <Text style={styles.pageTitle}>Create Trip</Text>
        <Text style={styles.pageSubtitle}>Plan your group trip route</Text>

        <View style={styles.formSection}>
          <Text style={styles.label}>TRIP NAME</Text>
          <View style={styles.inputWrap}>
            <Feather name="edit-3" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Give your trip a name"
              placeholderTextColor={Colors.textMuted}
              value={tripName}
              onChangeText={setTripName}
            />
          </View>
        </View>

        <View style={styles.formSection}>
          <Text style={styles.label}>ROUTE</Text>

          <View style={styles.routeContainer}>
            {stops.map((stop, i) => (
              <View key={stop.id}>
                <View style={styles.stopRow}>
                  <View style={styles.stopIndicator}>
                    <View
                      style={[
                        styles.stopDot,
                        i === 0 && styles.stopDotStart,
                        i === stops.length - 1 && styles.stopDotEnd,
                      ]}
                    />
                  </View>
                  <View style={styles.stopInputWrap}>
                    <TextInput
                      style={styles.stopInput}
                      placeholder={stop.label}
                      placeholderTextColor={Colors.textMuted}
                    />
                    <Feather
                      name="search"
                      size={16}
                      color={Colors.textMuted}
                    />
                  </View>
                </View>
                {i < stops.length - 1 && (
                  <View style={styles.routeLine}>
                    <View style={styles.lineSegment} />
                  </View>
                )}
              </View>
            ))}
          </View>

          <Pressable
            onPress={addStop}
            style={({ pressed }) => [
              styles.addStopBtn,
              pressed && styles.addStopPressed,
            ]}
          >
            <Feather name="plus" size={16} color={Colors.primary} />
            <Text style={styles.addStopText}>Add stop</Text>
          </Pressable>
        </View>

        <View style={styles.formSection}>
          <Text style={styles.label}>DATE & TIME</Text>
          <Pressable style={styles.inputWrap}>
            <Feather name="calendar" size={18} color={Colors.textMuted} />
            <Text style={styles.placeholderText}>Select date</Text>
          </Pressable>
          <Pressable style={[styles.inputWrap, { marginTop: 10 }]}>
            <Feather name="clock" size={18} color={Colors.textMuted} />
            <Text style={styles.placeholderText}>Select time</Text>
          </Pressable>
        </View>

        <View style={styles.formSection}>
          <Text style={styles.label}>SETTINGS</Text>
          <View style={styles.settingsGrid}>
            <Pressable style={styles.settingCard}>
              <Feather name="users" size={20} color={Colors.primary} />
              <Text style={styles.settingLabel}>Riders</Text>
              <Text style={styles.settingValue}>Invite</Text>
            </Pressable>
            <Pressable style={styles.settingCard}>
              <Feather name="truck" size={20} color={Colors.primary} />
              <Text style={styles.settingLabel}>Drivers</Text>
              <Text style={styles.settingValue}>Assign</Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          onPress={() =>
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
          }
          style={({ pressed }) => [
            styles.createBtn,
            pressed && styles.createBtnPressed,
          ]}
        >
          <Text style={styles.createBtnLabel}>Create Trip</Text>
          <Feather name="arrow-right" size={18} color={Colors.black} />
        </Pressable>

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
  pageTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  pageSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    marginTop: 4,
    marginBottom: 28,
  },
  formSection: {
    marginBottom: 28,
  },
  label: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.5,
    marginBottom: 10,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
  },
  placeholderText: {
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  routeContainer: {
    marginLeft: 4,
  },
  stopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  stopIndicator: {
    width: 20,
    alignItems: "center",
  },
  stopDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    backgroundColor: "transparent",
  },
  stopDotStart: {
    borderColor: Colors.success,
    backgroundColor: Colors.success,
  },
  stopDotEnd: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary,
  },
  stopInputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 50,
    gap: 10,
  },
  stopInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
  },
  routeLine: {
    marginLeft: 9,
    height: 20,
    justifyContent: "center",
  },
  lineSegment: {
    width: 2,
    height: 20,
    backgroundColor: Colors.border,
  },
  addStopBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  addStopPressed: {
    opacity: 0.7,
  },
  addStopText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  settingsGrid: {
    flexDirection: "row",
    gap: 12,
  },
  settingCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    gap: 8,
  },
  settingLabel: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.textSecondary,
  },
  settingValue: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  createBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  createBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  createBtnLabel: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
});
