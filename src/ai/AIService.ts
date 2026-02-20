/**
 * AIService – loads MobileNet and performs bedroom scene classification.
 *
 * Detection strategy (two-pass):
 *   1. SINGLE WIN: any top-5 prediction is a bedroom object with confidence ≥ BEDROOM_CONFIDENCE_THRESHOLD
 *   2. VOTE WIN: cumulative bedroom-class scores across all top-5 predictions ≥ BEDROOM_VOTE_THRESHOLD
 *
 * This handles the fact that MobileNet classifies individual ImageNet objects,
 * not full scenes — so in a bedroom, multiple objects at moderate confidence
 * still correctly identify the room.
 *
 * Pure-JS implementation — no @tensorflow/tfjs-react-native needed (Expo Go compatible).
 */

import * as tf from '@tensorflow/tfjs';
// This import sets up TF.js's React Native HTTP handler (needed for mobilenet.load())
// The react-native-fs dependency is shimmed in metro.config.js so it works in Expo Go
import '@tensorflow/tfjs-react-native';
import * as mobilenet from '@tensorflow-models/mobilenet';
import { DetectionResult } from '../types';
import {
    BEDROOM_CLASSES,
    BEDROOM_EXCLUSIONS,
    BEDROOM_CONFIDENCE_THRESHOLD,
    BEDROOM_VOTE_THRESHOLD,
} from '../utils/constants';

// jpeg-js: pure-JS JPEG decoder, no native dependencies
// eslint-disable-next-line @typescript-eslint/no-var-requires
const jpeg = require('jpeg-js') as {
    decode: (buffer: Uint8Array, opts?: { useTArray: boolean }) => {
        width: number;
        height: number;
        data: Uint8Array;
    };
};

let model: mobilenet.MobileNet | null = null;
let isInitialized = false;

/**
 * Returns true if the class name is a bedroom object.
 * Exclusions (bathroom items etc.) take priority and always return false.
 * Then checks against BEDROOM_CLASSES using case-insensitive substring match.
 */
function isBedroomClass(className: string): boolean {
    const lower = className.toLowerCase();

    // Step 1: reject known non-bedroom items (bathroom, etc.) immediately
    const isExcluded = BEDROOM_EXCLUSIONS.some((ex) => lower.includes(ex.toLowerCase()));
    if (isExcluded) return false;

    // Step 2: check if it matches any bedroom keyword
    return BEDROOM_CLASSES.some((c) => lower.includes(c.toLowerCase()));
}

/**
 * Initialize TF.js CPU backend and load MobileNet v2 (alpha=0.5 for speed).
 * Call once when AlarmRingingScreen mounts.
 */
export async function initAI(): Promise<void> {
    if (isInitialized) return;

    try {
        await tf.ready();
        console.log('[AIService] TF.js ready — backend:', tf.getBackend());

        // alpha=0.5 is the smaller/faster MobileNet v2 variant
        console.log('[AIService] Loading MobileNet v2 (alpha=0.5)…');
        model = await mobilenet.load({ version: 2, alpha: 0.5 });
        isInitialized = true;
        console.log('[AIService] MobileNet v2 loaded ✅');
    } catch (error) {
        console.error('[AIService] Failed to initialize AI:', error);
        throw error;
    }
}

export function isModelReady(): boolean {
    return isInitialized && model !== null;
}

/**
 * Decode a base64 JPEG, run MobileNet inference,
 * and decide if the scene is a bedroom using single-win OR vote-win logic.
 *
 * @param base64Jpeg  - base64 string of a JPEG image (no data URI prefix)
 */
export async function classifyBase64Frame(base64Jpeg: string): Promise<DetectionResult> {
    if (!model) {
        return { isBedroomDetected: false, topClass: 'Model not loaded', confidence: 0 };
    }

    let imageTensor: tf.Tensor3D | null = null;
    try {
        // 1. base64 → Uint8Array
        const binaryStr = atob(base64Jpeg);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
        }

        // 2. Decode JPEG → raw RGBA pixels (pure JS)
        const { width, height, data: rgba } = jpeg.decode(bytes, { useTArray: true });

        // 3. RGBA → RGB tensor
        const numPixels = width * height;
        const rgb = new Uint8Array(numPixels * 3);
        for (let i = 0; i < numPixels; i++) {
            rgb[i * 3] = rgba[i * 4];
            rgb[i * 3 + 1] = rgba[i * 4 + 1];
            rgb[i * 3 + 2] = rgba[i * 4 + 2];
        }
        imageTensor = tf.tensor3d(rgb, [height, width, 3], 'int32') as tf.Tensor3D;

        // 4. Get top-5 predictions
        const predictions = await model.classify(imageTensor, 5);
        imageTensor.dispose();

        console.log(
            '[AIService] Top predictions:',
            predictions.map((p) => `"${p.className}" ${(p.probability * 100).toFixed(1)}%`).join(' | ')
        );

        // 5a. Single-win: one prediction alone exceeds the threshold
        for (const pred of predictions) {
            if (isBedroomClass(pred.className) && pred.probability >= BEDROOM_CONFIDENCE_THRESHOLD) {
                console.log(`[AIService] ✅ Single-win: "${pred.className}" at ${(pred.probability * 100).toFixed(1)}%`);
                return { isBedroomDetected: true, topClass: pred.className, confidence: pred.probability };
            }
        }

        // 5b. Vote-win: cumulative bedroom score across all top-5
        const bedroomScore = predictions.reduce((sum, pred) => {
            return isBedroomClass(pred.className) ? sum + pred.probability : sum;
        }, 0);

        if (bedroomScore >= BEDROOM_VOTE_THRESHOLD) {
            const bestBedroom = predictions.find((p) => isBedroomClass(p.className))!;
            console.log(`[AIService] ✅ Vote-win: cumulative score ${(bedroomScore * 100).toFixed(1)}%`);
            return { isBedroomDetected: true, topClass: bestBedroom.className, confidence: bedroomScore };
        }

        // Not a bedroom — return the top prediction for display
        const top = predictions[0] ?? { className: 'unknown', probability: 0 };
        return { isBedroomDetected: false, topClass: top.className, confidence: top.probability };

    } catch (error) {
        imageTensor?.dispose();
        console.error('[AIService] Inference error:', error);
        return { isBedroomDetected: false, topClass: 'Error', confidence: 0 };
    }
}

export function disposeModel(): void {
    if (model) {
        tf.disposeVariables();
        model = null;
        isInitialized = false;
        console.log('[AIService] Model disposed.');
    }
}
