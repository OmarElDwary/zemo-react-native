import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  Share,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState, useRef } from "react";
import Colors from "@/constants/colors";

type TripType = "one-way" | "round-trip" | null;
type ScheduleType = "now" | "scheduled" | "draft" | "recurring" | null;
type RecurringFreq = "daily" | "weekly" | "monthly";

const TOTAL_STEPS = 5;

const SAVED_VEHICLES = [
  { id: "1", name: "Toyota Hiace", plate: "ABC 1234", seats: 8 },
  { id: "2", name: "Hyundai H1", plate: "XYZ 5678", seats: 6 },
];

const SAVED_DRIVERS = [
  { id: "1", name: "Omar Hassan", phone: "+20 1XX XXX 1111" },
  { id: "2", name: "Ali Mostafa", phone: "+20 1XX XXX 2222" },
  { id: "3", name: "Khaled Nasser", phone: "+20 1XX XXX 3333" },
];

export default function CreateTripTab() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const [step, setStep] = useState(1);

  const [tripName, setTripName] = useState("");
  const [tripType, setTripType] = useState<TripType>(null);
  const [startingHub, setStartingHub] = useState("");
  const [endingHub, setEndingHub] = useState("");

  const [selectedVehicles, setSelectedVehicles] = useState<string[]>([]);
  const [selectedDrivers, setSelectedDrivers] = useState<string[]>([]);

  const [scheduleType, setScheduleType] = useState<ScheduleType>(null);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [recurringFreq, setRecurringFreq] = useState<RecurringFreq>("daily");

  const [joinCode] = useState(
    () =>
      `TRIP-${Math.random().toString(36).substring(2, 6).toUpperCase()}${Math.floor(Math.random() * 10)}`
  );
  const [codeCopied, setCodeCopied] = useState(false);
  const [tripCreated, setTripCreated] = useState(false);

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
    setSelectedVehicles((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const toggleDriver = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedDrivers((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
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
      await Share.share({
        message: `Join my trip on Zemo! Use code: ${joinCode}`,
      });
    } catch {}
  };

  const handleCreate = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTripCreated(true);
  };

  const resetForm = () => {
    setStep(1);
    setTripName("");
    setTripType(null);
    setStartingHub("");
    setEndingHub("");
    setSelectedVehicles([]);
    setSelectedDrivers([]);
    setScheduleType(null);
    setScheduleDate("");
    setScheduleTime("");
    setTripCreated(false);
    setCodeCopied(false);
  };

  const progressWidth = `${(step / TOTAL_STEPS) * 100}%`;

  const canProceedStep1 = tripType !== null && startingHub.trim() && endingHub.trim();
  const canProceedStep2 = selectedVehicles.length > 0 && selectedDrivers.length > 0;
  const canProceedStep3 = scheduleType !== null;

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
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setTripType("one-way");
            }}
            style={[
              styles.typeCard,
              tripType === "one-way" && styles.typeCardActive,
            ]}
          >
            <Feather
              name="arrow-right"
              size={22}
              color={tripType === "one-way" ? Colors.primary : Colors.textMuted}
            />
            <Text
              style={[
                styles.typeLabel,
                tripType === "one-way" && styles.typeLabelActive,
              ]}
            >
              One-way
            </Text>
            <Text style={styles.typeDesc}>Start to end</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setTripType("round-trip");
            }}
            style={[
              styles.typeCard,
              tripType === "round-trip" && styles.typeCardActive,
            ]}
          >
            <Feather
              name="repeat"
              size={22}
              color={
                tripType === "round-trip" ? Colors.primary : Colors.textMuted
              }
            />
            <Text
              style={[
                styles.typeLabel,
                tripType === "round-trip" && styles.typeLabelActive,
              ]}
            >
              Round trip
            </Text>
            <Text style={styles.typeDesc}>Start & return</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>STARTING HUB</Text>
        <View style={styles.inputWrap}>
          <View style={[styles.hubDot, { backgroundColor: Colors.success }]} />
          <TextInput
            style={styles.input}
            placeholder="e.g. Factory, Office, School"
            placeholderTextColor={Colors.textMuted}
            value={startingHub}
            onChangeText={setStartingHub}
          />
          <Feather name="map-pin" size={16} color={Colors.textMuted} />
        </View>
      </View>

      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>ENDING HUB</Text>
        <View style={styles.inputWrap}>
          <View style={[styles.hubDot, { backgroundColor: Colors.primary }]} />
          <TextInput
            style={styles.input}
            placeholder="e.g. Residential area, Hotel"
            placeholderTextColor={Colors.textMuted}
            value={endingHub}
            onChangeText={setEndingHub}
          />
          <Feather name="map-pin" size={16} color={Colors.textMuted} />
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Vehicles & Drivers</Text>
        <Text style={styles.stepSubtitle}>
          Assign vehicles and drivers for this trip
        </Text>
      </View>

      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>SELECT VEHICLES</Text>
        <View style={styles.selectList}>
          {SAVED_VEHICLES.map((v) => {
            const selected = selectedVehicles.includes(v.id);
            return (
              <Pressable
                key={v.id}
                onPress={() => toggleVehicle(v.id)}
                style={[
                  styles.selectCard,
                  selected && styles.selectCardActive,
                ]}
              >
                <View style={styles.selectIconWrap}>
                  <Feather name="truck" size={20} color={Colors.primary} />
                </View>
                <View style={styles.selectInfo}>
                  <Text style={styles.selectName}>{v.name}</Text>
                  <Text style={styles.selectMeta}>
                    {v.plate} - {v.seats} seats
                  </Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    selected && styles.checkboxActive,
                  ]}
                >
                  {selected && (
                    <Feather name="check" size={14} color={Colors.black} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={styles.addNewLink}
          onPress={() =>
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          }
        >
          <Feather name="plus" size={14} color={Colors.primary} />
          <Text style={styles.addNewText}>Add new vehicle</Text>
        </Pressable>
      </View>

      <View style={styles.formField}>
        <Text style={styles.fieldLabel}>ASSIGN DRIVERS</Text>
        <View style={styles.selectList}>
          {SAVED_DRIVERS.map((d) => {
            const selected = selectedDrivers.includes(d.id);
            return (
              <Pressable
                key={d.id}
                onPress={() => toggleDriver(d.id)}
                style={[
                  styles.selectCard,
                  selected && styles.selectCardActive,
                ]}
              >
                <View style={[styles.selectIconWrap, { backgroundColor: "rgba(74, 222, 128, 0.1)" }]}>
                  <Feather name="user" size={20} color={Colors.success} />
                </View>
                <View style={styles.selectInfo}>
                  <Text style={styles.selectName}>{d.name}</Text>
                  <Text style={styles.selectMeta}>{d.phone}</Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    selected && styles.checkboxActive,
                  ]}
                >
                  {selected && (
                    <Feather name="check" size={14} color={Colors.black} />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Pressable
          style={styles.addNewLink}
          onPress={() =>
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
          }
        >
          <Feather name="plus" size={14} color={Colors.primary} />
          <Text style={styles.addNewText}>Add new driver</Text>
        </Pressable>
      </View>

      {selectedDrivers.length > 1 && (
        <View style={styles.multiDriverNote}>
          <Feather name="info" size={16} color={Colors.primary} />
          <Text style={styles.multiDriverText}>
            Multi-driver trip: Each driver will be assigned a geographic segment
            automatically based on passenger locations.
          </Text>
        </View>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Schedule</Text>
        <Text style={styles.stepSubtitle}>When should this trip run?</Text>
      </View>

      <View style={styles.scheduleOptions}>
        {(
          [
            {
              type: "now" as const,
              icon: "zap" as const,
              label: "Start Now",
              desc: "Trip starts immediately",
            },
            {
              type: "scheduled" as const,
              icon: "calendar" as const,
              label: "Schedule",
              desc: "Set a future date & time",
            },
            {
              type: "recurring" as const,
              icon: "repeat" as const,
              label: "Recurring",
              desc: "Daily, weekly, or monthly",
            },
            {
              type: "draft" as const,
              icon: "file-text" as const,
              label: "Save as Draft",
              desc: "Finish setup later",
            },
          ] as const
        ).map((opt) => (
          <Pressable
            key={opt.type}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setScheduleType(opt.type);
            }}
            style={[
              styles.scheduleCard,
              scheduleType === opt.type && styles.scheduleCardActive,
            ]}
          >
            <View
              style={[
                styles.scheduleIconWrap,
                scheduleType === opt.type && styles.scheduleIconActive,
              ]}
            >
              <Feather
                name={opt.icon}
                size={20}
                color={
                  scheduleType === opt.type ? Colors.black : Colors.primary
                }
              />
            </View>
            <View style={styles.scheduleInfo}>
              <Text
                style={[
                  styles.scheduleLabel,
                  scheduleType === opt.type && styles.scheduleLabelActive,
                ]}
              >
                {opt.label}
              </Text>
              <Text style={styles.scheduleDesc}>{opt.desc}</Text>
            </View>
            <View
              style={[
                styles.radio,
                scheduleType === opt.type && styles.radioActive,
              ]}
            >
              {scheduleType === opt.type && (
                <View style={styles.radioInner} />
              )}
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
              <TextInput
                style={styles.input}
                placeholder="DD / MM / YYYY"
                placeholderTextColor={Colors.textMuted}
                value={scheduleDate}
                onChangeText={setScheduleDate}
                keyboardType="number-pad"
              />
            </View>
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>TIME</Text>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="HH : MM"
                placeholderTextColor={Colors.textMuted}
                value={scheduleTime}
                onChangeText={setScheduleTime}
                keyboardType="number-pad"
              />
            </View>
          </View>
        </View>
      )}

      {scheduleType === "recurring" && (
        <View style={styles.recurringSection}>
          <Text style={styles.fieldLabel}>FREQUENCY</Text>
          <View style={styles.freqRow}>
            {(["daily", "weekly", "monthly"] as RecurringFreq[]).map((f) => (
              <Pressable
                key={f}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setRecurringFreq(f);
                }}
                style={[
                  styles.freqChip,
                  recurringFreq === f && styles.freqChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.freqText,
                    recurringFreq === f && styles.freqTextActive,
                  ]}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={[styles.formField, { marginTop: 16 }]}>
            <Text style={styles.fieldLabel}>START TIME</Text>
            <View style={styles.inputWrap}>
              <Feather name="clock" size={16} color={Colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="HH : MM"
                placeholderTextColor={Colors.textMuted}
                value={scheduleTime}
                onChangeText={setScheduleTime}
                keyboardType="number-pad"
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Join Code</Text>
        <Text style={styles.stepSubtitle}>
          Share this code so passengers can join your trip
        </Text>
      </View>

      <View style={styles.codeCard}>
        <Text style={styles.codeLabel}>YOUR TRIP CODE</Text>
        <Text style={styles.codeText}>{joinCode}</Text>

        <View style={styles.codeActions}>
          <Pressable
            onPress={copyCode}
            style={({ pressed }) => [
              styles.codeActionBtn,
              pressed && styles.codeActionPressed,
            ]}
          >
            <Feather
              name={codeCopied ? "check" : "copy"}
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.codeActionText}>
              {codeCopied ? "Copied" : "Copy"}
            </Text>
          </Pressable>

          <Pressable
            onPress={shareCode}
            style={({ pressed }) => [
              styles.codeActionBtn,
              pressed && styles.codeActionPressed,
            ]}
          >
            <Feather name="share-2" size={18} color={Colors.primary} />
            <Text style={styles.codeActionText}>Share</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.shareOptions}>
        <Text style={styles.fieldLabel}>QUICK SHARE</Text>
        <View style={styles.shareRow}>
          <Pressable
            onPress={shareCode}
            style={({ pressed }) => [
              styles.shareBtn,
              pressed && styles.shareBtnPressed,
            ]}
          >
            <View style={[styles.shareIconWrap, { backgroundColor: "rgba(74, 222, 128, 0.12)" }]}>
              <Feather name="message-circle" size={20} color={Colors.success} />
            </View>
            <Text style={styles.shareBtnText}>WhatsApp</Text>
          </Pressable>

          <Pressable
            onPress={shareCode}
            style={({ pressed }) => [
              styles.shareBtn,
              pressed && styles.shareBtnPressed,
            ]}
          >
            <View style={[styles.shareIconWrap, { backgroundColor: "rgba(96, 165, 250, 0.12)" }]}>
              <Feather name="mail" size={20} color="#60A5FA" />
            </View>
            <Text style={styles.shareBtnText}>Email</Text>
          </Pressable>

          <Pressable
            onPress={shareCode}
            style={({ pressed }) => [
              styles.shareBtn,
              pressed && styles.shareBtnPressed,
            ]}
          >
            <View style={[styles.shareIconWrap, { backgroundColor: "rgba(255, 186, 8, 0.12)" }]}>
              <Feather name="smartphone" size={20} color={Colors.warning} />
            </View>
            <Text style={styles.shareBtnText}>SMS</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.codeInfoCard}>
        <Feather name="info" size={16} color={Colors.primary} />
        <Text style={styles.codeInfoText}>
          Passengers will use this code to join your trip and submit their
          pickup and drop-off locations. You can lock the trip when all
          passengers have joined.
        </Text>
      </View>
    </View>
  );

  const renderStep5 = () => {
    const vehicles = SAVED_VEHICLES.filter((v) =>
      selectedVehicles.includes(v.id)
    );
    const drivers = SAVED_DRIVERS.filter((d) =>
      selectedDrivers.includes(d.id)
    );

    return (
      <View style={styles.stepContent}>
        <View style={styles.stepHeader}>
          <Text style={styles.stepTitle}>Review Trip</Text>
          <Text style={styles.stepSubtitle}>
            Confirm everything looks good
          </Text>
        </View>

        <View style={styles.reviewCard}>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>TRIP</Text>
            <Text style={styles.reviewValue}>
              {tripName || "Unnamed Trip"}
            </Text>
            <Text style={styles.reviewMeta}>
              {tripType === "round-trip" ? "Round Trip" : "One-way"}
            </Text>
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>ROUTE</Text>
            <View style={styles.reviewRoute}>
              <View style={styles.reviewRouteItem}>
                <View
                  style={[
                    styles.reviewDot,
                    { backgroundColor: Colors.success },
                  ]}
                />
                <Text style={styles.reviewValue}>{startingHub}</Text>
              </View>
              <View style={styles.reviewRouteLine} />
              <View style={styles.reviewRouteItem}>
                <View
                  style={[
                    styles.reviewDot,
                    { backgroundColor: Colors.primary },
                  ]}
                />
                <Text style={styles.reviewValue}>{endingHub}</Text>
              </View>
            </View>
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>VEHICLES</Text>
            {vehicles.map((v) => (
              <Text key={v.id} style={styles.reviewValue}>
                {v.name} ({v.seats} seats)
              </Text>
            ))}
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>DRIVERS</Text>
            {drivers.map((d) => (
              <Text key={d.id} style={styles.reviewValue}>
                {d.name}
              </Text>
            ))}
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
          </View>

          <View style={styles.reviewDivider} />

          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>JOIN CODE</Text>
            <Text style={[styles.reviewValue, { color: Colors.primary }]}>
              {joinCode}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (tripCreated) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" />
        <View
          style={[
            styles.successScreen,
            { paddingTop: (insets.top || webTopInset) + 40 },
          ]}
        >
          <View style={styles.successIconWrap}>
            <Feather name="check" size={40} color={Colors.black} />
          </View>
          <Text style={styles.successTitle}>Trip Created</Text>
          <Text style={styles.successSubtitle}>
            Your trip is ready. Share the join code with your passengers.
          </Text>

          <View style={styles.successCodeCard}>
            <Text style={styles.successCodeLabel}>JOIN CODE</Text>
            <Text style={styles.successCode}>{joinCode}</Text>
            <View style={styles.successCodeActions}>
              <Pressable onPress={copyCode} style={styles.successActionBtn}>
                <Feather
                  name={codeCopied ? "check" : "copy"}
                  size={18}
                  color={Colors.primary}
                />
                <Text style={styles.successActionText}>
                  {codeCopied ? "Copied" : "Copy Code"}
                </Text>
              </Pressable>
              <Pressable onPress={shareCode} style={styles.successActionBtn}>
                <Feather name="share-2" size={18} color={Colors.primary} />
                <Text style={styles.successActionText}>Share</Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={resetForm}
            style={({ pressed }) => [
              styles.newTripBtn,
              pressed && styles.newTripBtnPressed,
            ]}
          >
            <Feather name="plus" size={18} color={Colors.primary} />
            <Text style={styles.newTripBtnText}>Create Another Trip</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View
        style={[
          styles.header,
          { paddingTop: (insets.top || webTopInset) + 8 },
        ]}
      >
        {step > 1 ? (
          <Pressable onPress={goBack} style={styles.headerBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color={Colors.text} />
          </Pressable>
        ) : (
          <View style={styles.headerBtn} />
        )}
        <View style={styles.progressContainer}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: progressWidth }]} />
          </View>
          <Text style={styles.stepIndicator}>
            Step {step} of {TOTAL_STEPS}
          </Text>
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
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
        {step === 5 && renderStep5()}
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom:
              Platform.OS === "web"
                ? 10
                : Math.max(insets.bottom, 16),
          },
        ]}
      >
        {step < TOTAL_STEPS ? (
          <Pressable
            onPress={goNext}
            disabled={
              (step === 1 && !canProceedStep1) ||
              (step === 2 && !canProceedStep2) ||
              (step === 3 && !canProceedStep3)
            }
            style={({ pressed }) => [
              styles.nextBtn,
              pressed && styles.nextBtnPressed,
              ((step === 1 && !canProceedStep1) ||
                (step === 2 && !canProceedStep2) ||
                (step === 3 && !canProceedStep3)) &&
                styles.nextBtnDisabled,
            ]}
          >
            <Text style={styles.nextBtnText}>
              {step === 4 ? "Review Trip" : "Continue"}
            </Text>
            <Feather name="arrow-right" size={18} color={Colors.black} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleCreate}
            style={({ pressed }) => [
              styles.nextBtn,
              pressed && styles.nextBtnPressed,
            ]}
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
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  progressContainer: {
    flex: 1,
    gap: 6,
  },
  progressTrack: {
    height: 4,
    backgroundColor: Colors.surface,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  stepIndicator: {
    fontSize: 12,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
    textAlign: "center",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  stepContent: {
    gap: 24,
  },
  stepHeader: {
    gap: 6,
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 26,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  stepSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  formField: {
    gap: 8,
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
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 52,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
  },
  hubDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  typeRow: {
    flexDirection: "row",
    gap: 12,
  },
  typeCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    gap: 10,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  typeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: "rgba(255, 107, 53, 0.06)",
  },
  typeLabel: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textSecondary,
  },
  typeLabelActive: {
    color: Colors.text,
  },
  typeDesc: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  selectList: {
    gap: 10,
  },
  selectCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  selectCardActive: {
    borderColor: Colors.primary,
    backgroundColor: "rgba(255, 107, 53, 0.04)",
  },
  selectIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  selectInfo: {
    flex: 1,
    gap: 3,
  },
  selectName: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  selectMeta: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  addNewLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  addNewText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  multiDriverNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "rgba(255, 107, 53, 0.08)",
    borderRadius: 12,
    padding: 14,
  },
  multiDriverText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  scheduleOptions: {
    gap: 10,
  },
  scheduleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 14,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  scheduleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: "rgba(255, 107, 53, 0.04)",
  },
  scheduleIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  scheduleIconActive: {
    backgroundColor: Colors.primary,
  },
  scheduleInfo: {
    flex: 1,
    gap: 2,
  },
  scheduleLabel: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  scheduleLabelActive: {
    color: Colors.text,
  },
  scheduleDesc: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: {
    borderColor: Colors.primary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },
  dateTimeSection: {
    gap: 14,
    marginTop: 8,
  },
  recurringSection: {
    marginTop: 8,
    gap: 8,
  },
  freqRow: {
    flexDirection: "row",
    gap: 10,
  },
  freqChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: "center",
  },
  freqChipActive: {
    backgroundColor: Colors.primary,
  },
  freqText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  freqTextActive: {
    color: Colors.black,
  },
  codeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  codeLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  codeText: {
    fontSize: 32,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
    letterSpacing: 4,
    marginVertical: 8,
  },
  codeActions: {
    flexDirection: "row",
    gap: 16,
    marginTop: 8,
  },
  codeActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 18,
    backgroundColor: Colors.background,
    borderRadius: 12,
  },
  codeActionPressed: {
    opacity: 0.7,
  },
  codeActionText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  shareOptions: {
    gap: 10,
  },
  shareRow: {
    flexDirection: "row",
    gap: 12,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: "center",
    gap: 10,
  },
  shareBtnPressed: {
    opacity: 0.8,
  },
  shareIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  shareBtnText: {
    fontSize: 13,
    fontFamily: "Outfit_500Medium",
    color: Colors.textSecondary,
  },
  codeInfoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "rgba(255, 107, 53, 0.08)",
    borderRadius: 12,
    padding: 14,
  },
  codeInfoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  reviewCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 22,
  },
  reviewSection: {
    gap: 4,
    paddingVertical: 4,
  },
  reviewLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.2,
  },
  reviewValue: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    color: Colors.text,
  },
  reviewMeta: {
    fontSize: 13,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 12,
  },
  reviewRoute: {
    gap: 4,
    marginTop: 4,
  },
  reviewRouteItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  reviewDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  reviewRouteLine: {
    width: 2,
    height: 16,
    backgroundColor: Colors.border,
    marginLeft: 4,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.background,
  },
  nextBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  nextBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  nextBtnDisabled: {
    opacity: 0.4,
  },
  nextBtnText: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  successScreen: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 24,
    gap: 12,
  },
  successIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.success,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
  },
  successSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
  },
  successCodeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    gap: 8,
    width: "100%",
    marginTop: 16,
  },
  successCodeLabel: {
    fontSize: 11,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.5,
  },
  successCode: {
    fontSize: 28,
    fontFamily: "Outfit_700Bold",
    color: Colors.primary,
    letterSpacing: 3,
  },
  successCodeActions: {
    flexDirection: "row",
    gap: 16,
    marginTop: 8,
  },
  successActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderRadius: 12,
  },
  successActionText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
  },
  newTripBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    marginTop: 20,
  },
  newTripBtnPressed: {
    opacity: 0.8,
  },
  newTripBtnText: {
    fontSize: 15,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.primary,
  },
});
