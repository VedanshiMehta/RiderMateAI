import { Feather, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState, useEffect } from "react";
import { getAuth, signInWithPhoneNumber } from "@react-native-firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Animated,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const condensedFont = Platform.select({
  web: "Arial Narrow",
  ios: "AvenirNextCondensed-Heavy",
  default: "sans-serif-condensed",
});

const COUNTRIES = [
  { name: "Afghanistan", code: "+93", flag: "🇦🇫" },
  { name: "Albania", code: "+355", flag: "🇦🇱" },
  { name: "Algeria", code: "+213", flag: "🇩🇿" },
  { name: "Andorra", code: "+376", flag: "🇦🇩" },
  { name: "Angola", code: "+244", flag: "🇦🇴" },
  { name: "Argentina", code: "+54", flag: "🇦🇷" },
  { name: "Armenia", code: "+374", flag: "🇦🇲" },
  { name: "Australia", code: "+61", flag: "🇦🇺" },
  { name: "Austria", code: "+43", flag: "🇦🇹" },
  { name: "Bahrain", code: "+973", flag: "🇧🇭" },
  { name: "Bangladesh", code: "+880", flag: "🇧🇩" },
  { name: "Belarus", code: "+375", flag: "🇧🇾" },
  { name: "Belgium", code: "+32", flag: "🇧🇪" },
  { name: "Brazil", code: "+55", flag: "🇧🇷" },
  { name: "Canada", code: "+1", flag: "🇨🇦" },
  { name: "Chile", code: "+56", flag: "🇨🇱" },
  { name: "China", code: "+86", flag: "🇨🇳" },
  { name: "Colombia", code: "+57", flag: "🇨🇴" },
  { name: "Denmark", code: "+45", flag: "🇩🇰" },
  { name: "Egypt", code: "+20", flag: "🇪🇬" },
  { name: "Finland", code: "+358", flag: "🇫🇮" },
  { name: "France", code: "+33", flag: "🇫🇷" },
  { name: "Germany", code: "+49", flag: "🇩🇪" },
  { name: "Greece", code: "+30", flag: "🇬🇷" },
  { name: "Hong Kong", code: "+852", flag: "🇭🇰" },
  { name: "India", code: "+91", flag: "🇮🇳" },
  { name: "Indonesia", code: "+62", flag: "🇮🇩" },
  { name: "Iran", code: "+98", flag: "🇮🇷" },
  { name: "Iraq", code: "+964", flag: "🇮🇶" },
  { name: "Ireland", code: "+353", flag: "🇮🇪" },
  { name: "Israel", code: "+972", flag: "🇮🇱" },
  { name: "Italy", code: "+39", flag: "🇮🇹" },
  { name: "Japan", code: "+81", flag: "🇯🇵" },
  { name: "Kenya", code: "+254", flag: "🇰🇪" },
  { name: "Kuwait", code: "+965", flag: "🇰🇼" },
  { name: "Malaysia", code: "+60", flag: "🇲🇾" },
  { name: "Mexico", code: "+52", flag: "🇲🇽" },
  { name: "Morocco", code: "+212", flag: "🇲🇦" },
  { name: "Nepal", code: "+977", flag: "🇳🇵" },
  { name: "Netherlands", code: "+31", flag: "🇳🇱" },
  { name: "New Zealand", code: "+64", flag: "🇳🇿" },
  { name: "Nigeria", code: "+234", flag: "🇳🇬" },
  { name: "Norway", code: "+47", flag: "🇳🇴" },
  { name: "Oman", code: "+968", flag: "🇴🇲" },
  { name: "Pakistan", code: "+92", flag: "🇵🇰" },
  { name: "Peru", code: "+51", flag: "🇵🇪" },
  { name: "Philippines", code: "+63", flag: "🇵🇭" },
  { name: "Poland", code: "+48", flag: "🇵🇱" },
  { name: "Portugal", code: "+351", flag: "🇵🇹" },
  { name: "Qatar", code: "+974", flag: "🇶🇦" },
  { name: "Russia", code: "+7", flag: "🇷🇺" },
  { name: "Saudi Arabia", code: "+966", flag: "🇸🇦" },
  { name: "Singapore", code: "+65", flag: "🇸🇬" },
  { name: "South Africa", code: "+27", flag: "🇿🇦" },
  { name: "South Korea", code: "+82", flag: "🇰🇷" },
  { name: "Spain", code: "+34", flag: "🇪🇸" },
  { name: "Sri Lanka", code: "+94", flag: "🇱🇰" },
  { name: "Sweden", code: "+46", flag: "🇸🇪" },
  { name: "Switzerland", code: "+41", flag: "🇨🇭" },
  { name: "Taiwan", code: "+886", flag: "🇹🇼" },
  { name: "Thailand", code: "+66", flag: "🇹🇭" },
  { name: "Turkey", code: "+90", flag: "🇹🇷" },
  { name: "Ukraine", code: "+380", flag: "🇺🇦" },
  { name: "United Arab Emirates", code: "+971", flag: "🇦🇪" },
  { name: "United Kingdom", code: "+44", flag: "🇬🇧" },
  { name: "United States", code: "+1", flag: "🇺🇸" },
  { name: "Vietnam", code: "+84", flag: "🇻🇳" },
].sort((a, b) => a.name.localeCompare(b.name));

export default function LoginScreen() {
  const router = useRouter();
  const [sendButtonScale] = useState(() => new Animated.Value(1));
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isNameFocused, setIsNameFocused] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES.find(c => c.name === "India") || COUNTRIES[0]);
  const [modalVisible, setModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isReturningUser, setIsReturningUser] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const storedName = await AsyncStorage.getItem("ridr_name");
        const storedPhone = await AsyncStorage.getItem("ridr_phone");
        if (storedName || storedPhone) {
          setIsReturningUser(true);
          if (storedName) setName(storedName);
          if (storedPhone) {
            // Extract just the 10 digit number assuming it was saved with a country code
            const digits = storedPhone.replace(/\D/g, "");
            setPhone(digits.length >= 10 ? digits.slice(-10) : digits);
          }
        }
      } catch (e) {
        console.error("Failed to load profile:", e);
      }
    };
    fetchProfile();
  }, []);

  const isValid = phone.length >= 10 && name.trim().length > 0;

  const animateSendButton = (toValue: number) => {
    Animated.spring(sendButtonScale, {
      toValue,
      useNativeDriver: true,
      speed: 22,
      bounciness: 7,
    }).start();
  };

  const handleSendOTP = async () => {
    if (!isValid) return;
    setLoading(true);
    try {
      const fullPhoneNumber = `${selectedCountry.code}${phone}`;
      const confirmation = await signInWithPhoneNumber(getAuth(), fullPhoneNumber);
      router.push({ 
        pathname: "/(auth)/otp", 
        params: { 
          phone: fullPhoneNumber, 
          verificationId: confirmation.verificationId,
          name: name.trim()
        } 
      });
    } catch (error) {
      console.error("Firebase Phone Auth Error:", error);
      alert("Failed to send OTP. Please check the phone number and try again.");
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
    <View style={styles.paper}>
      <StatusBar hidden />

      {/* Top Header Fade */}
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

        <Text style={styles.step}>STEP 01 / 02</Text>

        <Text style={styles.headerTitle}>
          {isReturningUser ? "WELCOME\nBACK" : "ENTER YOUR\nDETAILS"}
        </Text>

        <Text style={styles.headerSubtitle}>
          {isReturningUser
            ? "Verify your number to jump back in."
            : "Add your name for the dashboard, then verify your mobile number."}
        </Text>

        <View style={styles.formSection}>
          <Text style={styles.inputLabel}>YOUR NAME</Text>
          <View
            style={[
              styles.nameInputContainer,
              isNameFocused && { borderColor: accent },
            ]}
          >
            <Feather
              name="user"
              size={18}
              color={isNameFocused ? ink : muted}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.nameInput}
              placeholder="Rahul Sharma"
              placeholderTextColor={muted}
              value={name}
              onChangeText={setName}
              onFocus={() => setIsNameFocused(true)}
              onBlur={() => setIsNameFocused(false)}
            />
          </View>

          <Text style={[styles.inputLabel, { marginTop: 12 }]}>MOBILE NUMBER</Text>
          <View style={styles.inputsRow}>
            <Pressable
              style={styles.countryPicker}
              onPress={() => setModalVisible(true)}
            >
              <Text style={{ fontSize: 18 }}>{selectedCountry.flag}</Text>
              <Text style={styles.countryCodeText}>{selectedCountry.code}</Text>
              <Feather name="chevron-down" size={16} color={ink} />
            </Pressable>

            <View
              style={[
                styles.phoneInputContainer,
                isFocused && { borderColor: accent },
              ]}
            >
              <Feather
                name="phone"
                size={18}
                color={isFocused ? ink : muted}
                style={styles.phoneIcon}
              />
              <TextInput
                style={styles.phoneInput}
                placeholder="98765 43210"
                placeholderTextColor={muted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                maxLength={10}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
              />
            </View>
          </View>
          <Text style={styles.disclaimer}>
            STANDARD MESSAGE RATES MAY APPLY
          </Text>
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            <Text style={styles.infoTextBold}>New to RIDR? </Text>
            Your account will be created automatically after verification. No
            password to remember.
          </Text>
        </View>

        <View style={styles.dividerContainer}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR CONTINUE WITH</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.socialButtons}>
          <Pressable style={styles.socialBtn}>
            <Text style={styles.socialBtnText}>Google</Text>
          </Pressable>
          <Pressable style={styles.socialBtn}>
            <Text style={styles.socialBtnText}>Apple</Text>
          </Pressable>
        </View>

        <View style={styles.spacer} />

        <Animated.View style={{ transform: [{ scale: sendButtonScale }] }}>
          <Pressable
            style={[
              styles.submitBtn,
              (!isValid || loading) && styles.submitBtnDisabled,
            ]}
            onPress={handleSendOTP}
            onHoverIn={() => isValid && !loading && animateSendButton(1.02)}
            onHoverOut={() => animateSendButton(1)}
            onPressIn={() => isValid && !loading && animateSendButton(0.97)}
            onPressOut={() => animateSendButton(1)}
            disabled={!isValid || loading}
          >
            {loading ? (
              <ActivityIndicator color={ink} />
            ) : (
              <Text
                style={[
                  styles.submitBtnText,
                  !isValid && styles.submitBtnTextDisabled,
                ]}
              >
                SEND OTP
              </Text>
            )}
          </Pressable>
        </Animated.View>
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Country</Text>
            <Pressable
              onPress={() => setModalVisible(false)}
              style={styles.modalClose}
            >
              <MaterialIcons name="close" size={24} color={ink} />
            </Pressable>
          </View>
          <FlatList
            data={COUNTRIES}
            keyExtractor={(item) => item.name}
            renderItem={({ item }) => (
              <Pressable
                style={styles.countryItem}
                onPress={() => {
                  setSelectedCountry(item);
                  setModalVisible(false);
                }}
              >
                <Text style={styles.countryFlag}>{item.flag}</Text>
                <Text style={styles.countryName}>{item.name}</Text>
                <Text style={styles.countryDialCode}>{item.code}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  paper: {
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
    marginTop: 30,
    marginBottom: 8,
  },
  headerTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 40,
    lineHeight: 48,
    color: ink,
    textTransform: "uppercase",
  },
  headerSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: muted,
    marginTop: 10,
    lineHeight: 24,
  },
  formSection: {
    marginTop: 40,
  },
  inputLabel: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 1.5,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  nameInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 56,
    marginBottom: 12,
  },
  nameInput: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    color: ink,
    paddingLeft: 12,
  },
  inputIcon: {
    marginRight: 0,
  },
  inputsRow: {
    flexDirection: "row",
    gap: 12,
  },
  countryPicker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: paper,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 56,
    width: 100,
  },
  countryCodeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    color: ink,
  },
  phoneInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: paper,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 24,
    paddingHorizontal: 16,
    height: 56,
  },
  phoneIcon: {
    marginRight: 8,
  },
  phoneInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: ink,
  },
  disclaimer: {
    fontFamily: "RobotoMono_400Regular",
    fontSize: 10,
    color: muted,
    letterSpacing: 1,
    marginTop: 16,
    textTransform: "uppercase",
  },
  infoCard: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
  },
  infoText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 20,
    color: muted,
  },
  infoTextBold: {
    fontFamily: "Inter_600SemiBold",
    color: ink,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 48,
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(17, 25, 35, 0.1)",
  },
  dividerText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: muted,
    letterSpacing: 1,
    marginHorizontal: 16,
  },
  socialButtons: {
    flexDirection: "row",
    gap: 16,
    marginTop: 24,
  },
  socialBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: paper,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.12)",
    borderRadius: 24,
    height: 56,
  },
  socialBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: ink,
  },
  spacer: {
    minHeight: 25,
  },
  submitBtn: {
    backgroundColor: accent,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnDisabled: {
    backgroundColor: "#e5ed85",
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
  modalContent: {
    flex: 1,
    backgroundColor: "#fbfbf4",
    paddingTop: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(17, 25, 35, 0.1)",
  },
  modalTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 18,
    color: ink,
  },
  modalClose: {
    padding: 8,
  },
  countryItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(17, 25, 35, 0.05)",
  },
  countryFlag: {
    fontSize: 24,
    marginRight: 16,
  },
  countryName: {
    fontFamily: "Inter_500Medium",
    flex: 1,
    fontSize: 16,
    color: ink,
  },
  countryDialCode: {
    fontFamily: "RobotoMono_400Regular",
    fontSize: 16,
    color: muted,
  },
});
