// Simple fantasy sound effects using Web Audio API
const audioCtx = () => new (window.AudioContext || (window as any).webkitAudioContext)();

let ctx: AudioContext | null = null;
const getCtx = () => {
  if (!ctx) ctx = audioCtx();
  return ctx;
};

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.15) {
  const c = getCtx();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + duration);
}

export function playCardSound() {
  const c = getCtx();
  // Quick "whoosh" card play sound
  playTone(800, 0.08, 'sine', 0.1);
  setTimeout(() => playTone(600, 0.12, 'triangle', 0.08), 40);
}

export function playAttackSound() {
  const c = getCtx();
  // Aggressive hit
  playTone(150, 0.15, 'sawtooth', 0.12);
  setTimeout(() => playTone(80, 0.25, 'square', 0.08), 60);
  setTimeout(() => {
    // Noise burst for impact
    const buf = c.createBuffer(1, c.sampleRate * 0.1, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.15;
    const src = c.createBufferSource();
    const gain = c.createGain();
    src.buffer = buf;
    gain.gain.setValueAtTime(0.1, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.1);
    src.connect(gain);
    gain.connect(c.destination);
    src.start();
  }, 30);
}

export function playComboSound() {
  // Ascending magical chime
  const notes = [523, 659, 784, 1047];
  notes.forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.3, 'sine', 0.12), i * 80);
    setTimeout(() => playTone(freq * 1.5, 0.2, 'triangle', 0.06), i * 80 + 30);
  });
}

export function playDefenseSound() {
  // Shield sound - low hum
  playTone(220, 0.2, 'triangle', 0.1);
  setTimeout(() => playTone(330, 0.15, 'sine', 0.08), 50);
}

export function playIncomeSound() {
  // Coin jingle
  playTone(1200, 0.06, 'sine', 0.08);
  setTimeout(() => playTone(1400, 0.06, 'sine', 0.08), 70);
  setTimeout(() => playTone(1600, 0.05, 'sine', 0.06), 140);
}
