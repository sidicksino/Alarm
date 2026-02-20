/**
 * App-wide constants for the AI Bedroom Alarm App.
 */

/**
 * Minimum confidence (0–1) for a SINGLE bedroom object to trigger detection.
 * Lower = easier to detect. 0.30 means "I'm 30% sure this is a bedroom object".
 */
export const BEDROOM_CONFIDENCE_THRESHOLD = 0.30;

/**
 * Cumulative bedroom score across top-5 predictions needed to win via voting.
 * e.g. "lampshade" 20% + "pillow" 18% = 38% → detected
 */
export const BEDROOM_VOTE_THRESHOLD = 0.35;

/** How often (ms) to run AI inference on camera frames */
export const DETECTION_INTERVAL_MS = 500;

/** AsyncStorage key for storing the alarm list */
export const ALARMS_STORAGE_KEY = '@bedroom_alarm_list';

/**
 * EXACT MobileNet/ImageNet class name SUBSTRINGS for bedroom detection.
 * Verified from @tensorflow-models/mobilenet imagenet_classes.js.
 * Match is case-insensitive .includes() — so "pillow" matches "pillow".
 *
 * ⚠️  Do NOT add generic words like "curtain" that also match bathroom items
 *     (e.g. "shower curtain"). Use specific names only.
 */
export const BEDROOM_CLASSES: string[] = [
    // Bedding / sleeping items
    'pillow',           // 740  – "pillow"
    'quilt',            // 750  – "quilt, comforter, comfort, puff"
    'studio couch',     // 831  – "studio couch, day bed"
    'four-poster',      // 585  – "four-poster" (classic bed frame)
    'bunk',             // 107  – "bunk, bunk bed"
    'crib',             // 471  – "crib, cot"
    'cradle',           // 765  – "cradle"
    'sleeping bag',     // 797  – "sleeping bag"

    // Bedroom furniture
    'wardrobe',         // 993  – "wardrobe, closet, press"
    'chest',            // 471  – "chest" (of drawers) — NOTE: not "medicine chest" (excluded below)
    'chiffonier',       //       – "chiffonier, commode"
    'rocking chair',    //       – "rocking chair, rocker"

    // Bedroom lighting
    'table lamp',       // 846  – "table lamp"
    'lampshade',        // 707  – "lampshade, lamp shade"
    'lamp shade',       //       – alternate label format
    'candle',           //       – "candle, taper, wax light"

    // Other bedroom-specific items
    'teddy',            // 850  – "teddy, teddy bear"
    'window shade',     // 905  – "window shade"
    'mosquito net',     // 713  – "mosquito net"
    'cushion',          // 520  – "cushion"
];

/**
 * Substrings that explicitly EXCLUDE a prediction from bedroom scoring,
 * even if it also matches a BEDROOM_CLASSES keyword.
 * (e.g. "medicine chest" matches "chest" but IS NOT a bedroom indicator)
 */
export const BEDROOM_EXCLUSIONS: string[] = [
    // Bathroom objects (must never trigger bedroom detection)
    'toilet',
    'bathtub',
    'bathing tub',
    'washbasin',
    'handbasin',
    'wash-hand basin',
    'lavabo',
    'washbowl',
    'shower curtain',   // NOT a bedroom curtain
    'soap',
    'plunger',
    'towel rack',
    'paper towel',

    // Ambiguous objects that should be excluded
    'medicine chest',    // "medicine chest, medicine cabinet" — not bedroom chest-of-drawers
];

/**
 * Alarm sound file located in assets/sounds/
 */
export const ALARM_SOUND_FILE = require('../../assets/sounds/alarm.mp3');
