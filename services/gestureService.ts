
// Gesture Detection Service

export type GestureType = 'SHAKE_HARD' | 'SHAKE_MEDIUM' | 'TRIPLE_TAP';

interface GestureConfig {
  enabled: boolean;
  type: GestureType;
}

let lastX = 0, lastY = 0, lastZ = 0;
let lastUpdate = 0;
let tapCount = 0;
let tapTimer: any = null;

// Thresholds for Shake (m/s^2)
const THRESHOLD_HARD = 25;
const THRESHOLD_MEDIUM = 15;

export const requestMotionPermission = async (): Promise<boolean> => {
  // @ts-ignore - iOS specific property
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      // @ts-ignore
      const permissionState = await DeviceMotionEvent.requestPermission();
      return permissionState === 'granted';
    } catch (error) {
      console.error("Permission request failed", error);
      return false;
    }
  }
  return true; // Non-iOS devices usually don't need explicit permission prompt
};

export const startGestureListener = (
  config: GestureConfig, 
  onTrigger: () => void
): (() => void) => {
  
  // Clear any existing listeners
  stopGestureListener();

  if (!config.enabled) return () => {};

  const handleMotion = (event: DeviceMotionEvent) => {
    const current = event.accelerationIncludingGravity;
    if (!current) return;

    const curTime = Date.now();
    // Only check every 100ms to save battery and reduce noise
    if ((curTime - lastUpdate) > 100) {
      const diffTime = curTime - lastUpdate;
      lastUpdate = curTime;

      const x = current.x || 0;
      const y = current.y || 0;
      const z = current.z || 0;

      const speed = Math.abs(x + y + z - lastX - lastY - lastZ) / diffTime * 10000;

      const threshold = config.type === 'SHAKE_HARD' ? THRESHOLD_HARD : THRESHOLD_MEDIUM;
      // Normalizing speed check roughly
      const delta = Math.abs(x - lastX) + Math.abs(y - lastY) + Math.abs(z - lastZ);

      if (delta > threshold) {
        // Debounce trigger
        const now = Date.now();
        // @ts-ignore
        if (!window.lastTrigger || (now - window.lastTrigger > 3000)) {
             // @ts-ignore
             window.lastTrigger = now;
             console.log("GESTURE TRIGGERED: SHAKE");
             // Haptic feedback
             if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
             onTrigger();
        }
      }

      lastX = x;
      lastY = y;
      lastZ = z;
    }
  };

  const handleTap = () => {
    tapCount++;
    if (tapCount === 1) {
        tapTimer = setTimeout(() => {
            tapCount = 0;
        }, 500); // 500ms reset window
    } else if (tapCount === 3) {
        // Triple Tap Detected
        console.log("GESTURE TRIGGERED: TRIPLE TAP");
        if (navigator.vibrate) navigator.vibrate(200);
        onTrigger();
        tapCount = 0;
        clearTimeout(tapTimer);
    }
  };

  if (config.type.includes('SHAKE')) {
    window.addEventListener('devicemotion', handleMotion);
    return () => window.removeEventListener('devicemotion', handleMotion);
  } 
  
  if (config.type === 'TRIPLE_TAP') {
    // Add global click listener for triple tap
    window.addEventListener('click', handleTap);
    // Also listen to touchstart for faster mobile response
    window.addEventListener('touchstart', handleTap);
    
    return () => {
        window.removeEventListener('click', handleTap);
        window.removeEventListener('touchstart', handleTap);
    };
  }

  return () => {};
};

export const stopGestureListener = () => {
  // We can't easily remove specific anonymous functions unless stored, 
  // so we rely on React's cleanup in useEffect mostly.
  // But strictly for global cleanup:
  // Note: This is a simplified cleanup. Ideally pass the specific handler back.
};
