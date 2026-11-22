// Tiny WebAudio sound effects, synthesised — no audio files, no network.
// One job: short bleeps and stings for pickup, spotting, alarm, win and loss.
export function createAudio() {
  let ctx = null;
  let muted = false;
  const audio = {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    ensure() {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    tone(freq, dur, type = 'sine', vol = 0.08, when = 0) {
      if (muted || !ctx) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    pickup() {
      audio.tone(880, 0.12, 'sine', 0.07);
      audio.tone(1318, 0.16, 'sine', 0.06, 0.07);
    },
    coin() {
      audio.tone(1174, 0.09, 'triangle', 0.06);
    },
    diamond() {
      audio.tone(523, 0.14, 'sine', 0.08);
      audio.tone(784, 0.14, 'sine', 0.08, 0.1);
      audio.tone(1046, 0.22, 'sine', 0.08, 0.2);
    },
    spotted() {
      audio.tone(220, 0.18, 'sawtooth', 0.07);
      audio.tone(330, 0.18, 'sawtooth', 0.07, 0.12);
    },
    alarmTick() {
      audio.tone(1567, 0.05, 'square', 0.03);
    },
    tool() {
      audio.tone(392, 0.1, 'triangle', 0.07);
      audio.tone(294, 0.14, 'triangle', 0.06, 0.08);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => audio.tone(f, 0.2, 'sine', 0.08, i * 0.12));
    },
    caught() {
      [392, 311, 233, 175].forEach((f, i) => audio.tone(f, 0.22, 'sawtooth', 0.07, i * 0.14));
    },
  };
  return audio;
}
