/**
 * Core TypeScript types for the AI Bedroom Alarm app.
 */

/** Represents a single alarm entry stored in AsyncStorage. */
export interface Alarm {
    id: string;
    /** Time string in "HH:MM" 24-hour format */
    time: string;
    /** Human-readable label, e.g. "Morning Wake-up" */
    label: string;
    /** Whether this alarm is active and will fire */
    enabled: boolean;
    /** Expo notification identifier (set after scheduling) */
    notificationId?: string;
}

/** Shape of the alarm list state */
export type AlarmList = Alarm[];

/** AI detection result from TensorFlow inference */
export interface DetectionResult {
    /** Whether a bedroom was detected above the confidence threshold */
    isBedroomDetected: boolean;
    /** Best matching class name from MobileNet */
    topClass: string;
    /** Confidence score 0–1 */
    confidence: number;
}
