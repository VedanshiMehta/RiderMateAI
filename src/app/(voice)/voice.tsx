import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Linking,
  Alert,
  TextInput,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";
import * as Speech from "expo-speech";
import * as Contacts from "expo-contacts";
import * as Location from "expo-location";
import { useRoute } from "../../context/RouteContext";
import { useAuth } from "../../context/AuthContext";
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, deleteDoc, doc, writeBatch } from "@react-native-firebase/firestore";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import * as Device from "expo-device";
import { processVoiceCommand } from "../../services/geminiService";
import { FullscreenLoader } from "../../components/FullscreenLoader";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const surface = "#f4f3ef"; // much lighter beige for cards

export default function VoiceScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setRoute } = useRoute();
  const { user } = useAuth();
  
  const [isListening, setIsListening] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [recentCommands, setRecentCommands] = useState<{ id: string, text: string, time: string }[]>([]);
  const [debugText, setDebugText] = useState("");

  const wave1 = useRef(new Animated.Value(1)).current;
  const wave2 = useRef(new Animated.Value(1)).current;
  const wave3 = useRef(new Animated.Value(1)).current;
  const wave4 = useRef(new Animated.Value(1)).current;
  const glowScale = useRef(new Animated.Value(1)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  const lastCommandTime = useRef<number>(0);
  const lastCommandText = useRef<string>("");

  const wave1Opacity = wave1.interpolate({ inputRange: [1, 2.8], outputRange: [0.28, 0] });
  const wave2Opacity = wave2.interpolate({ inputRange: [1, 2.8], outputRange: [0.28, 0] });
  const wave3Opacity = wave3.interpolate({ inputRange: [1, 2.8], outputRange: [0.28, 0] });
  const wave4Opacity = wave4.interpolate({ inputRange: [1, 2.8], outputRange: [0.28, 0] });

  useEffect(() => {
    const createWave = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 2.8,
            duration: 3000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, { toValue: 1, duration: 0, useNativeDriver: true }),
        ])
      );
    };

    animationRef.current = Animated.parallel([
      createWave(wave1, 0),
      createWave(wave2, 700),
      createWave(wave3, 1400),
      createWave(wave4, 2100),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowScale, { toValue: 1.15, duration: 1200, useNativeDriver: true }),
          Animated.timing(glowScale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ])
      ),
    ]);

    animationRef.current.start();

    return () => {
      if (animationRef.current) animationRef.current.stop();
      ExpoSpeechRecognitionModule.abort();
      Speech.stop();
    };
  }, [wave1, wave2, wave3, wave4, glowScale]);

  useEffect(() => {
    if (!user) return;
    const db = getFirestore();
    const commandsRef = collection(db, "users", user.uid, "recent_commands");
    const q = query(commandsRef, orderBy("createdAt", "desc"), limit(50));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const cmds = snapshot.docs.map(doc => {
        const data = doc.data();
        let timeLabel = "Just now";
        if (data.createdAt) {
          const diffMs = Date.now() - data.createdAt.toMillis();
          const diffMins = Math.floor(diffMs / 60000);
          if (diffMins > 60) {
            timeLabel = `${Math.floor(diffMins / 60)} hr ago`;
          } else if (diffMins > 0) {
            timeLabel = `${diffMins} min ago`;
          }
        }
        return {
          id: doc.id,
          text: data.text,
          time: timeLabel
        };
      });
      setRecentCommands(cmds);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDeleteCommand = async (id: string) => {
    if (!user) return;
    try {
      const db = getFirestore();
      await deleteDoc(doc(db, "users", user.uid, "recent_commands", id));
    } catch (e) {
      console.error("Failed to delete command", e);
    }
  };

  const handleClearAll = async () => {
    if (!user) return;
    try {
      const db = getFirestore();
      const batch = writeBatch(db);
      recentCommands.forEach(cmd => {
        batch.delete(doc(db, "users", user.uid, "recent_commands", cmd.id));
      });
      await batch.commit();
    } catch (e) {
      console.error("Failed to clear commands", e);
    }
  };

  useEffect(() => {
    const startMic = async () => {
      try {
        if (isListening) {
          Speech.stop(); // Stop any active talking when listening starts
          const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
          if (perm.status === 'granted') {
            ExpoSpeechRecognitionModule.start({ lang: 'en-US', continuous: false });
          } else {
            console.warn("Microphone permission denied");
            setIsListening(false);
          }
        } else {
          ExpoSpeechRecognitionModule.stop();
        }
      } catch (e) {
        console.error("Speech start error:", e);
        setIsListening(false);
      }
    };
    
    startMic();
  }, [isListening]);

  const toggleListening = () => {
    setIsListening(prev => !prev);
  };

  const isProcessingRef = useRef(false);

  const executeVoiceCommand = async (text: string) => {
    setIsProcessing(true);
    isProcessingRef.current = true;
    try {
      const action = await processVoiceCommand(text);
      
      if (action.type === "speak" && action.text.includes("encountered an error")) {
         Alert.alert("Gemini AI Error", "Failed to reach Gemini. Please check your internet connection or API limits.");
      }

      switch (action.type) {
        case "navigate":
          try { Speech.speak(`Finding route to ${action.destination}.`); } catch(e) {}
          if (action.destination.toLowerCase() === "home") {
            setRoute("Home", 19.1234, 72.8888);
            setTimeout(() => router.push('/(tabs)/map'), 1500);
          } else {
            try {
              const geocode = await Location.geocodeAsync(action.destination);
              if (geocode.length > 0) {
                setRoute(action.destination, geocode[0].latitude, geocode[0].longitude);
                setTimeout(() => router.push('/(tabs)/map'), 1500);
              } else {
                try { Speech.speak(`I couldn't find a location for ${action.destination}.`); } catch(e) {}
              }
            } catch (err) {
               try { Speech.speak(`Failed to search for ${action.destination}.`); } catch(e) {}
            }
          }
          break;
          
        case "dashboard":
          try { Speech.speak(`Opening your ${action.dashboardType} dashboard.`); } catch(e) {}
          setTimeout(() => {
            if (action.dashboardType === "fuel") router.push('/(fuel-ai)/fuel-ai' as never);
            else if (action.dashboardType === "fatigue") router.push('/(fatigue)/fatigue' as never);
            else router.push('/(tabs)/group' as never);
          }, 1500);
          break;
          
        case "call":
          try { Speech.speak(`Searching for ${action.contactName}...`); } catch(e) {}
          const { status } = await Contacts.requestPermissionsAsync();
          if (status === 'granted') {
            const { data } = await Contacts.getContactsAsync({ name: action.contactName });
            if (data.length > 0 && data[0].phoneNumbers && data[0].phoneNumbers.length > 0) {
              const contact = data[0];
              const phone = contact.phoneNumbers![0].digits || contact.phoneNumbers![0].number;
              try { Speech.speak(`Calling ${contact.name || action.contactName}.`); } catch(e) {}
              setTimeout(async () => {
                const url = `tel:${phone}`;
                if (await Linking.canOpenURL(url)) await Linking.openURL(url);
                else Alert.alert("Dialer Unavailable", "This device does not support phone calls.");
              }, 1500);
              return;
            }
          }
          try { Speech.speak(`I couldn't find a phone number for ${action.contactName}.`); } catch(e) {}
          break;
          
        case "message":
          try { Speech.speak(`Drafting message to ${action.contactName}.`); } catch(e) {}
          setTimeout(() => Alert.alert("Messaging", `Drafting message to ${action.contactName}:\n${action.message || ""}`), 1500);
          break;
          
        case "music_play":
          try { Speech.speak("Opening your music player."); } catch(e) {}
          setTimeout(() => {
            if (Platform.OS === 'android') {
              Linking.sendIntent('android.intent.action.MUSIC_PLAYER').catch(() => Alert.alert("Error", "Could not open music player."));
            } else {
              Linking.openURL('music://').catch(() => Linking.openURL('spotify://'));
            }
          }, 1500);
          break;
          
        case "music_pause":
          try { Speech.speak("Music paused."); } catch(e) {}
          Alert.alert("Music", "Playback Paused");
          break;
          
        case "score":
          try { Speech.speak("Your last ride safety score was 94. You are doing great!"); } catch(e) {}
          break;
          
        case "speak":
          try { Speech.speak(action.text); } catch(e) {}
          break;
      }
    } catch (error: any) {
      Alert.alert("Execution Error", error.message);
    } finally {
      setIsProcessing(false);
      isProcessingRef.current = false;
    }
  };

  useSpeechRecognitionEvent('result', async (event) => {
    // Only process if it's the final result (to prevent double-firing partials)
    if (event.isFinal === false) return;
    
    // Prevent overlapping simultaneous fires
    if (isProcessingRef.current) return;

    const text = event.results[0]?.transcript;
    if (text) {
      const normalizedText = text.trim().toLowerCase();
      const now = Date.now();
      
      // Strict 3-second debounce on the exact same command
      if (normalizedText === lastCommandText.current && now - lastCommandTime.current < 3000) {
        return;
      }
      lastCommandText.current = normalizedText;
      lastCommandTime.current = now;

      console.log('Voice Command Received:', text);
      setIsListening(false);
      
      // Save to Firestore
      if (user) {
        try {
          const db = getFirestore();
          await addDoc(collection(db, "users", user.uid, "recent_commands"), {
            text,
            createdAt: serverTimestamp(),
          });
        } catch (e) {
          console.error("Failed to save command to Firestore", e);
        }
      }

      executeVoiceCommand(text);
    }
  });

  useSpeechRecognitionEvent('end', () => setIsListening(false));
  useSpeechRecognitionEvent('error', (event) => {
    setIsListening(false);
    // Suppress common expected network timeout errors, but show others
    if (event.error !== 'no-speech') {
      Alert.alert("Speech Engine Error", `${event.error}: ${event.message}\n\n(If you are on an Android Emulator, make sure Google Speech is installed and your app is rebuilt!)`);
    }
  });

  return (
    <View style={styles.container}>
      <FullscreenLoader visible={isProcessing} />
      <LinearGradient
        colors={["#f5f8d9", "#fafafa", "#ffffff"]}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={ink} />
          </Pressable>
          <Text style={styles.headerLogo}>RIDR</Text>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>HANDS-FREE · VOICE</Text>
          <Text style={styles.title}>JUST SAY IT.</Text>
          <Text style={styles.subtitle}>
            Navigate, call, check fuel — without lifting a finger from the bars.
          </Text>
        </View>

        {/* Interaction Box */}
        <View style={styles.interactionBox}>
          <LinearGradient
            colors={["#e3f09b", "#f6f9e6", "#ffffff"]}
            start={{ x: 0, y: 0.2 }}
            end={{ x: 1, y: 0.8 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 24 }]}
          />
          <View style={styles.micContainer}>
            {/* Concentric Pulse Rings */}
            <Animated.View
              style={[
                styles.wave,
                {
                  transform: [{ scale: wave1 }],
                  opacity: wave1Opacity,
                },
              ]}
            />

            <Animated.View
              style={[
                styles.wave,
                {
                  transform: [{ scale: wave2 }],
                  opacity: wave2Opacity,
                },
              ]}
            />

            <Animated.View
              style={[
                styles.wave,
                {
                  transform: [{ scale: wave3 }],
                  opacity: wave3Opacity,
                },
              ]}
            />

            <Animated.View
              style={[
                styles.wave,
                {
                  transform: [{ scale: wave4 }],
                  opacity: wave4Opacity,
                },
              ]}
            />

            <Animated.View
              style={[
                styles.micGlow,
                {
                  transform: [{ scale: glowScale }],
                },
              ]}
            />

            <Pressable style={styles.micCircle} onPress={toggleListening}>
              <Feather name={isListening ? "mic" : "mic-off"} size={36} color={ink} />
            </Pressable>
          </View>
          <Text style={styles.listeningTitle}>{isListening ? "LISTENING..." : "PUSH TO TALK"}</Text>
          <Text style={styles.listeningSubtitle}>
            {isListening ? "Listening · respond anytime" : "Tap the microphone to speak"}
          </Text>
        </View>

        {/* Debug Testing Input (To bypass broken emulator microphone) */}
        {!Device.isDevice && (
          <View style={styles.section}>
            <Text style={styles.sectionHeader}>DEBUG TESTER</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={{ flex: 1, backgroundColor: paper, borderRadius: 12, paddingHorizontal: 16, height: 48, fontSize: 14, fontFamily: 'Inter_400Regular', color: ink }}
                placeholder="Type command here (e.g., Navigate home)"
                placeholderTextColor={muted}
                value={debugText}
                onChangeText={setDebugText}
                onSubmitEditing={() => {
                  if (debugText) {
                    setRecentCommands(prev => [
                      { id: Date.now().toString(), text: debugText, time: "Just now" },
                      ...prev.slice(0, 4)
                    ]);
                    executeVoiceCommand(debugText);
                    setDebugText("");
                  }
                }}
              />
            </View>
          </View>
        )}

        {/* Try Saying Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>TRY SAYING</Text>
          <View style={styles.cardList}>
            <View style={styles.card}>
              <View style={[styles.iconCircle, { backgroundColor: "#e8efa0" }]}>
                <Feather
                  name="navigation"
                  size={16}
                  color="#9cae00"
                  style={{ transform: [{ rotate: "45deg" }] }}
                />
              </View>
              <Text style={styles.cardText}>"Navigate home"</Text>
            </View>

            <View style={styles.card}>
              <View style={[styles.iconCircle, { backgroundColor: "#e8efa0" }]}>
                <MaterialCommunityIcons
                  name="gas-station-outline"
                  size={18}
                  color="#9cae00"
                />
              </View>
              <Text style={styles.cardText}>"What's my fuel level?"</Text>
            </View>

            <View style={styles.card}>
              <View style={[styles.iconCircle, { backgroundColor: "#e8efa0" }]}>
                <Feather name="phone" size={16} color="#9cae00" />
              </View>
              <Text style={styles.cardText}>"Call Dad"</Text>
            </View>

            <View style={styles.card}>
              <View style={[styles.iconCircle, { backgroundColor: "#e8efa0" }]}>
                <Feather name="music" size={16} color="#9cae00" />
              </View>
              <Text style={styles.cardText}>"Play road trip playlist"</Text>
            </View>
          </View>
        </View>

        {/* Recent Section */}
        <View style={styles.section}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={[styles.sectionHeader, { marginBottom: 0 }]}>RECENT</Text>
            {recentCommands.length > 0 && (
              <Pressable onPress={handleClearAll} style={{ padding: 4 }}>
                <Text style={{ fontFamily: "RobotoMono_500Medium", fontSize: 10, color: "#ff4444", letterSpacing: 2, textTransform: "uppercase" }}>CLEAR ALL</Text>
              </Pressable>
            )}
          </View>
          
          <ScrollView style={styles.cardList} nestedScrollEnabled={true}>
            {recentCommands.length === 0 ? (
              <View style={[styles.card, { justifyContent: 'center', alignItems: 'center', paddingVertical: 32 }]}>
                <Feather name="mic-off" size={24} color={muted} style={{ marginBottom: 8 }} />
                <Text style={{ fontFamily: "Inter_400Regular", color: muted, fontSize: 14 }}>No recent voice commands</Text>
              </View>
            ) : recentCommands.map((cmd) => {
              let iconName = "mic";
              let iconColor = "#9cae00";
              let bgColor = "#e8efa0";
              let rotation = "0deg";
              
              const lower = cmd.text.toLowerCase();
              if (lower.includes("navigate") || lower.includes("route")) {
                iconName = "navigation";
                iconColor = "#2b823e";
                bgColor = "#cce8cc";
                rotation = "45deg";
              } else if (lower.includes("call") || lower.includes("phone")) {
                iconName = "phone";
                iconColor = "#2b823e";
                bgColor = "#cce8cc";
              } else if (lower.includes("play") || lower.includes("pause") || lower.includes("music")) {
                iconName = "music";
              }

              const renderRightActions = () => (
                <Pressable
                  style={{ backgroundColor: '#ff4444', justifyContent: 'center', alignItems: 'center', width: 80, borderRadius: 16, marginBottom: 12 }}
                  onPress={() => handleDeleteCommand(cmd.id)}
                >
                  <Feather name="trash-2" size={20} color="#ffffff" />
                </Pressable>
              );

              const formattedText = cmd.text.charAt(0).toUpperCase() + cmd.text.slice(1);

              return (
                <ReanimatedSwipeable key={cmd.id} renderRightActions={renderRightActions} containerStyle={{ marginBottom: 12 }}>
                  <View style={[styles.card, { marginBottom: 0 }]}>
                    <View style={[styles.iconCircle, { backgroundColor: bgColor }]}>
                      <Feather
                        name={iconName as any}
                        size={16}
                        color={iconColor}
                        style={{ transform: [{ rotate: rotation }] }}
                      />
                    </View>
                    <View style={styles.cardTextContainer}>
                      <Text style={styles.cardText}>{formattedText}</Text>
                      <Text style={styles.cardSubtext}>{cmd.time} · executed</Text>
                    </View>
                  </View>
                </ReanimatedSwipeable>
              );
            })}
          </ScrollView>
        </View>

        {/* Wake Word Section */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>WAKE WORD</Text>
          <View style={[styles.card, { justifyContent: "space-between" }]}>
            <Text style={styles.cardText}>"Hey RIDR"</Text>
            <Text style={styles.activeBadge}>ACTIVE</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 32,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.04)",
  },
  headerLogo: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: muted,
    letterSpacing: 2,
  },
  heroSection: {
    marginBottom: 32,
  },
  kicker: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#b0c200",
    letterSpacing: 2,
    marginBottom: 12,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 42,
    color: ink,
    textTransform: "uppercase",
    lineHeight: 46,
    marginBottom: 16,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: muted,
    lineHeight: 22,
    paddingRight: 20,
  },
  interactionBox: {
    borderRadius: 24,
    paddingVertical: 56,
    alignItems: "center",
    marginBottom: 32,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
    position: "relative",
  },
  micContainer: {
    width: 240,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
    position: "relative",
  },
  pulseRing: {
    position: "absolute",
    backgroundColor: accent,
  },
  listeningTitle: {
    fontFamily: "Oswald_700Bold",
    fontSize: 22,
    color: ink,
    marginBottom: 8,
  },
  listeningSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: muted,
  },
  section: {
    marginBottom: 24,
    backgroundColor: paper,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: "rgba(17, 25, 35, 0.08)",
  },
  sectionHeader: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: muted,
    letterSpacing: 2,
    marginBottom: 20,
    textTransform: "uppercase",
  },
  cardList: {
    gap: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: surface,
    padding: 16,
    borderRadius: 20,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  cardTextContainer: {
    flex: 1,
  },
  cardText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: ink,
  },
  cardSubtext: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: muted,
    marginTop: 4,
  },
  activeBadge: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 10,
    color: "#2b823e",
    letterSpacing: 1,
  },
  wave: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: "#c7df00",
  },

  micGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(199,223,0,0.18)",
  },

  micCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#c7df00",
    alignItems: "center",
    justifyContent: "center",

    shadowColor: "#c7df00",
    shadowOpacity: 0.7,
    shadowRadius: 25,
    shadowOffset: {
      width: 0,
      height: 0,
    },

    elevation: 15,
  },
});
