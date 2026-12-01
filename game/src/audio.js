// Synthesized sound, nothing but WebAudio: a rising pickup blip that climbs with the chain,
// a graze shimmer, a dash whoosh, a hit explosion and a wave fanfare. No audio files anywhere.
// The context is created on the first user gesture, so autoplay rules never block a sound.

/** Build the sound board; every method is safe to call before the first gesture. */
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.35;
    master.connect(context.destination);
    return true;
  }

  function tone(startFreq, endFreq, duration, type, volume, delay = 0) {
    if (!ensure()) return;
    const now = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function noise(duration, volume, lowFreq) {
    if (!ensure()) return;
    const now = context.currentTime;
    const length = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    /** Unlock the context from a user gesture (click or key press). */
    unlock() {
      ensure();
    },
    /** Pickup blip: the pitch climbs a semitone per chain link, so a chain sings upward. */
    pickup(chain) {
      const base = 520 * Math.pow(2, Math.min(chain - 1, 8) / 12);
      tone(base, base * 1.5, 0.14, 'sine', 0.5);
      tone(base * 2, base * 2.4, 0.1, 'triangle', 0.18);
    },
    /** Graze: a quick bright shimmer for threading the gap. */
    graze() {
      tone(1400, 2400, 0.12, 'sine', 0.28);
      tone(2100, 3200, 0.1, 'sine', 0.14, 0.03);
    },
    /** Dash: filtered noise sweeping down as the skiff bursts forward. */
    dash() {
      noise(0.22, 0.4, 2400);
      tone(300, 90, 0.18, 'sawtooth', 0.12);
    },
    /** Hit: a low thud of noise plus a falling tone. */
    hit() {
      noise(0.5, 0.7, 900);
      tone(220, 40, 0.45, 'sawtooth', 0.4);
    },
    /** New wave: a two-note fanfare. */
    wave() {
      tone(440, 440, 0.12, 'triangle', 0.3);
      tone(660, 660, 0.18, 'triangle', 0.3, 0.12);
    },
    /** Game over: three descending notes. */
    over() {
      tone(392, 392, 0.22, 'triangle', 0.35);
      tone(311, 311, 0.22, 'triangle', 0.35, 0.2);
      tone(233, 220, 0.4, 'triangle', 0.35, 0.4);
    },
  };
}
