export function createSound(enabled = false) {
  let audioContext = null;
  let on = enabled;

  function getContext() {
    if (audioContext) return audioContext;

    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;

    audioContext = new AudioCtor();
    return audioContext;
  }

  function playTone(context, { frequency, duration, volume, delay = 0 }) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  function play(notes) {
    if (!on) return;

    try {
      const context = getContext();
      if (!context) return;
      if (context.state === "suspended") context.resume();
      notes.forEach((note) => playTone(context, note));
    } catch {
      // Sound is an enhancement; never break the game.
    }
  }

  return {
    click() {
      play([{ frequency: 660, duration: 0.07, volume: 0.035 }]);
    },
    bell() {
      play([
        { frequency: 880, duration: 0.3, volume: 0.05 },
        { frequency: 1320, duration: 0.34, volume: 0.03, delay: 0.04 }
      ]);
    },
    finale() {
      play([
        { frequency: 523.25, duration: 0.5, volume: 0.05 },
        { frequency: 659.25, duration: 0.5, volume: 0.05, delay: 0.18 },
        { frequency: 783.99, duration: 0.6, volume: 0.05, delay: 0.36 },
        { frequency: 1046.5, duration: 0.9, volume: 0.06, delay: 0.54 }
      ]);
    },
    setEnabled(value) {
      on = value;
      if (on) {
        const context = getContext();
        context?.resume?.();
      }
    },
    isEnabled() {
      return on;
    }
  };
}
