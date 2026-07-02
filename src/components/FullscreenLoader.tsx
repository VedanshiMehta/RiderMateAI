import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Modal, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface FullscreenLoaderProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
}

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";

export const FullscreenLoader: React.FC<FullscreenLoaderProps> = ({ 
  visible, 
  title = "PROCESSING", 
  subtitle = "Our AI is analyzing your voice command..." 
}) => {
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      progressAnim.setValue(0);
      Animated.loop(
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: false, // width animation doesn't support native driver
        })
      ).start();
    } else {
      progressAnim.stopAnimation();
    }
  }, [visible]);

  if (!visible) {
    return null;
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%']
  });

  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.overlay}>
        <LinearGradient
          colors={['rgba(255,255,255,0.96)', 'rgba(244,243,239,0.98)']}
          style={styles.container}
        >
          <View style={styles.content}>
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={['#e3f09b', accent]}
                style={styles.iconBackground}
              >
                <Ionicons name="sparkles" size={40} color={ink} />
              </LinearGradient>
              <ActivityIndicator 
                size={120} 
                color={accent} 
                style={styles.spinner} 
              />
            </View>

            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
                  <LinearGradient
                    colors={['#e3f09b', accent]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFill}
                  />
                </Animated.View>
              </View>
              <Text style={styles.loadingText}>Connecting to RiderMate AI...</Text>
            </View>
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  iconContainer: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  iconBackground: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
    elevation: 10,
    shadowColor: accent,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  spinner: {
    position: 'absolute',
    zIndex: 1,
  },
  title: {
    fontFamily: "Oswald_700Bold",
    fontSize: 28,
    color: ink,
    textAlign: 'center',
    textTransform: "uppercase",
    marginBottom: 12,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    color: muted,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
    marginBottom: 40,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },
  progressBar: {
    width: '80%',
    height: 6,
    backgroundColor: '#e6ebf0',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
  },
  loadingText: {
    fontFamily: "RobotoMono_500Medium",
    fontSize: 12,
    color: ink,
    letterSpacing: 1,
  },
});
