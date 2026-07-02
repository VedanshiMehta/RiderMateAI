import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Feather, Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { getAuth, signInWithPhoneNumber, signInWithCredential, PhoneAuthProvider } from "@react-native-firebase/auth";
import { syncFirestoreUserFromAuth } from "../../services/userService";
import AsyncStorage from "@react-native-async-storage/async-storage";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";

export default function OtpScreen() {
  const router = useRouter();
  const { phone, verificationId, name } = useLocalSearchParams<{ phone: string, verificationId: string, name?: string }>();

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<TextInput[]>([]);

  const [timer, setTimer] = useState(60);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleOtpChange = (text: string, index: number) => {
    const cleaned = text.replace(/[^0-9]/g, "");
    const newOtp = [...otp];
    newOtp[index] = cleaned;
    setOtp(newOtp);

    if (cleaned && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleResend = async () => {
    if (timer === 0) {
      setTimer(60);
      try {
        const confirmation = await signInWithPhoneNumber(getAuth(), phone);
        router.setParams({ verificationId: confirmation.verificationId });
      } catch (error) {
        console.error("Resend OTP Error:", error);
        alert("Failed to resend OTP.");
      }
    }
  };

  const isOtpComplete = otp.every((digit) => digit !== "");

  const handleVerify = async () => {
    if (!isOtpComplete || !verificationId) return;
    setLoading(true);
    try {
      const otpCode = otp.join("");
      const credential = PhoneAuthProvider.credential(verificationId, otpCode);
      const userCredential = await signInWithCredential(getAuth(), credential);
      const user = userCredential.user;

      if (user && name) {
        try {
          await syncFirestoreUserFromAuth({
            uid: user.uid,
            userName: name,
            phoneNumber: phone,
          });
          console.log("User profile saved and synced to database successfully.");
        } catch (dbError) {
          console.error("Error saving user profile to Firestore:", dbError);
        }
      }

      await AsyncStorage.multiSet([
        ["ridr_verified", "1"],
        ["ridr_name", name || ""],
        ["ridr_phone", phone || ""],
      ]);

      router.replace("/(tabs)/home" as never);
    } catch (error) {
      console.error("OTP Verification Error:", error);
      alert("Invalid OTP code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 24}
    >
    <View style={styles.container}>
      <StatusBar hidden />

      {/* Top Header Fade matching login screen */}
      <LinearGradient
        colors={["#ecf5be", "#fbfbf4"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 0.45 }}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView
        bounces={false}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Feather name="arrow-left" size={20} color={ink} />
        </Pressable>

        <Text style={styles.step}>STEP 02 / 02</Text>

        <Text style={styles.headerTitle}>VERIFY IT{"'"}S{"\n"}YOU</Text>

        <Text style={styles.headerSubtitle}>
          Enter the 6-digit code sent to{" "}
          <Text style={styles.headerSubtitleBold}>
            {phone || "+91 98765 43210"}
          </Text>
          .{"\n"}
          <Text style={styles.changeText} onPress={() => router.back()}>
            Change
          </Text>
        </Text>

        <View style={styles.formSection}>
          <View style={styles.otpRow}>
            {otp.map((digit, index) => {
              const isFocused = focusedIndex === index;
              const hasDigit = digit !== "";

              return (
                <TextInput
                  key={index}
                  ref={(el) => { if (el) inputRefs.current[index] = el; }}
                  style={[
                    styles.otpBox,
                    {
                      borderColor:
                        hasDigit || isFocused
                          ? accent
                          : "rgba(17, 25, 35, 0.12)",
                    },
                    { color: hasDigit ? accent : ink },
                  ]}
                  value={digit}
                  onChangeText={(text) => handleOtpChange(text, index)}
                  onKeyPress={(e) => handleKeyPress(e, index)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex(null)}
                  keyboardType="number-pad"
                  maxLength={1}
                  textAlign="center"
                  selectionColor={ink}
                />
              );
            })}
          </View>

          <View style={styles.resendRow}>
            <Text style={styles.resendTimer}>
              {timer > 0
                ? `RESEND IN 00:${timer.toString().padStart(2, "0")}`
                : "Didn't get it?"}
            </Text>
            <Pressable onPress={handleResend} disabled={timer > 0}>
              <Text
                style={[styles.resendLink, timer === 0 && { color: accent }]}
              >
                Resend code
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.privacyBox}>
          <Feather name="shield" size={20} color={"#2ecc71"} style={styles.privacyIcon} />
          <Text style={styles.privacyText}>
            Your number is encrypted and never shared with other riders or third
            parties.
          </Text>
        </View>

        <View style={styles.spacer} />

        <Pressable
          style={[
            styles.submitBtn,
            (!isOtpComplete || loading) && styles.submitBtnDisabled,
          ]}
          disabled={!isOtpComplete || loading}
          onPress={handleVerify}
        >
          {loading ? (
            <ActivityIndicator color={ink} />
          ) : (
            <Text
              style={[
                styles.submitBtnText,
                !isOtpComplete && styles.submitBtnTextDisabled,
              ]}
            >
              VERIFY & CONTINUE
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fbfbf4",
  },
  content: {
    minHeight: "100%",
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  step: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: accent,
    letterSpacing: 4,
    marginTop: 40,
    marginBottom: 8,
  },
  headerTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 44,
    lineHeight: 48,
    color: ink,
    textTransform: "uppercase",
  },
  headerSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: muted,
    marginTop: 24,
    lineHeight: 24,
  },
  headerSubtitleBold: {
    fontFamily: "Inter_600SemiBold",
    color: ink,
  },
  changeText: {
    color: accent,
    fontFamily: "Inter_400Regular",
    textDecorationLine: "underline",
    lineHeight: 32,
  },
  formSection: {
    marginTop: 40,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  otpBox: {
    flex: 1,
    aspectRatio: 0.8,
    borderRadius: 24,
    borderWidth: 1.5,
    backgroundColor: paper,
    fontFamily: "Oswald_700Bold",
    fontSize: 28,
  },
  resendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 24,
  },
  resendTimer: {
    fontFamily: "RobotoMono_400Regular",
    fontSize: 11,
    color: muted,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  resendLink: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: muted,
  },
  privacyBox: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 16,
    padding: 20,
    marginTop: 32,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  privacyIcon: {
    marginTop: 2,
  },
  privacyText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 20,
    color: muted,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 40,
  },
  submitBtn: {
    backgroundColor: accent,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    backgroundColor: "#e5eb98",
  },
  submitBtnText: {
    fontFamily: "Oswald_700Bold",
    fontSize: 20,
    color: ink,
    letterSpacing: 0.5,
  },
  submitBtnTextDisabled: {
    color: "#9ea8b3",
  },
});
