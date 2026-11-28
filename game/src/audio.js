// All sound is synthesised with WebAudio: no audio files, nothing to load. Short voices for
// the action (jump chirps, corn dings, the gobble, the crash) and a small step sequencer
// playing a cheerful folk loop under the run. The context is created lazily on the first
// user gesture, as browsers require, and M mutes everything.

const MELODY = [ // a bright two-bar loop in C, one note per eighth, 0 rests
  523, 0, 659, 0, 784, 0, 659, 0, 880, 0, 784, 659, 587, 0, 523, 0,
  523, 0, 659, 0, 784, 0, 1047, 0, 880, 0, 784, 659, 587, 0, 392, 0,
];
const BASS = [131, 0, 196, 0, 175, 0, 196, 0, 131, 0, 196, 0, 175, 0, 196, 0];
const STEP_SECONDS = 0.21;

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let stepIndex = 0;

  function ensure() {
    if (context !== null) return true;
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (AudioCtor === undefined) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    return true;
  }

  function tone({ frequency, endFrequency = null, type = 'square', seconds = 0.12, volume = 0.2, delay = 0 }) {
    if (!ensure()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== null) oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, endFrequency), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  function noiseBurst({ seconds = 0.15, volume = 0.25, delay = 0, low = 400 }) {
    if (!ensure()) return;
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  /** The turkey's gobble: a fast warbling chirp, unmistakable and slightly ridiculous. */
  function gobble() {
    for (let index = 0; index < 5; index += 1) {
      tone({ frequency: 620 + (index % 2) * 190, endFrequency: 340, type: 'sawtooth', seconds: 0.07, volume: 0.12, delay: index * 0.055 });
    }
  }

  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    stepIndex = 0;
    musicTimer = window.setInterval(() => {
      if (context === null || context.state !== 'running') return;
      const note = MELODY[stepIndex % MELODY.length];
      if (note > 0) tone({ frequency: note, type: 'triangle', seconds: 0.16, volume: 0.055 });
      if (stepIndex % 2 === 0) {
        const bass = BASS[(stepIndex / 2) % BASS.length];
        if (bass > 0) tone({ frequency: bass, type: 'sine', seconds: 0.3, volume: 0.11 });
      }
      stepIndex += 1;
    }, STEP_SECONDS * 1000);
  }

  function stopMusic() {
    if (musicTimer !== null) window.clearInterval(musicTimer);
    musicTimer = null;
  }

  return {
    unlock() {
      if (ensure() && context.state === 'suspended') void context.resume();
    },
    jump() {
      tone({ frequency: 300, endFrequency: 660, type: 'square', seconds: 0.11, volume: 0.14 });
    },
    doubleJump() {
      tone({ frequency: 460, endFrequency: 920, type: 'square', seconds: 0.11, volume: 0.14 });
    },
    corn() {
      tone({ frequency: 988, type: 'sine', seconds: 0.09, volume: 0.16 });
      tone({ frequency: 1319, type: 'sine', seconds: 0.12, volume: 0.14, delay: 0.05 });
    },
    goldenCorn() {
      [784, 988, 1175, 1568].forEach((frequency, index) => {
        tone({ frequency, type: 'sine', seconds: 0.12, volume: 0.15, delay: index * 0.05 });
      });
    },
    closeCall() {
      tone({ frequency: 1180, endFrequency: 1500, type: 'sine', seconds: 0.07, volume: 0.08 });
    },
    hit() {
      noiseBurst({ seconds: 0.18, volume: 0.3, low: 500 });
      gobble();
    },
    splash() {
      noiseBurst({ seconds: 0.22, volume: 0.12, low: 900 });
    },
    stage() {
      [523, 659, 784].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', seconds: 0.14, volume: 0.16, delay: index * 0.07 });
      });
    },
    caught() {
      stopMusic();
      [392, 370, 349, 311].forEach((frequency, index) => {
        tone({ frequency, type: 'sawtooth', seconds: 0.24, volume: 0.13, delay: index * 0.17 });
      });
    },
    escaped() {
      stopMusic();
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((frequency, index) => {
        tone({ frequency, type: 'triangle', seconds: 0.16, volume: 0.16, delay: index * 0.09 });
      });
      window.setTimeout(gobble, 500);
    },
    gobble,
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (master !== null) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
  };
}
