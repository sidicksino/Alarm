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
      <StatusBar barStyle="light-content" backgroundColor="#0D0D1A" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bedroom Alarm</Text>
        <Text style={styles.headerSubtitle}>AI-Powered Wake-Up</Text>
      </View>

      {/* Alarm list */}
      {alarms.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🛏️</Text>
          <Text style={styles.emptyTitle}>No Alarms Set</Text>
          <Text style={styles.emptySubtitle}>
            Tap + to add your first bedroom alarm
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
        <TouchableOpacity style={styles.fab} onPress={animateFab} activeOpacity={0.85}>
          <Text style={styles.fabIcon}>+</Text>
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
    <Animated.View style={[styles.card, !alarm.enabled && styles.cardDisabled, { transform: [{ scale }] }]}>
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onLongPress={onDelete}
        style={styles.cardTouchable}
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
    backgroundColor: '#0D0D1A',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: '#0D0D1A',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7C7C9A',
    marginTop: 4,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  listContent: {
    paddingHorizontal: 16,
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
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#7C7C9A',
    textAlign: 'center',
    lineHeight: 22,
  },
  fabContainer: {
    position: 'absolute',
    bottom: 36,
    right: 24,
  },
  fab: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#6C63FF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10,
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFFFFF',
    fontWeight: '300',
    lineHeight: 36,
  },
  // Alarm Card
  card: {
    backgroundColor: '#1A1A2E',
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2A45',
    overflow: 'hidden',
  },
  cardDisabled: {
    opacity: 0.55,
  },
  cardTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  cardLeft: {
    flex: 1,
  },
  cardTime: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  cardTimeDisabled: {
    color: '#7C7C9A',
  },
  cardLabel: {
    fontSize: 14,
    color: '#7C7C9A',
    marginTop: 2,
  },
  activeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  activeIndicatorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00E676',
    marginRight: 6,
  },
  activeIndicatorText: {
    fontSize: 12,
    color: '#00E676',
    fontWeight: '600',
  },
  // Toggle switch
  toggleContainer: {
    padding: 4,
  },
  toggle: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2A2A45',
    padding: 3,
    justifyContent: 'center',
  },
  toggleOn: {
    backgroundColor: '#6C63FF',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
  },
  toggleThumbOn: {
    alignSelf: 'flex-end',
  },
});
