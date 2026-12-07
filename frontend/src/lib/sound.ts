let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function playTone(freq: number, duration: number, type: OscillatorType = "sine", vol = 0.1) {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration);
  } catch {}
}

function playNoise(duration: number, vol = 0.08) {
  try {
    const c = getCtx();
    const bufferSize = c.sampleRate * duration;
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }
    const src = c.createBufferSource();
    const gain = c.createGain();
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 800;
    src.buffer = buffer;
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  } catch {}
}

export const Sound = {
  fire() {
    playTone(200, 0.15, "sawtooth", 0.06);
    setTimeout(() => playTone(100, 0.3, "sine", 0.08), 50);
    setTimeout(() => playNoise(0.2, 0.04), 80);
  },

  hit() {
    playNoise(0.5, 0.12);
    playTone(150, 0.1, "square", 0.08);
    setTimeout(() => playTone(80, 0.3, "sine", 0.1), 50);
    setTimeout(() => playTone(60, 0.4, "sine", 0.06), 150);
  },

  miss() {
    playNoise(0.4, 0.05);
    playTone(400, 0.2, "sine", 0.03);
  },

  place() {
    playTone(600, 0.08, "sine", 0.05);
    setTimeout(() => playTone(800, 0.08, "sine", 0.05), 60);
  },

  encrypt() {
    for (let i = 0; i < 6; i++) {
      setTimeout(() => playTone(300 + Math.random() * 600, 0.06, "square", 0.02), i * 50);
    }
  },

  victory() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.3, "sine", 0.08), i * 150);
    });
  },

  defeat() {
    [400, 350, 300, 200].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.4, "sine", 0.06), i * 200);
    });
  },

  click() {
    playTone(1000, 0.04, "sine", 0.03);
  },

  gameStart() {
    playTone(300, 0.15, "sine", 0.06);
    setTimeout(() => playTone(450, 0.15, "sine", 0.06), 120);
    setTimeout(() => playTone(600, 0.2, "sine", 0.08), 240);
  },
};
