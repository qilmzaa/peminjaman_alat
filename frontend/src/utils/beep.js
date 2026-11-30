let audioContext = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  if (!audioContext) audioContext = new AudioContext();
  return audioContext;
}

// Dipanggil dari interaksi pengguna (membuka scanner) agar browser mengizinkan audio.
export function primeBeep() {
  try {
    const context = getAudioContext();
    if (context && context.state === 'suspended') context.resume().catch(() => {});
  } catch {
    // Audio tidak tersedia; scan tetap berjalan tanpa bunyi.
  }
}

export function playBeep() {
  try {
    const context = getAudioContext();
    if (!context) return;
    if (context.state === 'suspended') context.resume().catch(() => {});

    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.13);
  } catch {
    // Abaikan kegagalan audio (mis. browser memblokir autoplay).
  }
}
