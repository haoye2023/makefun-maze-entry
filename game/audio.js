// Lantern Maze: every sound is synthesized with WebAudio, no audio files.
// The context is created lazily on the first user gesture, so the game stays silent
// (and never throws) in a headless screenshot run. Mute with M.

function makeTone(ctx, freq, dur, type, gain, slideTo) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function makeNoise(ctx, dur, gain, low) {
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = low;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  src.start();
}

/** The game's sound board. Every method is a safe no-op until the player interacts. */
export function createSound() {
  let ctx = null;
  let muted = false;
  const sound = {
    /** Create (or resume) the audio context after a user gesture. */
    unlock() {
      if (muted) return;
      try {
        if (!ctx) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return;
          ctx = new Ctor();
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (err) {
        ctx = null;
      }
    },
    setMuted(value) {
      muted = value;
      if (muted && ctx) ctx.suspend();
      else if (!muted && ctx) ctx.resume();
    },
    isMuted() {
      return muted;
    },
    step() {
      if (!ctx || muted) return;
      makeNoise(ctx, 0.05, 0.12, 900);
    },
    bump() {
      if (!ctx || muted) return;
      makeTone(ctx, 90, 0.12, 'sine', 0.25, 55);
      makeNoise(ctx, 0.06, 0.1, 300);
    },
    orb() {
      if (!ctx || muted) return;
      makeTone(ctx, 880, 0.09, 'sine', 0.18);
      setTimeout(() => { if (ctx && !muted) makeTone(ctx, 1318, 0.12, 'sine', 0.15); }, 55);
    },
    key() {
      if (!ctx || muted) return;
      makeTone(ctx, 659, 0.1, 'triangle', 0.2);
      setTimeout(() => { if (ctx && !muted) makeTone(ctx, 988, 0.16, 'triangle', 0.18); }, 70);
    },
    door() {
      if (!ctx || muted) return;
      makeTone(ctx, 220, 0.25, 'sawtooth', 0.08, 440);
      makeNoise(ctx, 0.18, 0.08, 1200);
    },
    trap() {
      if (!ctx || muted) return;
      makeTone(ctx, 180, 0.3, 'square', 0.16, 70);
      makeNoise(ctx, 0.22, 0.14, 500);
    },
    wisp() {
      if (!ctx || muted) return;
      makeTone(ctx, 520, 0.4, 'sine', 0.18, 120);
    },
    breakWall() {
      if (!ctx || muted) return;
      makeNoise(ctx, 0.25, 0.22, 700);
      makeTone(ctx, 140, 0.2, 'triangle', 0.15, 60);
    },
    click() {
      if (!ctx || muted) return;
      makeTone(ctx, 520, 0.06, 'sine', 0.12);
    },
    win() {
      if (!ctx || muted) return;
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((freq, i) => {
        setTimeout(() => { if (ctx && !muted) makeTone(ctx, freq, 0.22, 'triangle', 0.2); }, i * 110);
      });
    },
  };
  return sound;
}
