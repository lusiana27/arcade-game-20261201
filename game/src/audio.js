// HIVEHOLD audio: every sound is synthesized with WebAudio oscillators.
// No audio files, no network: the first user gesture unlocks the context.
export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqStart, freqEnd, duration, type, volume) {
    if (!context || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(880, 320, 0.09, 'square', 0.25); },
    stingHit() { tone(220, 90, 0.12, 'sawtooth', 0.35); },
    pollen() { tone(660, 990, 0.1, 'sine', 0.3); },
    graze() { tone(1200, 1600, 0.06, 'sine', 0.18); },
    dash() { tone(300, 900, 0.14, 'triangle', 0.3); },
    hurt() { tone(160, 50, 0.35, 'sawtooth', 0.5); },
    waveStart() { tone(440, 660, 0.18, 'triangle', 0.3); tone(660, 880, 0.18, 'triangle', 0.25); },
    bossRoar() { tone(90, 45, 0.7, 'sawtooth', 0.5); },
    gameOver() { tone(392, 392, 0.25, 'triangle', 0.35); tone(311, 311, 0.25, 'triangle', 0.35); tone(233, 180, 0.5, 'triangle', 0.4); },
  };
}
