/** Small sound workbench for assets.mjs: decode with ffmpeg, cut, layer, saturate and write Ogg. Audio is [left, right] at 48 kHz. */
import { spawnSync } from 'node:child_process';
export const RATE = 48000;
export function decode(file) { const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', file, '-ac', '2', '-ar', String(RATE), '-f', 'f32le', '-'], { maxBuffer: 3e8 }); if (r.status) throw new Error(String(r.stderr)); const a = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length)), n = a.length >> 1; return [0, 1].map((c) => Float32Array.from({ length: n }, (_, i) => a[i * 2 + c])); }
export function encode(a, to, q = 5) { const n = a[0].length, out = new Float32Array(n * 2); for (let i = 0; i < n; i++) { out[i * 2] = a[0][i]; out[i * 2 + 1] = a[1][i]; } const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', String(q), to], { input: Buffer.from(out.buffer), maxBuffer: 1e8 }); if (r.status) throw new Error(String(r.stderr)); }
export const peak = (a) => a.reduce((m, c) => c.reduce((x, v) => Math.max(x, Math.abs(v)), m), 0);
export const cut = (a, from, to) => a.map((c) => c.slice(Math.max(0, Math.round(from * RATE)), Math.round(to * RATE)));
export const gain = (a, g) => a.map((c) => c.map((v) => v * g));
export const level = (a, p) => gain(a, p / (peak(a) || 1));
/** Seconds at which each shot of a recording starts: a jump over a third of its peak after a quiet stretch. */
export function onsets(a, quiet = 0.7) { const p = peak(a) * 0.3, out = []; let last = -9; for (let i = 0; i < a[0].length; i++) if (Math.abs(a[0][i]) > p || Math.abs(a[1][i]) > p) { if (i / RATE - last > quiet) out.push(i / RATE); last = i / RATE; } return out; }
/** One-pole filters: `low` keeps what is under the frequency, `high` what is over it. */
export const low = (a, f) => { const k = 1 - Math.exp(-2 * Math.PI * f / RATE); return a.map((c) => { let y = 0; return c.map((v) => (y += (v - y) * k)); }); };
export const high = (a, f) => { const l = low(a, f); return a.map((c, i) => c.map((v, j) => v - l[i][j])); };
export function mix(...parts) { const n = Math.max(...parts.map((p) => p[0].length)); return [0, 1].map((c) => { const o = new Float32Array(n); for (const p of parts) for (let i = 0; i < p[c].length; i++) o[i] += p[c][i]; return o; }); }
export const drive = (a, k) => a.map((c) => c.map((v) => Math.tanh(v * k) / Math.tanh(k)));
export const fade = (a, into, out) => a.map((c) => c.map((v, i) => v * Math.min(1, i / (into * RATE + 1)) * Math.min(1, (c.length - i) / (out * RATE)) ** 1.6));
/** The crack of the near take on top of the open-air tail of the farther one, both from the same gun. */
export function gunshot(near, far, { tail = 0.55, body = 0.5, seconds = 2, k = 2.2 } = {}) { const n = level(near, 1), f = level(far, 1); return level(fade(high(mix(drive(n, k), gain(f, tail), gain(low(n, 160), body)), 38), 0.0008, seconds * 0.6), 0.97); }
