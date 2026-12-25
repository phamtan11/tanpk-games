/**
 * Cuts a stretch out of a recording and makes it ready for the game: the rumble of wind and
 * traffic taken out, a known loudness, AAC in M4A. Needs macOS, for its `afconvert`.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RATE = 48000;

/** The two channels of a 16-bit WAV file, from -1 to 1. */
export function readWav(path) {
  const bytes = readFileSync(path);
  let at = 12;
  while (bytes.toString('latin1', at, at + 4) !== 'data') {
    at += 8 + bytes.readUInt32LE(at + 4);
    if (at > bytes.length - 8) throw new Error(`${path} has no sound in it`);
  }
  const length = Math.floor(Math.min(bytes.readUInt32LE(at + 4), bytes.length - at - 8) / 4);
  const ears = [new Float64Array(length), new Float64Array(length)];
  for (let i = 0; i < length; i += 1) {
    ears.forEach((ear, n) => (ear[i] = bytes.readInt16LE(at + 8 + i * 4 + n * 2) / 32768));
  }
  return ears;
}

function writeWav(path, ears) {
  const length = ears[0].length;
  const bytes = Buffer.alloc(44 + length * 4);
  bytes.write('RIFF', 0, 'latin1');
  bytes.writeUInt32LE(36 + length * 4, 4);
  bytes.write('WAVEfmt ', 8, 'latin1');
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(2, 22);
  bytes.writeUInt32LE(RATE, 24);
  bytes.writeUInt32LE(RATE * 4, 28);
  bytes.writeUInt16LE(4, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36, 'latin1');
  bytes.writeUInt32LE(length * 4, 40);
  for (let i = 0; i < length; i += 1) {
    ears.forEach((ear, n) => bytes.writeInt16LE(Math.round(ear[i] * 32767), 44 + i * 4 + n * 2));
  }
  writeFileSync(path, bytes);
}

/** Takes out what's under `hertz`, 12 dB an octave. Run twice, it's 24. */
function lowCut(ear, hertz) {
  const w = (2 * Math.PI * hertz) / RATE;
  const alpha = Math.sin(w) / Math.SQRT2;
  const [a0, a1, a2] = [1 + alpha, -2 * Math.cos(w), 1 - alpha];
  const b = (1 + Math.cos(w)) / 2;
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return ear.map((x) => {
    const y = (b * x - 2 * b * x1 + b * x2 - a1 * y1 - a2 * y2) / a0;
    [x2, x1, y2, y1] = [x1, x, y1, y];
    return y;
  });
}

const decibels = (value) => 20 * Math.log10(value);

/**
 * `from` and `seconds` say which stretch, `cut` what's too low to keep, and either `rms` how loud
 * it is on the whole, or `peak` how loud at most: both in decibels under the loudest there is.
 */
export function recording(source, { from, seconds, cut, rms, peak, bitrate }) {
  const folder = mkdtempSync(join(tmpdir(), 'inner-journey-'));
  try {
    const [whole, part, out] = ['whole.wav', 'part.wav', 'out.m4a'].map((f) => join(folder, f));
    execFileSync('afconvert', ['-f', 'WAVE', '-d', `LEI16@${RATE}`, '-c', '2', source, whole]);
    let ears = readWav(whole).map((ear) => lowCut(lowCut(ear, cut), cut));
    ears = ears.map((ear) => ear.slice(from * RATE, (from + seconds) * RATE));
    if (ears[0].length < seconds * RATE) throw new Error(`${source} is too short`);
    const all = ears.flatMap((ear) => [...ear]);
    const loudest = all.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
    const mean = Math.sqrt(all.reduce((sum, value) => sum + value * value, 0) / all.length);
    const gain = rms === undefined ? 10 ** (peak / 20) / loudest : 10 ** (rms / 20) / mean;
    if (gain * loudest > 1) throw new Error(`${source} would be too loud`);
    writeWav(
      part,
      ears.map((ear) => ear.map((value) => value * gain)),
    );
    execFileSync('afconvert', [
      ...['-f', 'm4af', '-d', 'aac', '-b', String(bitrate), '-q', '127', '-s', '2'],
      ...[part, out],
    ]);
    const told = `${seconds} s, mean ${decibels(mean * gain).toFixed(1)} dB, peak ${decibels(loudest * gain).toFixed(1)} dB`;
    return { bytes: readFileSync(out), told };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
