export type SoundEffect = 'play' | 'draw' | 'penalty' | 'tres' | 'win' | 'lose'

interface Tone {
  frequency: number
  /** Seconds. */
  duration: number
  /** Seconds after the effect starts. */
  delay: number
  wave: OscillatorType
}

const tone = (
  frequency: number,
  duration: number,
  delay = 0,
  wave: OscillatorType = 'sine',
): Tone => ({
  frequency,
  duration,
  delay,
  wave,
})

/** Short synthesized sounds: no audio files, no licensing questions. */
const EFFECTS: Record<SoundEffect, Tone[]> = {
  play: [tone(520, 0.08, 0, 'triangle')],
  draw: [tone(330, 0.09, 0, 'triangle')],
  penalty: [tone(220, 0.12, 0, 'sawtooth'), tone(165, 0.18, 0.12, 'sawtooth')],
  tres: [tone(660, 0.1), tone(880, 0.1, 0.1), tone(1100, 0.16, 0.2)],
  win: [tone(523, 0.14), tone(659, 0.14, 0.14), tone(784, 0.14, 0.28), tone(1047, 0.3, 0.42)],
  lose: [
    tone(392, 0.18, 0, 'triangle'),
    tone(330, 0.18, 0.18, 'triangle'),
    tone(262, 0.32, 0.36, 'triangle'),
  ],
}

const PEAK_GAIN = 0.15
const ATTACK_SECONDS = 0.01

let audioContext: AudioContext | null = null

/** Lazily created on first use (after a user gesture); null where Web Audio is unavailable. */
function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext === 'undefined') return null
  audioContext ??= new window.AudioContext()
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

function scheduleTone(context: AudioContext, { frequency, duration, delay, wave }: Tone): void {
  const start = context.currentTime + delay
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(PEAK_GAIN, start + ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

export function playSoundEffect(effect: SoundEffect): void {
  const context = getAudioContext()
  if (!context) return
  EFFECTS[effect].forEach((entry) => scheduleTone(context, entry))
}
