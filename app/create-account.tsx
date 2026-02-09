import { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
} from "react-native-reanimated";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import Colors from "@/constants/colors";

type AccountType = "personal" | "business" | null;
type Gender = "male" | "female" | null;

const TOTAL_STEPS = 6;

export default function CreateAccountScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(1);

  const [accountType, setAccountType] = useState<AccountType>(null);
  const [companyName, setCompanyName] = useState("");
  const [companyError, setCompanyError] = useState("");

  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");

  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const [resendTimer, setResendTimer] = useState(30);
  const pinRefs = useRef<(TextInput | null)[]>([]);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const confirmRef = useRef<TextInput>(null);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>(null);
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");
  const [ageError, setAgeError] = useState("");
  const [genderError, setGenderError] = useState("");
  const lastNameRef = useRef<TextInput>(null);
  const ageRef = useRef<TextInput>(null);

  const [isLoading, setIsLoading] = useState(false);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  useEffect(() => {
    if (step === 4 && resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((p) => p - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [step, resendTimer]);

  const currentStep = () => {
    if (accountType === "personal") {
      if (step === 1) return 1;
      return step + 1;
    }
    return step;
  };

  const totalSteps = () => {
    return accountType === "personal" ? TOTAL_STEPS - 1 : TOTAL_STEPS;
  };

  const goNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (accountType === "personal" && step === 1) {
      setStep(3);
    } else {
      setStep((s) => s + 1);
    }
  };

  const goBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step === 1) {
      router.back();
    } else if (accountType === "personal" && step === 3) {
      setStep(1);
    } else {
      setStep((s) => s - 1);
    }
  };

  const handleStep1 = (type: AccountType) => {
    setAccountType(type);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (type === "personal") {
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const handleStep2 = () => {
    if (!companyName.trim()) {
      setCompanyError("Company name is required");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setCompanyError("");
    goNext();
  };

  const handleStep3 = () => {
    const digits = phone.replace(/\D/g, "");
    if (!digits) {
      setPhoneError("Phone number is required");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (digits.length < 8) {
      setPhoneError("Enter a valid phone number");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setPhoneError("");
    setResendTimer(30);
    goNext();
  };

  const handleStep4 = () => {
    const code = pin.join("");
    if (code.length < 6) {
      setPinError("Enter the full 6-digit code");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setPinError("");
    goNext();
  };

  const handleStep5 = () => {
    let valid = true;
    const hasNum = /\d/.test(password);
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasSpecial = /[#@$!^%]/.test(password);

    if (!password) {
      setPasswordError("Password is required");
      valid = false;
    } else if (password.length < 8) {
      setPasswordError("Must be at least 8 characters");
      valid = false;
    } else if (!hasNum || !hasLetter || !hasSpecial) {
      setPasswordError("Must include letters, numbers & special (#@$!^%)");
      valid = false;
    } else {
      setPasswordError("");
    }

    if (!confirmPassword) {
      setConfirmError("Please confirm your password");
      valid = false;
    } else if (password !== confirmPassword) {
      setConfirmError("Passwords do not match");
      valid = false;
    } else {
      setConfirmError("");
    }

    if (!valid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    goNext();
  };

  const handleStep6 = () => {
    let valid = true;

    if (!firstName.trim()) {
      setFirstNameError("First name is required");
      valid = false;
    } else {
      setFirstNameError("");
    }

    if (!lastName.trim()) {
      setLastNameError("Last name is required");
      valid = false;
    } else {
      setLastNameError("");
    }

    if (!age.trim()) {
      setAgeError("Age is required");
      valid = false;
    } else {
      const ageNum = parseInt(age, 10);
      if (isNaN(ageNum) || ageNum < 16 || ageNum > 120) {
        setAgeError("Enter a valid age (16-120)");
        valid = false;
      } else {
        setAgeError("");
      }
    }

    if (!gender) {
      setGenderError("Please select your gender");
      valid = false;
    } else {
      setGenderError("");
    }

    if (!valid) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/login");
    }, 1500);
  };

  const handlePinChange = (value: string, index: number) => {
    if (value.length > 1) {
      value = value[value.length - 1];
    }
    if (value && !/^\d$/.test(value)) return;

    const newPin = [...pin];
    newPin[index] = value;
    setPin(newPin);
    if (pinError) setPinError("");

    if (value && index < 5) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyPress = (key: string, index: number) => {
    if (key === "Backspace" && !pin[index] && index > 0) {
      const newPin = [...pin];
      newPin[index - 1] = "";
      setPin(newPin);
      pinRefs.current[index - 1]?.focus();
    }
  };

  const resendCode = () => {
    if (resendTimer > 0) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setResendTimer(30);
    setPin(["", "", "", "", "", ""]);
  };

  const progressWidth = `${(currentStep() / totalSteps()) * 100}%` as const;

  const renderProgressBar = () => (
    <View style={styles.progressContainer}>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: progressWidth }]} />
      </View>
      <Text style={styles.stepIndicator}>
        Step {currentStep()} of {totalSteps()}
      </Text>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent} key="step1">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Choose your{"\n"}account type.</Text>
        <Text style={styles.stepSubtitle}>
          Select how you'll use Zemo
        </Text>
      </View>

      <View style={styles.typeCards}>
        <Pressable
          onPress={() => handleStep1("personal")}
          style={({ pressed }) => [
            styles.typeCard,
            accountType === "personal" && styles.typeCardActive,
            pressed && styles.typeCardPressed,
          ]}
        >
          <View style={styles.typeIconWrap}>
            <Feather name="user" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.typeLabel}>Personal</Text>
          <Text style={styles.typeDesc}>For individual travelers and commuters</Text>
        </Pressable>

        <Pressable
          onPress={() => handleStep1("business")}
          style={({ pressed }) => [
            styles.typeCard,
            accountType === "business" && styles.typeCardActive,
            pressed && styles.typeCardPressed,
          ]}
        >
          <View style={styles.typeIconWrap}>
            <Feather name="briefcase" size={28} color={Colors.primary} />
          </View>
          <Text style={styles.typeLabel}>Business</Text>
          <Text style={styles.typeDesc}>For companies and fleet management</Text>
        </Pressable>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent} key="step2">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Company{"\n"}details.</Text>
        <Text style={styles.stepSubtitle}>
          Tell us about your business
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>COMPANY NAME</Text>
        <View style={[styles.inputWrap, companyError && styles.inputWrapError]}>
          <Feather
            name="briefcase"
            size={18}
            color={companyError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            style={styles.input}
            placeholder="Enter company name"
            placeholderTextColor={Colors.textMuted}
            value={companyName}
            onChangeText={(v) => {
              setCompanyName(v);
              if (companyError) setCompanyError("");
            }}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
        </View>
        {companyError ? <Text style={styles.err}>{companyError}</Text> : null}
      </View>

      <Pressable
        onPress={handleStep2}
        style={({ pressed }) => [
          styles.continueBtn,
          pressed && styles.continueBtnPressed,
        ]}
      >
        <Text style={styles.continueBtnLabel}>Continue</Text>
        <Feather name="arrow-right" size={18} color={Colors.black} />
      </Pressable>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent} key="step3">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Enter your{"\n"}phone number.</Text>
        <Text style={styles.stepSubtitle}>
          We'll send a verification code to confirm
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>PHONE NUMBER</Text>
        <View style={[styles.inputWrap, phoneError && styles.inputWrapError]}>
          <Feather
            name="phone"
            size={18}
            color={phoneError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            style={styles.input}
            placeholder="+20 1XX XXX XXXX"
            placeholderTextColor={Colors.textMuted}
            value={phone}
            onChangeText={(v) => {
              setPhone(v);
              if (phoneError) setPhoneError("");
            }}
            keyboardType="phone-pad"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
          />
        </View>
        {phoneError ? <Text style={styles.err}>{phoneError}</Text> : null}
      </View>

      <Pressable
        onPress={handleStep3}
        style={({ pressed }) => [
          styles.continueBtn,
          pressed && styles.continueBtnPressed,
        ]}
      >
        <Text style={styles.continueBtnLabel}>Continue</Text>
        <Feather name="arrow-right" size={18} color={Colors.black} />
      </Pressable>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent} key="step4">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Verify your{"\n"}phone.</Text>
        <Text style={styles.stepSubtitle}>
          Enter the 6-digit code sent to{"\n"}
          <Text style={{ color: Colors.primary }}>{phone || "your phone"}</Text>
        </Text>
      </View>

      <View style={styles.pinContainer}>
        {pin.map((digit, i) => (
          <TextInput
            key={i}
            ref={(el) => {
              pinRefs.current[i] = el;
            }}
            style={[
              styles.pinBox,
              digit ? styles.pinBoxFilled : null,
              pinError ? styles.pinBoxError : null,
            ]}
            value={digit}
            onChangeText={(v) => handlePinChange(v, i)}
            onKeyPress={({ nativeEvent }) =>
              handlePinKeyPress(nativeEvent.key, i)
            }
            keyboardType="number-pad"
            maxLength={2}
            selectTextOnFocus
            testID={`pin-${i}`}
          />
        ))}
      </View>
      {pinError ? (
        <Text style={[styles.err, { textAlign: "center" as const }]}>{pinError}</Text>
      ) : null}

      <Pressable onPress={resendCode} disabled={resendTimer > 0}>
        <Text
          style={[
            styles.resendText,
            resendTimer > 0 && styles.resendDisabled,
          ]}
        >
          {resendTimer > 0
            ? `Resend code in ${resendTimer}s`
            : "Resend code"}
        </Text>
      </Pressable>

      <Pressable
        onPress={handleStep4}
        style={({ pressed }) => [
          styles.continueBtn,
          pressed && styles.continueBtnPressed,
        ]}
      >
        <Text style={styles.continueBtnLabel}>Verify</Text>
        <Feather name="check" size={18} color={Colors.black} />
      </Pressable>
    </View>
  );

  const renderStep5 = () => (
    <View style={styles.stepContent} key="step5">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Create your{"\n"}password.</Text>
        <Text style={styles.stepSubtitle}>
          At least 8 characters with letters, numbers & special characters
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>PASSWORD</Text>
        <View style={[styles.inputWrap, passwordError && styles.inputWrapError]}>
          <Feather
            name="lock"
            size={18}
            color={passwordError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            style={styles.input}
            placeholder="Create password"
            placeholderTextColor={Colors.textMuted}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              if (passwordError) setPasswordError("");
            }}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={() => confirmRef.current?.focus()}
          />
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowPassword(!showPassword);
            }}
            hitSlop={10}
          >
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={18}
              color={Colors.textMuted}
            />
          </Pressable>
        </View>
        {passwordError ? <Text style={styles.err}>{passwordError}</Text> : null}

        <View style={styles.reqsWrap}>
          <ReqItem label="8+ characters" met={password.length >= 8} />
          <ReqItem label="Letters" met={/[a-zA-Z]/.test(password)} />
          <ReqItem label="Numbers" met={/\d/.test(password)} />
          <ReqItem label="Special (#@$!^%)" met={/[#@$!^%]/.test(password)} />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>CONFIRM PASSWORD</Text>
        <View style={[styles.inputWrap, confirmError && styles.inputWrapError]}>
          <Feather
            name="lock"
            size={18}
            color={confirmError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            ref={confirmRef}
            style={styles.input}
            placeholder="Confirm password"
            placeholderTextColor={Colors.textMuted}
            value={confirmPassword}
            onChangeText={(v) => {
              setConfirmPassword(v);
              if (confirmError) setConfirmError("");
            }}
            secureTextEntry={!showConfirm}
            autoCapitalize="none"
            returnKeyType="done"
          />
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowConfirm(!showConfirm);
            }}
            hitSlop={10}
          >
            <Feather
              name={showConfirm ? "eye-off" : "eye"}
              size={18}
              color={Colors.textMuted}
            />
          </Pressable>
        </View>
        {confirmError ? <Text style={styles.err}>{confirmError}</Text> : null}
      </View>

      <Pressable
        onPress={handleStep5}
        style={({ pressed }) => [
          styles.continueBtn,
          pressed && styles.continueBtnPressed,
        ]}
      >
        <Text style={styles.continueBtnLabel}>Continue</Text>
        <Feather name="arrow-right" size={18} color={Colors.black} />
      </Pressable>
    </View>
  );

  const renderStep6 = () => (
    <View style={styles.stepContent} key="step6">
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>Complete{"\n"}your profile.</Text>
        <Text style={styles.stepSubtitle}>
          Tell us a bit about yourself
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>FIRST NAME</Text>
        <View style={[styles.inputWrap, firstNameError && styles.inputWrapError]}>
          <Feather
            name="user"
            size={18}
            color={firstNameError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            style={styles.input}
            placeholder="First name"
            placeholderTextColor={Colors.textMuted}
            value={firstName}
            onChangeText={(v) => {
              setFirstName(v);
              if (firstNameError) setFirstNameError("");
            }}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => lastNameRef.current?.focus()}
          />
        </View>
        {firstNameError ? <Text style={styles.err}>{firstNameError}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>LAST NAME</Text>
        <View style={[styles.inputWrap, lastNameError && styles.inputWrapError]}>
          <Feather
            name="user"
            size={18}
            color={lastNameError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            ref={lastNameRef}
            style={styles.input}
            placeholder="Last name"
            placeholderTextColor={Colors.textMuted}
            value={lastName}
            onChangeText={(v) => {
              setLastName(v);
              if (lastNameError) setLastNameError("");
            }}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => ageRef.current?.focus()}
          />
        </View>
        {lastNameError ? <Text style={styles.err}>{lastNameError}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>AGE</Text>
        <View style={[styles.inputWrap, ageError && styles.inputWrapError]}>
          <Feather
            name="calendar"
            size={18}
            color={ageError ? Colors.error : Colors.textMuted}
          />
          <TextInput
            ref={ageRef}
            style={styles.input}
            placeholder="Your age"
            placeholderTextColor={Colors.textMuted}
            value={age}
            onChangeText={(v) => {
              setAge(v.replace(/\D/g, ""));
              if (ageError) setAgeError("");
            }}
            keyboardType="number-pad"
            maxLength={3}
            returnKeyType="done"
          />
        </View>
        {ageError ? <Text style={styles.err}>{ageError}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>GENDER</Text>
        <View style={styles.genderRow}>
          <Pressable
            onPress={() => {
              setGender("male");
              if (genderError) setGenderError("");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[
              styles.genderOption,
              gender === "male" && styles.genderActive,
              genderError && !gender && styles.genderError,
            ]}
          >
            <MaterialCommunityIcons
              name="gender-male"
              size={22}
              color={gender === "male" ? Colors.primary : Colors.textMuted}
            />
            <Text
              style={[
                styles.genderLabel,
                gender === "male" && styles.genderLabelActive,
              ]}
            >
              Male
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setGender("female");
              if (genderError) setGenderError("");
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            style={[
              styles.genderOption,
              gender === "female" && styles.genderActive,
              genderError && !gender && styles.genderError,
            ]}
          >
            <MaterialCommunityIcons
              name="gender-female"
              size={22}
              color={gender === "female" ? Colors.primary : Colors.textMuted}
            />
            <Text
              style={[
                styles.genderLabel,
                gender === "female" && styles.genderLabelActive,
              ]}
            >
              Female
            </Text>
          </Pressable>
        </View>
        {genderError ? <Text style={styles.err}>{genderError}</Text> : null}
      </View>

      <Pressable
        onPress={handleStep6}
        disabled={isLoading}
        style={({ pressed }) => [
          styles.continueBtn,
          pressed && !isLoading && styles.continueBtnPressed,
          isLoading && styles.continueBtnDisabled,
        ]}
      >
        {isLoading ? (
          <ActivityIndicator color={Colors.black} size="small" />
        ) : (
          <>
            <Text style={styles.continueBtnLabel}>Create Account</Text>
            <Feather name="check" size={18} color={Colors.black} />
          </>
        )}
      </Pressable>
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      case 5:
        return renderStep5();
      case 6:
        return renderStep6();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <KeyboardAwareScrollViewCompat
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: (insets.top || webTopInset) + 12,
            paddingBottom: (insets.bottom || webBottomInset) + 20,
          },
        ]}
        bottomOffset={60}
      >
        <View style={styles.topBar}>
          <Pressable onPress={goBack} style={styles.backBtn} hitSlop={12}>
            <Feather name="arrow-left" size={22} color={Colors.text} />
          </Pressable>
          {renderProgressBar()}
        </View>

        {renderCurrentStep()}

        {step === 1 && (
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.back();
              }}
            >
              <Text style={styles.footerLink}>Sign in</Text>
            </Pressable>
          </View>
        )}
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function ReqItem({ label, met }: { label: string; met: boolean }) {
  return (
    <View style={styles.reqRow}>
      <Feather
        name={met ? "check-circle" : "circle"}
        size={14}
        color={met ? Colors.success : Colors.textMuted}
      />
      <Text style={[styles.reqLabel, met && styles.reqMet]}>{label}</Text>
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
    flexGrow: 1,
    paddingHorizontal: 24,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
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
    height: "100%",
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  stepIndicator: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  stepContent: {
    gap: 24,
  },
  stepHeader: {
    gap: 10,
    marginBottom: 8,
  },
  stepTitle: {
    fontSize: 32,
    fontFamily: "Outfit_700Bold",
    color: Colors.text,
    lineHeight: 40,
  },
  stepSubtitle: {
    fontSize: 15,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
    lineHeight: 22,
  },
  typeCards: {
    gap: 14,
  },
  typeCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 22,
    gap: 10,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  typeCardActive: {
    borderColor: Colors.primary,
  },
  typeCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  typeIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "rgba(255, 107, 53, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  typeLabel: {
    fontSize: 20,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
  },
  typeDesc: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.textMuted,
    letterSpacing: 1.5,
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
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  inputWrapError: {
    borderColor: Colors.error,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Outfit_400Regular",
    color: Colors.text,
    outlineStyle: "none" as any,
  },
  err: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.error,
    marginLeft: 2,
  },
  continueBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  continueBtnPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  continueBtnDisabled: {
    opacity: 0.6,
  },
  continueBtnLabel: {
    fontSize: 17,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.black,
  },
  pinContainer: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  pinBox: {
    width: 48,
    height: 56,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.surface,
    textAlign: "center" as const,
    fontSize: 22,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.text,
    outlineStyle: "none" as any,
  },
  pinBoxFilled: {
    borderColor: Colors.primary,
  },
  pinBoxError: {
    borderColor: Colors.error,
  },
  resendText: {
    fontSize: 14,
    fontFamily: "Outfit_500Medium",
    color: Colors.primary,
    textAlign: "center" as const,
  },
  resendDisabled: {
    color: Colors.textMuted,
  },
  reqsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  reqRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  reqLabel: {
    fontSize: 12,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  reqMet: {
    color: Colors.success,
  },
  genderRow: {
    flexDirection: "row",
    gap: 12,
  },
  genderOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: Colors.surface,
  },
  genderActive: {
    borderColor: Colors.primary,
  },
  genderError: {
    borderColor: Colors.error,
  },
  genderLabel: {
    fontSize: 16,
    fontFamily: "Outfit_500Medium",
    color: Colors.textMuted,
  },
  genderLabelActive: {
    color: Colors.text,
  },
  footer: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: 6,
    paddingBottom: 16,
    paddingTop: 40,
  },
  footerText: {
    fontSize: 14,
    fontFamily: "Outfit_400Regular",
    color: Colors.textMuted,
  },
  footerLink: {
    fontSize: 14,
    fontFamily: "Outfit_600SemiBold",
    color: Colors.primary,
  },
});
