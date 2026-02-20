/**
 * AlarmRingingScreen – Full-screen alarm modal that:
 *   1. Plays a looping alarm sound at max volume
 *   2. Shows live camera preview
 *   3. Runs MobileNet AI inference every 500ms
 *   4. Dismisses only when bathroom is detected with >25% confidence
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { CameraView, CameraType } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';

import { playAlarmSound, stopAlarmSound } from '../services/SoundService';
import { requestCameraPermissions } from '../services/CameraService';
import { initAI, isModelReady, classifyBase64Frame } from '../ai/AIService';
import { DETECTION_INTERVAL_MS } from '../utils/constants';
import { AlarmRingingNavigationProp } from '../navigation/AppNavigator';

type DetectionState = 'loading' | 'detecting' | 'detected' | 'error';

export default function AlarmRingingScreen() {
  const navigation = useNavigation<AlarmRingingNavigationProp>();
  const cameraRef = useRef<CameraView>(null);
  const detectionIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountTimeRef = useRef<number>(Date.now());
  // Guard: prevents detection from running after the alarm has been dismissed
  const isDetectingRef = useRef<boolean>(false);

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean>(false);
  const [detectionState, setDetectionState] = useState<DetectionState>('loading');
  const [detectionLabel, setDetectionLabel] = useState<string>('Initializing AI…');
  const [confidence, setConfidence] = useState<number>(0);
  const [showManualDismiss, setShowManualDismiss] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Animated values for pulse effect and success animation
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.5)).current;
  const ringOpacity = useRef(new Animated.Value(1)).current;

  /** Block Android hardware back button during alarm */
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => backHandler.remove();
  }, []);

  /** Start pulsing animation for the "detecting" state */
  const startPulseAnimation = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  /** Play success animation, stop alarm, then navigate home */
  const handleBedroomDetected = useCallback(async () => {
    // Flip guard FIRST — stops any concurrent runDetection calls immediately
    isDetectingRef.current = false;

    // Stop interval
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    setDetectionState('detected');

    // Success animation
    Animated.parallel([
      Animated.timing(successOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(successScale, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();

    await stopAlarmSound();

    // Navigate home after a short celebratory delay
    setTimeout(() => {
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }, 3000);
  }, [navigation, successOpacity, successScale, ringOpacity]);

  /** Run one inference cycle using a captured JPEG from the camera */
  const runDetection = useCallback(async () => {
    // Bail out if detection has been stopped (alarm dismissed or unmounting)
    if (!isDetectingRef.current || !cameraRef.current || !isModelReady()) return;

    try {
      // Capture a low-res frame from the camera (JPEG, 30% quality)
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.3,
        base64: true,
        skipProcessing: true,
        exif: false,
      });

      if (!photo?.base64) return;

      // Classify the base64 JPEG frame using pure-JS TF.js + jpeg-js
      const result = await classifyBase64Frame(photo.base64);

      setDetectionLabel(result.topClass);
      setConfidence(result.confidence);

      if (result.isBedroomDetected) {
        await handleBedroomDetected();
      }
    } catch (err) {
      // Silently ignore per-frame errors to keep the loop running
      console.warn('[AlarmRinging] Detection frame error:', err);
    }
  }, [handleBedroomDetected]);

  /** Initialize everything on mount */
  useEffect(() => {
    let isMounted = true;

    const initialize = async () => {
      try {
        // 1. Start alarm sound immediately
        await playAlarmSound();

        // 2. Request camera permissions
        const camGranted = await requestCameraPermissions();
        if (isMounted) setHasCameraPermission(camGranted);

        // 3. Load AI model
        await initAI();
        if (!isMounted) return;

        setDetectionState('detecting');
        setDetectionLabel('Detecting…');
        startPulseAnimation();

        // 4. Enable guard and start detection interval
        isDetectingRef.current = true;
        detectionIntervalRef.current = setInterval(runDetection, DETECTION_INTERVAL_MS);
      } catch (error) {
        console.error('[AlarmRinging] Initialization error:', error);
        if (isMounted) {
          setDetectionState('error');
          setDetectionLabel('AI error – point at bathroom');
        }
      }
    };

    initialize();

    // Show manual dismiss after 45 seconds as safety fallback
    const dismissTimer = setTimeout(() => setShowManualDismiss(true), 45000);

    // Elapsed timer for UI feedback
    const elapsedTimer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - mountTimeRef.current) / 1000));
    }, 1000);

    return () => {
      isMounted = false;
      isDetectingRef.current = false; // stop in-flight detection on unmount
      if (detectionIntervalRef.current) clearInterval(detectionIntervalRef.current);
      clearTimeout(dismissTimer);
      clearInterval(elapsedTimer);
      stopAlarmSound();
    };
  }, [runDetection, startPulseAnimation]);

  const statusColor =
    detectionState === 'detected'
      ? '#00E676'
      : detectionState === 'error'
      ? '#FF5252'
      : '#6C63FF';

  return (
    <View style={styles.container}>
      {/* Camera preview – takes up the full background */}
      {hasCameraPermission ? (
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={'back' as CameraType}
        />
      ) : (
        <View style={styles.cameraFallback}>
          <Text style={styles.cameraFallbackText}>📷</Text>
          <Text style={styles.cameraFallbackLabel}>Camera permission needed</Text>
        </View>
      )}

      {/* Dark overlay */}
      <View style={styles.overlay} />

      {/* Main content */}
      <View style={styles.content}>
        {/* Alarm icon pulse */}
        <Animated.View
          style={[
            styles.alarmIconContainer,
            { transform: [{ scale: pulseAnim }], opacity: ringOpacity },
          ]}
        >
          <Text style={styles.alarmIcon}>⏰</Text>
        </Animated.View>

        <Animated.Text style={[styles.titleText, { opacity: ringOpacity }]}>
          Wake Up!
        </Animated.Text>

        <Animated.Text style={[styles.instructionText, { opacity: ringOpacity }]}>
          Show your bathroom{'\n'}to stop the alarm
        </Animated.Text>

        {/* Detection status badge */}
        <Animated.View
          style={[
            styles.statusBadge,
            { borderColor: statusColor, opacity: ringOpacity },
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>
            {detectionState === 'loading'
              ? `Loading AI… (${elapsedSeconds}s)`
              : detectionState === 'error'
              ? 'AI Error — try manual dismiss'
              : detectionLabel
              ? `Seeing: ${detectionLabel} (${(confidence * 100).toFixed(0)}%)`
              : 'Detecting…'}
          </Text>
        </Animated.View>

        {/* Confidence bar */}
        {detectionState === 'detecting' && confidence > 0 && (
          <View style={styles.confidenceContainer}>
            <View style={styles.confidenceBar}>
              <Animated.View
                style={[
                  styles.confidenceFill,
                  {
                    width: `${Math.min(confidence * 100, 100)}%`,
                    backgroundColor: confidence >= 0.45 ? '#00E676' : '#6C63FF',
                  },
                ]}
              />
            </View>
            <Text style={styles.confidenceLabel}>
              {(confidence * 100).toFixed(1)}% bathroom score
            </Text>
          </View>
        )}

        {/* Manual dismiss — appears after 45 seconds */}
        {showManualDismiss && detectionState !== 'detected' && (
          <TouchableOpacity
            style={styles.manualDismissButton}
            onPress={async () => {
              await stopAlarmSound();
              navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
            }}
          >
            <Text style={styles.manualDismissText}>Dismiss Alarm</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Success overlay */}
      <Animated.View
        style={[
          styles.successOverlay,
          { opacity: successOpacity },
        ]}
        pointerEvents="none"
      >
        <Animated.View
          style={[
            styles.successContent,
            {
              transform: [{ scale: successScale }],
            },
          ]}
        >
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>Bathroom Detected!</Text>
          <Text style={styles.successSubtitle}>Good morning 🌅</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
  cameraFallback: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#0D0D1A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraFallbackText: {
    fontSize: 80,
    marginBottom: 12,
  },
  cameraFallbackLabel: {
    color: '#7C7C9A',
    fontSize: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
  },
  alarmIconContainer: {
    marginBottom: 20,
  },
  alarmIcon: {
    fontSize: 80,
  },
  titleText: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 20,
    color: '#B0B0CA',
    textAlign: 'center',
    lineHeight: 30,
    marginBottom: 36,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 50,
    borderWidth: 1.5,
    backgroundColor: 'rgba(0,0,0,0.45)',
    marginBottom: 20,
    maxWidth: '90%',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 10,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  confidenceContainer: {
    width: '100%',
    alignItems: 'center',
  },
  confidenceBar: {
    width: '85%',
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  confidenceFill: {
    height: '100%',
    borderRadius: 3,
  },
  confidenceLabel: {
    fontSize: 12,
    color: '#7C7C9A',
  },
  // Success overlay
  successOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 230, 118, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successContent: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#00E676',
  },
  successIcon: {
    fontSize: 72,
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#00E676',
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  // Manual dismiss button (appears after 45s)
  manualDismissButton: {
    marginTop: 24,
    borderWidth: 1.5,
    borderColor: '#FF5252',
    borderRadius: 50,
    paddingHorizontal: 28,
    paddingVertical: 12,
  },
  manualDismissText: {
    color: '#FF5252',
    fontSize: 15,
    fontWeight: '600',
  },
});
