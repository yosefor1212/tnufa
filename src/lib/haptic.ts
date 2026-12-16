/** 17ו: a short vibration when a task is done (Android; iPhone browsers ignore it). */
export function haptic(ms = 15) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(ms);
  } catch {
    // not allowed (e.g. no user gesture): nothing to do
  }
}
