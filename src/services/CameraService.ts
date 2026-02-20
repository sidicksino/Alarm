/**
 * CameraService – helper for requesting and checking camera permissions.
 */

import { Camera } from 'expo-camera';

/**
 * Request camera permissions from the OS.
 * Returns true if the user granted access.
 */
export async function requestCameraPermissions(): Promise<boolean> {
    const { status } = await Camera.requestCameraPermissionsAsync();
    const granted = status === 'granted';

    if (!granted) {
        console.warn('[CameraService] Camera permission denied');
    }

    return granted;
}

/**
 * Check whether camera permission was previously granted.
 */
export async function checkCameraPermissions(): Promise<boolean> {
    const { status } = await Camera.getCameraPermissionsAsync();
    return status === 'granted';
}
