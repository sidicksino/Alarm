/**
 * HomeScreen – Displays all saved alarms with enable/disable toggles
 * and a FAB to create a new alarm.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import * as Notifications from 'expo-notifications';
import { LinearGradient } from 'expo-linear-gradient';

import {
  deleteAlarm,
  loadAlarms,
  requestNotificationPermissions,
  toggleAlarm,
} from '../services/AlarmService';
import { Alarm, AlarmList } from '../types';
import { to12Hour } from '../utils/timeUtils';
import { HomeScreenNavigationProp } from '../navigation/AppNavigator';

export default function HomeScreen() {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [alarms, setAlarms] = useState<AlarmList>([]);
  const fabScale = useRef(new Animated.Value(1)).current;

  // Load alarms whenever the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadAlarms().then(setAlarms);
    }, [])
  );

  // Request notification permissions on mount
  useEffect(() => {
    requestNotificationPermissions();
  }, []);

  // Listen for notification taps to navigate to AlarmRinging
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const alarmId = response.notification.request.content.data?.alarmId as
          | string
          | undefined;
        navigation.navigate('AlarmRinging', { alarmId });
      }
    );
    return () => subscription.remove();
  }, [navigation]);

  // Also open AlarmRinging when a notification is received while app is foreground
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        const alarmId = notification.request.content.data?.alarmId as
          | string
          | undefined;
        navigation.navigate('AlarmRinging', { alarmId });
      }
    );
    return () => subscription.remove();
  }, [navigation]);

  const handleToggle = async (alarmId: string) => {
    const updated = await toggleAlarm(alarmId);
    setAlarms(updated);
  };

  const handleDelete = (alarm: Alarm) => {
    Alert.alert('Delete Alarm', `Delete alarm at ${to12Hour(alarm.time)}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const updated = await deleteAlarm(alarm.id);
          setAlarms(updated);
        },
      },
    ]);
  };

  const animateFab = () => {
    Animated.sequence([
      Animated.timing(fabScale, { toValue: 0.88, duration: 80, useNativeDriver: true }),
      Animated.timing(fabScale, { toValue: 1, duration: 80, useNativeDriver: true }),
    ]).start();
    navigation.navigate('CreateAlarm');
  };

  const renderAlarm = ({ item }: { item: Alarm }) => (
    <AlarmCard
      alarm={item}
      onToggle={() => handleToggle(item.id)}
      onDelete={() => handleDelete(item)}
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#05050A" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bedroom Alarm</Text>
        <Text style={styles.headerSubtitle}>AI-Powered Wake-Up</Text>
      </View>

      {/* Alarm list */}
      {alarms.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🧬</Text>
          <Text style={styles.emptyTitle}>System Sleep</Text>
          <Text style={styles.emptySubtitle}>
            Initialize your first AI wake-up sequence
          </Text>
        </View>
      ) : (
        <FlatList
          data={alarms}
          keyExtractor={(item) => item.id}
          renderItem={renderAlarm}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Action Button */}
      <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabScale }] }]}>
        <TouchableOpacity style={styles.fabWrapper} onPress={animateFab} activeOpacity={0.85}>
          <LinearGradient
            colors={['#00D2FF', '#3A7BD5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fab}
          >
            <Text style={styles.fabIcon}>+</Text>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* AlarmCard sub-component                                              */
/* ------------------------------------------------------------------ */

interface AlarmCardProps {
  alarm: Alarm;
  onToggle: () => void;
  onDelete: () => void;
}

function AlarmCard({ alarm, onToggle, onDelete }: AlarmCardProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () =>
    Animated.timing(scale, { toValue: 0.97, duration: 80, useNativeDriver: true }).start();
  const handlePressOut = () =>
    Animated.timing(scale, { toValue: 1, duration: 80, useNativeDriver: true }).start();

  return (
    <Animated.View style={[styles.cardWrapper, { transform: [{ scale }] }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={onDelete}
        style={styles.cardTouchable}
      >
        <LinearGradient
          colors={alarm.enabled ? ['#1A1A2E', '#111122'] : ['#14141E', '#0D0D16']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, !alarm.enabled && styles.cardDisabled, alarm.enabled && styles.cardActive]}
        >
          <View style={styles.cardLeft}>
            <Text style={[styles.cardTime, !alarm.enabled && styles.cardTimeDisabled]}>
              {to12Hour(alarm.time)}
            </Text>
            <Text style={styles.cardLabel}>{alarm.label || 'Alarm'}</Text>
            {alarm.enabled && (
              <View style={styles.activeIndicator}>
                <View style={styles.activeIndicatorDot} />
                <Text style={styles.activeIndicatorText}>Active</Text>
              </View>
            )}
          </View>

        {/* Toggle switch */}
        <TouchableOpacity onPress={onToggle} style={styles.toggleContainer}>
          <View style={[styles.toggle, alarm.enabled && styles.toggleOn]}>
            <View style={[styles.toggleThumb, alarm.enabled && styles.toggleThumbOn]} />
          </View>
        </TouchableOpacity>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                               */
/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05050A', // Deeper tech black
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 28,
    paddingBottom: 24,
    backgroundColor: '#05050A',
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#00D2FF', // Tech cyan
    marginTop: 6,
    letterSpacing: 2,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
    opacity: 0.8,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#7C7C9A',
    textAlign: 'center',
    lineHeight: 22,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 40,
    right: 28,
  },
  fabWrapper: {
    shadowColor: '#00D2FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  fab: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabIcon: {
    fontSize: 36,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 40,
  },
  // Alarm Card
  cardWrapper: {
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 8,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#2A2A45',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
  },
  cardActive: {
    borderColor: '#3A7BD5', // Subtle neon border when active
  },
  cardDisabled: {
    opacity: 0.6,
  },
  cardTouchable: {
    width: '100%',
  },
  cardLeft: {
    flex: 1,
  },
  cardTime: {
    fontSize: 42,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.5,
  },
  cardTimeDisabled: {
    color: '#5C5C7A',
  },
  cardLabel: {
    fontSize: 15,
    color: '#7C7C9A',
    fontWeight: '500',
    marginTop: 4,
    letterSpacing: 0.3,
  },
  activeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  activeIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00D2FF',
    marginRight: 8,
    shadowColor: '#00D2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  activeIndicatorText: {
    fontSize: 12,
    color: '#00D2FF',
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  // Toggle switch
  toggleContainer: {
    padding: 6,
  },
  toggle: {
    width: 54,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1C1C2D',
    padding: 3,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2A2A45',
  },
  toggleOn: {
    backgroundColor: '#0A2540', // Deep tech blue
    borderColor: '#00D2FF',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#5C5C7A',
    alignSelf: 'flex-start',
  },
  toggleThumbOn: {
    backgroundColor: '#00D2FF',
    alignSelf: 'flex-end',
    shadowColor: '#00D2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
});
