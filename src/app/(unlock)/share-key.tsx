import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../context/AuthContext';
import { getFirestore, collection, query, orderBy, onSnapshot } from '@react-native-firebase/firestore';
import { shareKey, logActivity } from '../../services/userService';

const primaryGreen = "#00a859";
const ink = "#111923";
const paper = "#ffffff";
const muted = "#65707d";
const surface = "#f4f3ef";

export default function ShareKeyScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeKeys, setActiveKeys] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const db = getFirestore();
    const q = query(collection(db, "users", user.uid, "sharedKeys"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const keys = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setActiveKeys(keys);
    });

    return () => unsubscribe();
  }, [user]);

  const handleShareKey = async () => {
    if (!user || isProcessing) return;
    if (phoneNumber.length < 10) {
      Alert.alert("Invalid Number", "Please enter a valid 10-digit phone number.");
      return;
    }

    setIsProcessing(true);

    try {
      await shareKey(user.uid, phoneNumber);
      
      await logActivity(user.uid, {
        type: "share_key",
        title: "Digital Key Shared",
        subtitle: `Access granted to ${phoneNumber}`,
        iconProvider: "Ionicons",
        iconName: "people-outline",
        iconColor: "#ff7043",
        bgColor: "#ffebee",
        rotation: "0deg",
      });

      setPhoneNumber('');
      Alert.alert("Success", `A temporary digital key has been generated for ${phoneNumber}. It will expire in 24 hours.`);
    } catch (error) {
      console.error("Failed to share key:", error);
      Alert.alert("Error", "Could not share key. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['rgba(255,255,255,1)', 'rgba(255,255,255,0.8)', 'rgba(244,243,239,0)']}
        style={[styles.headerGradient, { paddingTop: insets.top + 10 }]}
      >
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={20} color={ink} />
        </Pressable>
        <Text style={styles.headerTitle}>SHARE KEY</Text>
        <View style={{ width: 44 }} />
      </LinearGradient>

      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 80, paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <View style={styles.heroIconWrapper}>
            <Ionicons name="key" size={48} color={primaryGreen} />
            <View style={styles.pulseRing} />
          </View>
          <Text style={styles.heroTitle}>GRANT TEMPORARY ACCESS</Text>
          <Text style={styles.heroSubtitle}>
            Share a digital key with a trusted friend. They will be able to unlock your bike using their own RiderMate app for the next 24 hours.
          </Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>FRIEND's PHONE NUMBER</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.input}
              placeholder="98765 43210"
              placeholderTextColor="#99a4b0"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              maxLength={10}
            />
          </View>
        </View>

        <Pressable 
          style={[styles.actionBtn, phoneNumber.length < 10 && styles.actionBtnDisabled]} 
          onPress={handleShareKey}
          disabled={phoneNumber.length < 10 || isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color={paper} />
          ) : (
            <Text style={[styles.actionBtnText, phoneNumber.length < 10 && { color: muted }]}>
              GENERATE DIGITAL KEY
            </Text>
          )}
        </Pressable>

        <View style={styles.divider} />

        <Text style={styles.sectionHeader}>ACTIVE KEYS ({activeKeys.length})</Text>
        
        {activeKeys.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={32} color={muted} style={{ marginBottom: 12, opacity: 0.5 }} />
            <Text style={styles.emptyText}>You haven't shared your key with anyone yet.</Text>
          </View>
        ) : (
          activeKeys.map((key) => (
            <View key={key.id} style={styles.keyCard}>
              <View style={styles.keyAvatar}>
                <Text style={styles.keyAvatarText}>{key.phoneNumber.substring(0, 2)}</Text>
              </View>
              <View style={styles.keyInfo}>
                <Text style={styles.keyPhone}>+91 {key.phoneNumber}</Text>
                <Text style={styles.keyExpiry}>Expires in 24 hours</Text>
              </View>
              <View style={styles.keyStatusBadge}>
                <Text style={styles.keyStatusText}>ACTIVE</Text>
              </View>
            </View>
          ))
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 20,
    zIndex: 10,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: paper,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerTitle: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 18,
    color: ink,
    letterSpacing: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  heroIconWrapper: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e8ede6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  pulseRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: 'rgba(0, 168, 89, 0.2)',
  },
  heroTitle: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 24,
    color: ink,
    marginBottom: 8,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: muted,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontFamily: 'RobotoMono_500Medium',
    fontSize: 12,
    color: muted,
    letterSpacing: 1,
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: surface,
    borderRadius: 16,
    paddingHorizontal: 20,
    height: 64,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  countryCode: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: ink,
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: ink,
  },
  actionBtn: {
    backgroundColor: primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
    shadowColor: primaryGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  actionBtnDisabled: {
    backgroundColor: '#e2e8f0',
    shadowOpacity: 0,
    elevation: 0,
  },
  actionBtnText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 16,
    color: paper,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 40,
  },
  sectionHeader: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 16,
    color: ink,
    letterSpacing: 1,
    marginBottom: 16,
  },
  emptyState: {
    backgroundColor: surface,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: muted,
    textAlign: 'center',
  },
  keyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: paper,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  keyAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ffccbc',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  keyAvatarText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 16,
    color: '#ff7043',
  },
  keyInfo: {
    flex: 1,
  },
  keyPhone: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: ink,
    marginBottom: 2,
  },
  keyExpiry: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: muted,
  },
  keyStatusBadge: {
    backgroundColor: '#e8ede6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  keyStatusText: {
    fontFamily: 'Oswald_700Bold',
    fontSize: 10,
    color: primaryGreen,
  },
});
