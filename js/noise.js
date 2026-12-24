import { speaker } from './kit.js';

function weave(raw, data, seam) {
  for (let i = 0; i < data.length; i++) {
    const t = i / seam;
    data[i] = t < 1 ? raw[i] * Math.sin(t * Math.PI / 2) + raw[data.length + i] * Math.cos(t * Math.PI / 2) : raw[i];
  }
}

export function createNoise() {
  let audio = null, out = null, soft = null, level = null, waves = null, muted = false, mood = null, shore = false;
  function start() {
    if (audio) return;
    const shared = speaker();
    audio = shared.audio;
    out = audio.createGain();
    out.gain.value = muted ? 0 : 1;
    out.connect(shared.master);
    const seconds = 11, count = Math.floor(audio.sampleRate * seconds), seam = Math.floor(audio.sampleRate * 1.5), raw = new Float32Array(count + seam), buffer = audio.createBuffer(1, count, audio.sampleRate), data = buffer.getChannelData(0);
    let low = 0, mean = 0;
    for (let i = 0; i < raw.length; i++) { low = (low + (Math.random() * 2 - 1) * 0.02) / 1.02; mean += (low - mean) * 0.002; raw[i] = (low - mean) * 2.6; }
    weave(raw, data, seam);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    soft = audio.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2600;
    level = audio.createGain();
    level.gain.value = 0.55;
    source.connect(soft).connect(level).connect(out);
    source.start();
    if (mood === 'quiet') api.quiet(0.05);
    if (mood === 'back') api.back(0.05);
    if (shore) api.sea(true);
  }
  const slide = (param, value, seconds) => { const now = audio.currentTime; if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now); else { param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); } param.setTargetAtTime(value, now, Math.max(0.03, seconds / 3)); };
  const api = {
    start,
    mute(on) { muted = on; if (out) out.gain.setTargetAtTime(on ? 0 : 1, audio.currentTime, 0.06); },
    quiet(seconds) { mood = 'quiet'; if (audio) { slide(soft.frequency, 90, seconds); slide(level.gain, 0.0001, seconds * 1.3); } },
    back(seconds) { mood = 'back'; if (audio) { slide(soft.frequency, 1500, seconds); slide(level.gain, 0.3, seconds); } },
    sea(on) {
      shore = on;
      if (!audio) return;
      if (!waves) {
        const length = Math.floor(audio.sampleRate * 9), seam = Math.floor(audio.sampleRate * 0.6), raw = Float32Array.from({ length: length + seam }, () => Math.random() * 2 - 1), buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0), source = audio.createBufferSource(), tone = audio.createBiquadFilter();
        weave(raw, data, seam);
        for (let i = 0; i < length; i++) data[i] *= (0.12 + 0.88 * Math.pow(Math.sin(i / length * Math.PI * 2) * 0.5 + 0.5, 2));
        source.buffer = buffer;
        source.loop = true;
        tone.type = 'lowpass';
        tone.frequency.value = 620;
        waves = audio.createGain();
        waves.gain.value = 0.0001;
        source.connect(tone).connect(waves).connect(out);
        source.start();
      }
      slide(waves.gain, on ? 0.13 : 0.0001, 1.6);
    },
    gust() {
      if (!audio) return;
      const source = audio.createBufferSource(), length = audio.sampleRate * 3, buffer = audio.createBuffer(1, length, audio.sampleRate), data = buffer.getChannelData(0), band = audio.createBiquadFilter(), g = audio.createGain(), at = audio.currentTime;
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      source.buffer = buffer;
      band.type = 'bandpass';
      band.Q.value = 0.9;
      band.frequency.setValueAtTime(260, at);
      band.frequency.exponentialRampToValueAtTime(1500, at + 1.1);
      band.frequency.exponentialRampToValueAtTime(320, at + 2.9);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.3, at + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 2.9);
      source.connect(band).connect(g).connect(out);
      source.start();
    },
    chime() {
      if (!audio) return;
      [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99].forEach((f, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + 0.3 + i * 0.34;
        o.type = 'triangle';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.11, at + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 2.4);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 2.5);
      });
    }
  };
  return api;
}
