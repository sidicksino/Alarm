/**
 * SoundService – plays and stops the looping alarm sound using expo-audio.
 * (Migrated from deprecated expo-av in SDK 54)
 */

import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer } from 'expo-audio';
import { ALARM_SOUND_FILE } from '../utils/constants';

/** Singleton player instance */
let player: AudioPlayer | null = null;

/**
 * Start playing the alarm sound on loop at maximum volume.
 * Safe to call multiple times – duplicate calls are ignored.
 */
export async function playAlarmSound(): Promise<void> {
    if (player) {
        console.log('[SoundService] Sound already playing, skipping.');
        return;
    }

    try {
        // Allow audio to play even when the device is in silent mode
        await setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
            interruptionMode: 'doNotMix',
            interruptionModeAndroid: 'doNotMix',
        });

        player = createAudioPlayer(ALARM_SOUND_FILE);
        player.loop = true;
        player.volume = 1.0;
        player.play();

        console.log('[SoundService] Alarm sound started.');
    } catch (error) {
        console.error('[SoundService] Failed to play alarm sound:', error);
    }
}

/**
 * Stop and release the currently playing alarm sound.
 * Safe to call even if no sound is playing.
 */
export async function stopAlarmSound(): Promise<void> {
    if (!player) return;

    try {
        player.pause();
        player.remove();
        player = null;
        console.log('[SoundService] Alarm sound stopped.');
    } catch (error) {
        console.error('[SoundService] Failed to stop alarm sound:', error);
        player = null;
    }
}

/**
 * Check whether the alarm sound is currently playing.
 */
export function isAlarmSoundPlaying(): boolean {
    return player !== null;
}
