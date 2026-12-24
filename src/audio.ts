/** Synthesised sounds. The context is created on first use, after a user gesture. */
let context: AudioContext | null = null;
let output: GainNode;
let noise: AudioBuffer;

function ready(): AudioContext | null {
  if (!context) {
    try {
      context = new AudioContext();
    } catch {
      return null; // Audio is optional; the game stays playable without it.
    }
    output = context.createGain();
    output.gain.value = 0.5;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 0.03, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  if (context.state !== 'running') void context.resume().catch(() => {});
  return context;
}

function tone(ctx: AudioContext, from: number, to: number, start: number, length: number, volume: number) {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

/** A soft switch click, pitched slightly higher when the tile ends up lit. */
export function playClick(lit: boolean): void {
  const ctx = ready();
  if (!ctx) return;
  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = lit ? 2600 : 1700;
  gain.gain.value = 0.35;
  source.connect(filter).connect(gain).connect(output);
  source.start(now);
  tone(ctx, lit ? 230 : 170, lit ? 150 : 95, now, 0.07, 0.3);
}

export function playChime(): void {
  const ctx = ready();
  if (!ctx) return;
  [392, 493.88, 587.33, 783.99].forEach((pitch, i) => {
    const start = ctx.currentTime + 0.22 + i * 0.09;
    tone(ctx, pitch, pitch, start, 1.1, 0.16);
    tone(ctx, pitch * 2, pitch * 2, start, 0.5, 0.035);
  });
}
