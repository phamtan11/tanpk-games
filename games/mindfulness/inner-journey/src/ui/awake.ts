/**
 * Keeps the screen on while someone sits and nobody touches anything: a phone would go dark within
 * a minute, and the game would pause. Asking may be refused, for example to save the battery.
 * Then the screen does what it always does. Returns what to call when it may sleep again.
 */
export function keepAwake(wakeLock: WakeLock | undefined = navigator.wakeLock): () => void {
  let done = false;
  let lock: WakeLockSentinel | undefined;
  const letGo = () => void lock?.release().catch(() => undefined);
  void wakeLock
    ?.request('screen')
    .then((got) => {
      lock = got;
      // It took so long that nobody sits there any more.
      if (done) letGo();
    })
    .catch(() => undefined);
  return () => {
    done = true;
    letGo();
  };
}
