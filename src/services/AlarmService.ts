/**
 * AlarmService – manages alarm persistence and scheduling via
 * Expo Notifications + AsyncStorage.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Alarm, AlarmList } from '../types';
import { ALARMS_STORAGE_KEY } from '../utils/constants';
import { getNextAlarmDate, generateAlarmId } from '../utils/timeUtils';

/** Configure how notifications behave when the app is in the foreground */
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

/**
 * Request notification permissions from the OS.
 * Returns true if granted.
 */
export async function requestNotificationPermissions(): Promise<boolean> {
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;

    if (existing !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }

    if (finalStatus !== 'granted') {
        console.warn('[AlarmService] Notification permission denied');
        return false;
    }

    // Android requires a notification channel
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('alarm', {
            name: 'Alarm',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
            sound: 'default',
        });
    }

    return true;
}

/**
 * Load all alarms from AsyncStorage.
 */
export async function loadAlarms(): Promise<AlarmList> {
    try {
        const json = await AsyncStorage.getItem(ALARMS_STORAGE_KEY);
        return json ? (JSON.parse(json) as AlarmList) : [];
    } catch (error) {
        console.error('[AlarmService] Failed to load alarms:', error);
        return [];
    }
}

/**
 * Save the full alarm list to AsyncStorage.
 */
export async function saveAlarms(alarms: AlarmList): Promise<void> {
    try {
        await AsyncStorage.setItem(ALARMS_STORAGE_KEY, JSON.stringify(alarms));
    } catch (error) {
        console.error('[AlarmService] Failed to save alarms:', error);
    }
}

/**
 * Schedule a local notification for the given alarm.
 * Returns the notification identifier.
 */
export async function scheduleAlarmNotification(alarm: Alarm): Promise<string | undefined> {
    try {
        const trigger = getNextAlarmDate(alarm.time);

        const notificationId = await Notifications.scheduleNotificationAsync({
            content: {
                title: '⏰ Alarm Ringing!',
                body: alarm.label || 'Show your bedroom to dismiss',
                data: { alarmId: alarm.id },
                sound: 'default',
                priority: Notifications.AndroidNotificationPriority.MAX,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: trigger,
            },
        });

        console.log(
            `[AlarmService] Scheduled alarm "${alarm.label}" at ${alarm.time} → notification: ${notificationId}`
        );
        return notificationId;
    } catch (error) {
        console.error('[AlarmService] Failed to schedule notification:', error);
        return undefined;
    }
}

/**
 * Cancel a previously scheduled notification.
 */
export async function cancelAlarmNotification(notificationId: string): Promise<void> {
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
        console.error('[AlarmService] Failed to cancel notification:', error);
    }
}

/**
 * Create a new alarm, persist it, and schedule its notification.
 */
export async function createAlarm(time: string, label: string): Promise<Alarm> {
    const alarm: Alarm = {
        id: generateAlarmId(),
        time,
        label,
        enabled: true,
    };

    const alarms = await loadAlarms();

    // Schedule notification and store its ID
    const notificationId = await scheduleAlarmNotification(alarm);
    alarm.notificationId = notificationId;

    alarms.push(alarm);
    await saveAlarms(alarms);
    return alarm;
}

/**
 * Toggle an alarm on/off, scheduling or cancelling its notification.
 */
export async function toggleAlarm(alarmId: string): Promise<AlarmList> {
    const alarms = await loadAlarms();
    const updated = await Promise.all(
        alarms.map(async (alarm) => {
            if (alarm.id !== alarmId) return alarm;

            const newEnabled = !alarm.enabled;

            if (newEnabled) {
                // Re-schedule
                const notificationId = await scheduleAlarmNotification({ ...alarm, enabled: true });
                return { ...alarm, enabled: true, notificationId };
            } else {
                // Cancel
                if (alarm.notificationId) {
                    await cancelAlarmNotification(alarm.notificationId);
                }
                return { ...alarm, enabled: false, notificationId: undefined };
            }
        })
    );

    await saveAlarms(updated);
    return updated;
}

/**
 * Delete an alarm and cancel its notification.
 */
export async function deleteAlarm(alarmId: string): Promise<AlarmList> {
    const alarms = await loadAlarms();
    const alarm = alarms.find((a) => a.id === alarmId);

    if (alarm?.notificationId) {
        await cancelAlarmNotification(alarm.notificationId);
    }

    const updated = alarms.filter((a) => a.id !== alarmId);
    await saveAlarms(updated);
    return updated;
}
