import fs from 'node:fs';
import path from 'node:path';

const SFX_DIR = path.resolve(process.cwd(), 'public/assets/sfx');
fs.mkdirSync(SFX_DIR, { recursive: true });

function writeWav(filename, samples, sampleRate = 44100) {
  const numSamples = samples.length;
  const buffer = Buffer.alloc(44 + numSamples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(path.join(SFX_DIR, filename), buffer);
}

const SR = 44100;

// 1. Crisp tactile UI click (70ms)
{
  const N = Math.floor(SR * 0.07);
  const s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 95);
    const tone = Math.sin(2 * Math.PI * (1450 - 800 * (t / 0.07)) * t);
    const snap = Math.sin(2 * Math.PI * 3200 * t) * Math.exp(-t * 240);
    s[i] = (tone * 0.45 + snap * 0.35) * env * 0.65;
  }
  writeWav('click.wav', s);
}

// 2. Smooth directional whoosh (320ms)
{
  const N = Math.floor(SR * 0.32);
  const s = new Float32Array(N);
  let seed = 1337;
  let lp = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const p = t / 0.32;
    const env = Math.sin(Math.PI * p) ** 1.4;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = (seed / 4294967295) * 2 - 1;
    const alpha = 0.04 + 0.18 * Math.sin(Math.PI * p);
    lp = lp + alpha * (noise - lp);
    const sub = Math.sin(2 * Math.PI * (110 + 180 * Math.sin(Math.PI * p)) * t) * 0.25;
    s[i] = (lp * 0.75 + sub) * env * 0.55;
  }
  writeWav('whoosh.wav', s);
}

// 3. Punchy sub-impact slam (420ms)
{
  const N = Math.floor(SR * 0.42);
  const s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const freq = 140 * Math.exp(-t * 14) + 42;
    const env = Math.exp(-t * 8.5);
    const hit = Math.sin(2 * Math.PI * freq * t);
    const click = Math.sin(2 * Math.PI * 620 * t) * Math.exp(-t * 65) * 0.3;
    s[i] = (hit * 0.8 + click) * env * 0.7;
  }
  writeWav('impact.wav', s);
}

// 4. Clean notification / card pop (140ms)
{
  const N = Math.floor(SR * 0.14);
  const s = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 32);
    const freq = 520 + 440 * Math.min(1, t / 0.04);
    s[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.45;
  }
  writeWav('pop.wav', s);
}

// 5. Warm harmonic CTA resolve chord (900ms)
{
  const N = Math.floor(SR * 0.9);
  const s = new Float32Array(N);
  const freqs = [261.63, 329.63, 392.0, 523.25];
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const att = Math.min(1, t / 0.04);
    const env = att * Math.exp(-t * 3.2);
    let sum = 0;
    for (const f of freqs) sum += Math.sin(2 * Math.PI * f * t);
    s[i] = (sum / freqs.length) * env * 0.42;
  }
  writeWav('chime.wav', s);
}

console.log('SFX_GENERATED');
