/**
 * Utility functions for time manipulation.
 */

/**
 * Format a Date object to "HH:MM" 24-hour string.
 * @param date - Date to format
 */
export function formatTime(date: Date): string {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

/**
 * Parse a "HH:MM" string into { hours, minutes }.
 * @param timeStr - Time string in "HH:MM" format
 */
export function parseTime(timeStr: string): { hours: number; minutes: number } {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return { hours, minutes };
}

/**
 * Convert a "HH:MM" string to a 12-hour display format with AM/PM.
 * @param timeStr - Time string in "HH:MM" format
 */
export function to12Hour(timeStr: string): string {
    const { hours, minutes } = parseTime(timeStr);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours % 12 === 0 ? 12 : hours % 12;
    return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Given a "HH:MM" alarm time, compute a Date object for the next
 * occurrence of that time (today if still in the future, else tomorrow).
 * @param timeStr - Time string in "HH:MM" format
 */
export function getNextAlarmDate(timeStr: string): Date {
    const { hours, minutes } = parseTime(timeStr);
    const now = new Date();
    const alarmDate = new Date();
    alarmDate.setHours(hours, minutes, 0, 0);

    // If the alarm time has already passed today, schedule for tomorrow
    if (alarmDate <= now) {
        alarmDate.setDate(alarmDate.getDate() + 1);
    }

    return alarmDate;
}

/**
 * Generate a unique ID for an alarm.
 */
export function generateAlarmId(): string {
    return `alarm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
