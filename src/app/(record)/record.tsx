import { Feather, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import { ICONS } from "../../constants/icons";

const accent = "#c7df00";
const ink = "#111923";
const muted = "#65707d";
const paper = "#ffffff";
const surface = "#f4f3ef"; 

export default function RecordScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { videoPath, sensorLog } = useLocalSearchParams();

  // Generate highlights from sensor log (or use static fallback)
  const highlights = useMemo(() => {
    if (!sensorLog) return null;
    try {
      const log = JSON.parse(sensorLog as string);
      if (!log || log.length === 0) return null;
      
      const speedSorted = [...log].sort((a,b) => b.speed - a.speed);
      const leanSorted = [...log].sort((a,b) => Math.abs(b.gyro?.y || 0) - Math.abs(a.gyro?.y || 0));

      const topSpeed = speedSorted[0];
      const topLean = leanSorted[0];

      let h = [];
      h.push({ time: 0, desc: "Ride started", icon: "play" });

      if (topSpeed && topSpeed.speed > 5) {
        h.push({ time: topSpeed.timestamp, desc: `Top speed burst · ${Math.round(topSpeed.speed)} km/h`, icon: "zap" });
      }
      
      if (topLean && Math.abs(topLean.gyro?.y || 0) > 0.5) {
        h.push({ time: topLean.timestamp, desc: `Sharp cornering detected`, icon: "refresh-cw" });
      }
      
      h = h.filter((v,i,a)=>a.findIndex(t=>(t.time === v.time))===i);
      return h.sort((a,b) => a.time - b.time);
    } catch (e) {
      return null;
    }
  }, [sensorLog]);

  // Video Player Setup
  const uri = (videoPath as string)?.startsWith('file://') ? videoPath : `file://${videoPath}`;
  const videoSource = videoPath ? { uri } : null;
  const player = useVideoPlayer(videoSource, (setup) => {
    setup.loop = true;
    if (videoSource) setup.play();
  });

  const jumpToTime = (seconds: number) => {
    if (player) {
      player.currentTime = seconds;
      player.play();
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={["#e8eed8", "#fcfcf7", "#ffffff"]}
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
          {/* Secret button to launch capture MVP for testing */}
          <Pressable style={styles.backBtn} onPress={() => router.push('/(record)/capture')}>
            <Feather name="camera" size={20} color={ink} />
          </Pressable>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <Text style={styles.kicker}>MEMORIES · HIGHLIGHTS</Text>
          <Text style={styles.title}>YOUR RIDE, EDITED.</Text>
          <Text style={styles.subtitle}>
            AI stitches the best moments — top speed, scenic stretches, group laughs — into a 60-second reel.
          </Text>
        </View>

        {/* Main Video Player Card */}
        <View style={styles.playerCard}>
          <LinearGradient
            colors={["#ffbba8", "#fcf1cc", "#e5f1c2"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {ICONS.GridPattern && <ICONS.GridPattern />}
          
          {videoPath ? (
            <VideoView 
              player={player} 
              style={StyleSheet.absoluteFill} 
              contentFit="cover"
            />
          ) : (
            <View style={styles.playButtonContainer} pointerEvents="box-none">
              <View style={styles.playButtonOuter}>
                <View style={styles.playButtonInner}>
                  <Ionicons name="play" size={32} color={ink} style={{ marginLeft: 4 }} />
                </View>
              </View>
            </View>
          )}
          
          <View style={styles.playerTopRow} pointerEvents="none">
            <View style={styles.badgePill}>
              <Text style={styles.badgeText}>AUTO · 0:58</Text>
            </View>
          </View>

          <View style={styles.playerBottomRow} pointerEvents="none">
            <Text style={styles.videoTitle}>DAKOR LOOP</Text>
            <Text style={styles.videoSubtitle}>Sun 08 Jun · 64 km · 14 clips</Text>
          </View>
        </View>

        {/* Reel Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>REEL TIMELINE</Text>
          <View style={styles.timelineContainer}>
            {highlights && highlights.length > 0 ? (
              highlights.map((h: any, i: number) => (
                <Pressable 
                  key={i} 
                  style={styles.timelineItem}
                  onPress={() => jumpToTime(h.time)}
                >
                  <Text style={styles.timeText}>{formatTime(h.time)}</Text>
                  <Feather name={h.icon as any} size={16} color={ink} style={styles.timelineIcon} />
                  <Text style={styles.timelineDesc}>{h.desc}</Text>
                </Pressable>
              ))
            ) : (
              // Static fallback timeline
              <>
                <View style={styles.timelineItem}>
                  <Text style={styles.timeText}>00:04</Text>
                  <Feather name="camera" size={16} color={ink} style={styles.timelineIcon} />
                  <Text style={styles.timelineDesc}>Pack rolls out · Bandra</Text>
                </View>
                <View style={styles.timelineItem}>
                  <Text style={styles.timeText}>00:18</Text>
                  <Feather name="play" size={16} color={ink} style={styles.timelineIcon} />
                  <Text style={styles.timelineDesc}>Sea Link cruise · 88 km/h</Text>
                </View>
                <View style={styles.timelineItem}>
                  <Text style={styles.timeText}>00:34</Text>
                  <Feather name="scissors" size={16} color={ink} style={styles.timelineIcon} />
                  <Text style={styles.timelineDesc}>Ghat switchback · lean angle 32°</Text>
                </View>
                <View style={styles.timelineItem}>
                  <Text style={styles.timeText}>00:48</Text>
                  <Feather name="music" size={16} color={ink} style={styles.timelineIcon} />
                  <Text style={styles.timelineDesc}>Summit panorama</Text>
                </View>
              </>
            )}
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, { color: "#b4cc00" }]}>
              {highlights ? highlights.length : '14'}
            </Text>
            <Text style={styles.statLabel}>CLIPS</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>0:58</Text>
            <Text style={styles.statLabel}>LENGTH</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>4K</Text>
            <Text style={styles.statLabel}>QUALITY</Text>
          </View>
        </View>

        {/* Action Buttons Row */}
        <View style={styles.actionButtonsRow}>
          <Pressable style={styles.actionBtnOutline}>
            <Feather name="download" size={20} color={ink} style={styles.actionBtnIcon} />
            <Text style={styles.actionBtnOutlineText}>Save</Text>
          </Pressable>
          <Pressable style={styles.actionBtnOutline}>
            <Feather name="scissors" size={20} color={ink} style={styles.actionBtnIcon} />
            <Text style={styles.actionBtnOutlineText}>Edit</Text>
          </Pressable>
          <Pressable style={styles.actionBtnSolid}>
            <Feather name="share-2" size={20} color={ink} style={styles.actionBtnIcon} />
            <Text style={styles.actionBtnSolidText}>Share</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: paper },
  scrollContent: { paddingHorizontal: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: paper, alignItems: "center", justifyContent: "center", shadowColor: ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2, borderWidth: 1, borderColor: "#f1f5f9" },
  headerLogo: { fontFamily: "Oswald_700Bold", fontSize: 20, color: ink, letterSpacing: 2 },
  heroSection: { marginBottom: 32 },
  kicker: { fontFamily: "RobotoMono_500Medium", fontSize: 12, color: "#8db000", letterSpacing: 1.5, marginBottom: 8 },
  title: { fontFamily: "Oswald_700Bold", fontSize: 40, color: ink, textTransform: "uppercase", letterSpacing: 0.5, lineHeight: 48, marginBottom: 12 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 16, color: muted, lineHeight: 24, paddingRight: 20 },
  playerCard: { width: "100%", aspectRatio: 4 / 5, borderRadius: 24, overflow: "hidden", marginBottom: 24, backgroundColor: surface },
  playerTopRow: { position: "absolute", top: 20, left: 20, right: 20, flexDirection: "row", justifyContent: "space-between" },
  badgePill: { backgroundColor: "rgba(255,255,255,0.9)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100 },
  badgeText: { fontFamily: "RobotoMono_500Medium", fontSize: 11, color: ink, letterSpacing: 1 },
  playButtonContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  playButtonOuter: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(199,223,0,0.3)", alignItems: "center", justifyContent: "center" },
  playButtonInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: accent, alignItems: "center", justifyContent: "center", shadowColor: accent, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8 },
  playerBottomRow: { position: "absolute", bottom: 20, left: 20, right: 20 },
  videoTitle: { fontFamily: "Oswald_700Bold", fontSize: 28, color: ink, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
  videoSubtitle: { fontFamily: "Inter_500Medium", fontSize: 12, color: muted },
  section: { marginBottom: 32 },
  sectionHeader: { fontFamily: "RobotoMono_500Medium", fontSize: 12, color: muted, letterSpacing: 2, marginBottom: 16 },
  timelineContainer: { gap: 12 },
  timelineItem: { flexDirection: "row", alignItems: "center", backgroundColor: surface, padding: 16, borderRadius: 16 },
  timeText: { fontFamily: "RobotoMono_500Medium", fontSize: 13, color: "#8db000", width: 44 },
  timelineIcon: { marginHorizontal: 12 },
  timelineDesc: { fontFamily: "Inter_500Medium", fontSize: 14, color: ink, flex: 1 },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: surface, padding: 20, borderRadius: 20 },
  statValue: { fontFamily: "Oswald_700Bold", fontSize: 24, color: ink, marginBottom: 4 },
  statLabel: { fontFamily: "RobotoMono_500Medium", fontSize: 10, color: muted, letterSpacing: 1 },
  actionButtonsRow: { flexDirection: "row", gap: 12 },
  actionBtnOutline: { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: paper, paddingVertical: 16, borderRadius: 20, borderWidth: 1, borderColor: "#e2e8f0" },
  actionBtnOutlineText: { fontFamily: "Inter_500Medium", fontSize: 13, color: ink, marginTop: 8 },
  actionBtnSolid: { flex: 1, flexDirection: "column", alignItems: "center", justifyContent: "center", backgroundColor: accent, paddingVertical: 16, borderRadius: 20, shadowColor: accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 4 },
  actionBtnSolidText: { fontFamily: "Inter_500Medium", fontSize: 13, color: ink, marginTop: 8 },
  actionBtnIcon: { opacity: 0.8 },
});
