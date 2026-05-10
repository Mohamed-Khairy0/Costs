type FeedbackKind = "tap" | "success" | "warning" | "notify";

let audioContext: AudioContext | null = null;
let initialized = false;
let lastPlayedAt = 0;

const patterns: Record<FeedbackKind, { frequency: number; duration: number; volume: number; vibrate: number[] }> = {
  tap: { frequency: 520, duration: 0.035, volume: 0.018, vibrate: [10] },
  success: { frequency: 660, duration: 0.08, volume: 0.026, vibrate: [16, 22, 18] },
  warning: { frequency: 260, duration: 0.12, volume: 0.024, vibrate: [28] },
  notify: { frequency: 740, duration: 0.07, volume: 0.022, vibrate: [14, 18, 14] },
};

export function initializeInteractionFeedback() {
  if (initialized || typeof document === "undefined") return;
  initialized = true;

  document.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest("button, a[href], input[type='checkbox'], input[type='radio'], select");
      if (!interactive) return;
      playAppFeedback("tap");
    },
    { capture: true, passive: true },
  );
}

export function playAppFeedback(kind: FeedbackKind) {
  const now = Date.now();
  if (kind === "tap" && now - lastPlayedAt < 90) return;
  lastPlayedAt = now;

  const pattern = patterns[kind];
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(pattern.vibrate);
  }

  if (typeof window === "undefined") return;
  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextCtor) return;

  try {
    audioContext ??= new AudioContextCtor();
    if (audioContext.state === "suspended") {
      void audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const start = audioContext.currentTime;
    const end = start + pattern.duration;

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(pattern.frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(pattern.volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.01);
  } catch {
    // Feedback is optional; never block the app if audio is unavailable.
  }
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}
