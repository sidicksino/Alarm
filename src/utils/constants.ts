/**
 * App-wide constants for the AI Bathroom Alarm App.
 * The alarm stops when the phone camera detects a BATHROOM environment.
 */

/**
 * Minimum confidence (0–1) for a SINGLE bathroom object to trigger detection.
 */
export const BEDROOM_CONFIDENCE_THRESHOLD = 0.25;

/**
 * Cumulative bathroom score across top-5 predictions needed to win via voting.
 * e.g. "toilet seat" 20% + "washbasin" 18% = 38% → detected
 */
export const BEDROOM_VOTE_THRESHOLD = 0.30;

/** How often (ms) to run AI inference on camera frames */
export const DETECTION_INTERVAL_MS = 500;

/** AsyncStorage key for storing the alarm list */
export const ALARMS_STORAGE_KEY = '@bedroom_alarm_list';

/**
 * BATHROOM class substrings — verified from MobileNet/ImageNet imagenet_classes.js.
 * These are the objects that will trigger alarm dismissal.
 * From live logs: toilet tissue scored 40-56%, toilet seat 13-35%, washbasin 14-20%!
 */
export const BEDROOM_CLASSES: string[] = [
    // Core bathroom fixtures
    'toilet',           // "toilet seat", "toilet tissue, toilet paper, bathroom tissue"
    'washbasin',        // "washbasin, handbasin, washbowl, lavabo, wash-hand basin"
    'handbasin',
    'washbowl',
    'lavabo',
    'bathtub',          // "bathtub, bathing tub, bath, tub"
    'bathing tub',
    'shower curtain',   // "shower curtain"
    'soap dispenser',   // "soap dispenser"
    'plunger',          // "plunger, plumber's helper"
    'medicine chest',   // "medicine chest, medicine cabinet"
    'toothbrush',       // "toothbrush" — common bathroom object
    'tub, vat',         // "tub, vat"
    'paper towel',      // "paper towel"
    'swab',             // "swab, swob, mop"
];

/**
 * Objects that must NEVER trigger the bathroom detection
 * (bedroom items, kitchen items, etc.)
 */
export const BEDROOM_EXCLUSIONS: string[] = [
    // Nothing should be excluded for bathroom detection by default
    // Add items here if false positives appear
];

/**
 * Alarm sound file located in assets/sounds/
 */
export const ALARM_SOUND_FILE = require('../../assets/sounds/alarm.mp3');
