/** Sound: recordings for shots and steps, everything else made on the spot with noise and tones. */
import type { Event } from './sim/game.ts';
import { glass, look, MISSION } from './sim/map.ts';
import { everyLine, slug } from './sim/mission.ts';
import { settings } from './ui.ts';
const BARKS = ['spotted1', 'spotted2', 'heard1', 'heard2', 'lost1', 'reload1', 'push1', 'down1'], FX = ['sea', 'pumps', 'horn', 'gate', 'breaker', 'crank', 'fall', 'hurt1', 'hurt2', 'hurt3', 'breath', 'gundrop', 'lastbreath', 'ringing', 'glass1', 'glass2'];
const SPEECH = [...everyLine.map((l) => slug(l[1])), ...['a', 'b', 'c'].flatMap((v) => BARKS.map((b) => `${v}_${b}`)), ...FX.map((f) => `fx_${f}`)];
const VOICE = { kestrel: 'pistol', vesper: 'smg', warden: 'rifle', longshore: 'bolt' };
type At = { x: number; y: number; z: number };
/** What hums: the pumps of the salt works, or the generator once it runs. */
const PUMPS = look.hum;
export class Sound {
  hum = MISSION !== 2;
  private c: AudioContext | null = null; private out!: GainNode; private room!: ConvolverNode; private hush!: BiquadFilterNode; private clips = new Map<string, AudioBuffer>(); private raw = new Map<string, Promise<ArrayBuffer>>(); private noise!: AudioBuffer; private tension!: GainNode; private beat = 0; private heart = 0; private foot = 0; private meter!: AnalyserNode; private wet!: GainNode; private bed!: GainNode; private takes = new Map<string, number>(); private sea: GainNode | null = null; private pumps: GainNode | null = null; private breath: GainNode | null = null; private talk: AudioBufferSourceNode | null = null; private shout = 0; private ache = 0; private horn = 9; played: Record<string, number> = {};
  constructor() { for (const n of [...['pistol', 'smg', 'rifle', 'bolt'].flatMap((g) => [`${g}_1`, `${g}_2`, `${g}_3`, `${g}_far`]), 'pistol_out', 'pistol_in', 'pistol_rack', 'rifle_out', 'rifle_in', 'rifle_rack', 'bolt_rack', ...['sand', 'stone'].flatMap((s) => ['L1', 'R1', 'L2', 'R2'].map((k) => s + k))]) this.raw.set(n, fetch(`assets/snd/${n}.ogg`).then((r) => r.arrayBuffer())); for (const n of SPEECH) this.raw.set(n, fetch(`assets/voice/${n}.ogg`).then((r) => r.arrayBuffer())); }
  /** Browsers only allow sound after a click. */
  async start() {
    if (this.c) { void this.c.resume(); return; } const c = this.c = new AudioContext(), rate = c.sampleRate; this.out = c.createGain(); this.volume(); const squash = c.createDynamicsCompressor(); squash.threshold.value = -5; squash.knee.value = 4; squash.ratio.value = 14; squash.attack.value = 0.001; squash.release.value = 0.12; this.hush = c.createBiquadFilter(); this.hush.type = 'lowpass'; this.hush.frequency.value = 20000; this.hush.connect(this.out).connect(squash).connect(this.meter = c.createAnalyser()).connect(c.destination); this.meter.fftSize = 2048;
    this.noise = c.createBuffer(1, rate * 3, rate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.room = c.createConvolver(); const tail = c.createBuffer(2, rate * 0.9, rate); for (let k = 0; k < 2; k++) { const t = tail.getChannelData(k); for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * Math.exp(-i / rate * 7) * (i < rate * 0.012 ? 0.3 : 1); } this.room.buffer = tail; this.wet = c.createGain(); this.wet.gain.value = 0; this.room.connect(this.wet).connect(this.hush); this.bed = c.createGain(); this.bed.connect(this.hush);
    this.loop(1500, 0.8, 0.008, 0.13, 0.006); this.loop(140, 0.7, 0.06, 0.05, 0.03); // wind and a low rumble under the recorded sea
    this.tension = c.createGain(); this.tension.gain.value = 0; this.tension.connect(this.hush); for (const [f, g] of [[55, 0.09], [55.6, 0.09], [82.4, 0.035], [110.7, 0.018]]) { const o = c.createOscillator(), v = c.createGain(), low = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; low.type = 'lowpass'; low.frequency.value = 260; v.gain.value = g; o.connect(low).connect(v).connect(this.tension); o.start(); }
    await Promise.all([...this.raw].map(async ([n, b]) => { try { this.clips.set(n, await c.decodeAudioData(await b)); } catch { /* play on without it */ } }));
    this.sea = this.endless('fx_sea', this.bed); this.pumps = this.endless('fx_pumps', this.hush); this.breath = this.endless('fx_breath', this.out);
  }
  /** Loudest sample and average level of the last 40 ms, for the tests. */
  level() { const d = new Float32Array(2048); this.meter?.getFloatTimeDomainData(d); return { peak: Math.max(...d.map(Math.abs)), rms: Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length) }; }
  stop() { void this.c?.suspend(); } volume() { if (this.c) this.out.gain.setTargetAtTime(settings.volume, this.c.currentTime, 0.03); }
  private loop(freq: number, q: number, gain: number, speed: number, depth: number) { const c = this.c!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), o = c.createOscillator(), m = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; o.frequency.value = speed; m.gain.value = depth; o.connect(m).connect(g.gain); s.connect(f).connect(g).connect(this.bed); s.start(0, Math.random() * 2); o.start(); }
  private place(at: At | null, wet: number, reach = 7) { const c = this.c!, g = c.createGain(); if (at) { const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = reach; p.rolloffFactor = 1.1; p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; g.connect(p); p.connect(this.hush); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w).connect(this.room); } } else { g.connect(this.hush); if (wet) { const w = c.createGain(); w.gain.value = wet; g.connect(w).connect(this.room); } } return g; }
  private clip(name: string, gain: number, at: At | null = null, wet = 0, rate = 1, reach = 7) { const b = this.clips.get(name); if (!b || !this.c) return; this.played[name] = (this.played[name] ?? 0) + 1; const s = this.c.createBufferSource(), g = this.place(at, wet, reach); s.buffer = b; s.playbackRate.value = rate * (0.96 + Math.random() * 0.08); g.gain.value = gain; s.connect(g); s.start(); }
  /** A recording that never ends, silent until somebody turns it up. */
  private endless(name: string, to: AudioNode) { const b = this.clips.get(name); if (!b) return null; const c = this.c!, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(to); s.start(); return g; }
  /** Somebody speaks on the radio or close by; the sea and the wind step back meanwhile. */
  private speak(id: string, gain: number) { this.quiet(); const b = this.clips.get(id), c = this.c!; if (!b) return; this.played[id] = 1; const s = this.talk = c.createBufferSource(), g = c.createGain(), t = c.currentTime; s.buffer = b; g.gain.value = gain; s.connect(g).connect(this.out); s.start(t + 0.12); this.bed.gain.cancelScheduledValues(t); this.bed.gain.setTargetAtTime(0.45, t, 0.15); this.bed.gain.setTargetAtTime(1, t + b.duration, 0.5); }
  private dying: number[] = [];
  /** The world goes far away: a ringing, the body, the gun, a heart that slows down, and Keeper calling. */
  private die() {
    const c = this.c!, t = c.currentTime, at = (s: number, f: () => void) => { this.dying.push(window.setTimeout(f, s * 1000)); }, near = (n: string, g: number) => { const b = this.clips.get(n); if (!b) return; this.played[n] = 1; const q = c.createBufferSource(), v = c.createGain(); q.buffer = b; v.gain.value = g; q.connect(v).connect(this.out); q.start(); };
    this.quiet(); this.dead = true; this.hush.frequency.cancelScheduledValues(t); this.hush.frequency.setValueAtTime(5000, t); this.hush.frequency.exponentialRampToValueAtTime(260, t + 1.3); this.tone(120, 0.5, 0.6, null, 0, 'sine', 34);
    near('fx_ringing', 0.3); at(0.75, () => near('fx_gundrop', 0.5)); at(1.35, () => near('fx_fall', 0.8)); at(3.3, () => near('fx_lastbreath', 0.55));
    for (const [s, g] of [[1.9, 0.9], [2.75, 0.75], [3.75, 0.55], [4.7, 0.35]]) at(s, () => { for (const [d, k] of [[0, 1], [0.18, 0.7]]) { const o = c.createOscillator(), v = c.createGain(), w = c.currentTime + d; o.frequency.setValueAtTime(62, w); o.frequency.exponentialRampToValueAtTime(36, w + 0.14); v.gain.setValueAtTime(g * k, w); v.gain.exponentialRampToValueAtTime(0.001, w + 0.17); o.connect(v).connect(this.out); o.start(w); o.stop(w + 0.2); } });
  }
  private dead = false;
  /** Keeper on the radio while she lies there. */
  call(id: string) { if (this.c) this.speak(id, 0.6); }
  /** Cuts whoever is talking: used when she falls and the scene starts again. */
  quiet() { this.dead = false; for (const d of this.dying) clearTimeout(d); this.dying = []; try { this.talk?.stop(); } catch { /* it had ended */ } this.talk = null; }
  /** Guards shout to each other, one at a time, each always with the same voice. */
  private bark(id: string, kind: string, at: At | null, urgent = false) { const c = this.c!; if (!at || (c.currentTime < this.shout && !urgent)) return; this.shout = c.currentTime + 2.6; const v = 'abc'[[...id].reduce((n, k) => n + k.charCodeAt(0), 0) % 3]; this.clip(`${v}_${kind}`, 0.95, at, 0.45, 1, 9); }
  /** One of the takes of a gun, never the same twice running. */
  private bang(gun: string, gain: number, at: At | null, reach = 7) { let n = 1 + Math.floor(Math.random() * 3); if (n === this.takes.get(gun)) n = n % 3 + 1; this.takes.set(gun, n); this.clip(`${gun}_${n}`, gain, at, 0.9, 1, reach); if (at || !this.c) return; const t = this.c.currentTime; this.bed.gain.cancelScheduledValues(t); this.bed.gain.setValueAtTime(0.3, t); this.bed.gain.linearRampToValueAtTime(1, t + 1.3); } // the ears close for a moment
  /** A burst of filtered noise. */
  private puff(freq: number, q: number, len: number, gain: number, at: At | null = null, delay = 0, type: BiquadFilterType = 'bandpass', to = freq) { const c = this.c!, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.place(at, 0.1), e = c.createGain(); s.buffer = this.noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); e.gain.setValueAtTime(gain, t); e.gain.exponentialRampToValueAtTime(0.0005, t + len); s.connect(f).connect(e).connect(g); s.start(t, Math.random() * 2, len + 0.02); }
  private tone(freq: number, len: number, gain: number, at: At | null = null, delay = 0, type: OscillatorType = 'sine', to = freq) { const c = this.c!, t = c.currentTime + delay, o = c.createOscillator(), e = c.createGain(), g = this.place(at, 0.15); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); e.gain.setValueAtTime(gain, t); e.gain.exponentialRampToValueAtTime(0.0005, t + len); o.connect(e).connect(g); o.start(t); o.stop(t + len + 0.02); }
  private click(delay: number, f = 2600, gain = 0.5) { this.puff(f, 2.5, 0.035, gain, null, delay); this.puff(f * 0.45, 3, 0.05, gain * 0.7, null, delay + 0.012); }
  private step(surface: string, gain: number, at: At | null) { if (surface === 'water') { this.played.water = (this.played.water ?? 0) + 1; this.puff(900, 0.8, 0.2, gain * 0.55, at, 0, 'bandpass', 420); this.puff(2600, 1.2, 0.12, gain * 0.25, at, 0.05); } else this.clip(`${surface}${['L1', 'R1', 'L2', 'R2'][this.foot++ % 4]}`, gain, at, 0.05, 1, 3); }
  casing(at: At) { if (this.c) for (const [f, d] of [[4200, 0], [5300, 0.06]]) this.tone(f, 0.07, 0.035, at, d + Math.random() * 0.02); }
  impact(kind: string, at: At) { if (!this.c) return; if (kind === 'metal') { this.tone(1500 + Math.random() * 1500, 0.22, 0.12, at, 0, 'triangle'); this.puff(3200, 1.5, 0.06, 0.4, at); } else if (kind === 'water') this.puff(1100, 0.8, 0.22, 0.35, at, 0, 'bandpass', 500); else this.puff(kind === 'wood' ? 700 : 1700, 0.9, 0.09, 0.45, at, 0, 'bandpass', 400); }
  tell(e: Event, me: At, surfaceAt: (x: number, y: number, z: number) => string, where: (id: string) => At | null, mate: (id: string) => string | null) {
    if (!this.c) return;
    switch (e.t) {
      case 'shot': this.bang(VOICE[e.gun], e.gun === 'vesper' ? 0.7 : 0.95, null); break;
      case 'dry': this.click(0, 3000, 0.35); break;
      case 'reload': this.puff(700, 0.8, 0.16, 0.12); break; // cloth
      case 'out': case 'in': case 'rack': this.clip(e.gun === 'longshore' && e.t === 'rack' ? 'bolt_rack' : `${e.gun === 'kestrel' ? 'pistol' : 'rifle'}_${e.t}`, 0.75, null, 0.5); break;
      case 'swap': this.puff(620, 0.8, 0.14, 0.16); this.clip('pistol_out', 0.22, null, 0.2, 1.3); break;
      case 'taken': this.clip('rifle_in', 0.6, null, 0.3); break;
      case 'move': if (e.kind === 'step') this.step(e.surface, 0.14 + e.power * 0.3, null); else if (e.kind === 'land') { this.step(e.surface, 0.6, null); this.tone(90, 0.12, 0.3 * e.power, null, 0, 'sine', 45); } else if (e.kind === 'slide') this.puff(1100, 0.7, 0.6, 0.35, null, 0, 'bandpass', 400); break;
      case 'guardStep': if (Math.hypot(e.x - me.x, e.z - me.z) < 22) this.step(surfaceAt(e.x, e.y, e.z), 0.5, e); break;
      case 'guardShot': { const at = { x: e.from[0], y: e.from[1], z: e.from[2] }, d = Math.hypot(at.x - me.x, at.z - me.z); if (e.rifle) this.clip(d > 24 ? 'bolt_far' : 'bolt_1', 1, at, 0.7, 1, 22); else if (d > 24) this.clip('smg_far', 0.8, at, 0.5, 1, 14); else this.bang('smg', 0.8, at, 10); if (!e.hit) { const [ax, , az] = e.from, dx = e.to[0] - ax, dz = e.to[2] - az, k = Math.max(0, Math.min(1, ((me.x - ax) * dx + (me.z - az) * dz) / (dx * dx + dz * dz || 1))), near = { x: ax + dx * k, y: 1.5, z: az + dz * k }; if (Math.hypot(near.x - me.x, near.z - me.z) < 2 && k < 1) this.puff(3600, 3, 0.09, 0.4, near, 0, 'bandpass', 1500); } break; }
      case 'guardHit': if (e.dead) { const at = where(e.id), m = mate(e.id); if (at) this.clip('fx_fall', 0.8, at, 0.2, 1, 6); if (m) setTimeout(() => this.c && this.bark(m, 'down1', where(m)), 650); } this.puff(480, 1.2, 0.08, 0.5); this.tone(e.dead ? 620 : 980, e.dead ? 0.16 : 0.05, 0.1, null, 0, 'triangle', e.dead ? 410 : 900); if (e.head) this.tone(1900, 0.12, 0.09, null, 0, 'triangle'); break;
      case 'hurt': if (this.c.currentTime > this.ache) { this.ache = this.c.currentTime + 1.1; this.clip(`fx_hurt${1 + Math.floor(Math.random() * 3)}`, 0.5); } this.puff(260, 0.8, 0.16, 0.8, null, 0, 'lowpass'); this.tone(75, 0.18, 0.5, null, 0, 'sine', 40); break;
      case 'fallen': this.die(); break;
      case 'back': this.quiet(); break;
      case 'heard': this.bark(e.id, Math.random() < 0.5 ? 'heard1' : 'heard2', where(e.id)); break;
      case 'lost': this.bark(e.id, 'lost1', where(e.id)); break;
      case 'guardReload': this.bark(e.id, 'reload1', where(e.id)); break;
      case 'guardPush': this.bark(e.id, 'push1', where(e.id)); break;
      case 'spotted': this.bark(e.id, Math.random() < 0.5 ? 'spotted1' : 'spotted2', where(e.id), true); this.tone(196, 0.5, 0.12, null, 0, 'sawtooth', 185); this.tone(233, 0.5, 0.09, null, 0, 'sawtooth', 220); break;
      case 'radio': if (e.line[0] !== 'Mara') { this.puff(2400, 2.5, 0.09, 0.14); this.tone(1250, 0.05, 0.04, null, 0.05); } this.speak(slug(e.line[1]), e.line[0] === 'Mara' ? 0.8 : 0.85); break;
      case 'lightOut': this.clip('fx_breaker', 0.9, null, 0.4); break;
      case 'glass': { const g = glass[e.i], at = { x: g.x, y: g.y + 0.5, z: g.z }; this.clip(`fx_glass${1 + e.i % 2}`, 0.8, at, 0.35, 1, 8); break; }
      case 'power': this.hum = true; this.clip('fx_breaker', 0.8, null, 0.4); this.tone(38, 2.4, 0.35, null, 0.3, 'sawtooth', 58); break;
      case 'call': for (let k = 0; k < 5; k++) this.puff(1500 + k * 420, 3, 0.3, 0.12, null, k * 0.22); this.tone(1050, 0.12, 0.05, null, 0.1); this.tone(1050, 0.12, 0.05, null, 0.4); break;
      case 'crane': this.clip('fx_gate', 1, null, 0.3, 0.8); this.tone(44, 3.4, 0.3, null, 0.2, 'sawtooth', 62); break;
      case 'blackout': this.clip('fx_breaker', 1, null, 0.6); this.tone(92, 2.6, 0.4, null, 0.1, 'sawtooth', 24); break;
      case 'stop': this.tone(74, 5, 0.3, null, 0, 'sawtooth', 20); this.puff(900, 0.6, 3.2, 0.25, null, 0, 'bandpass', 220); break;
      case 'lamp': this.click(0, 2400, 0.5); break;
      case 'crank': this.clip('fx_crank', 0.75, null, 0.1); break;
      case 'gate': this.clip('fx_gate', 0.9, null, 0.2); break;
      case 'pickup': if (e.n) { this.click(0, 2100, 0.35); this.click(0.09, 2700, 0.3); } break;
      case 'checkpoint': this.tone(523, 0.5, 0.05); this.tone(784, 0.7, 0.05, null, 0.12); break;
    }
  }
  update(dt: number, me: At, yaw: number, hp: number, fight: boolean, indoors: boolean) {
    const c = this.c; if (!c || c.state !== 'running') return; const l = c.listener, t = c.currentTime; if (l.positionX) { l.positionX.value = me.x; l.positionY.value = me.y; l.positionZ.value = me.z; l.forwardX.value = -Math.sin(yaw); l.forwardY.value = 0; l.forwardZ.value = -Math.cos(yaw); } else { l.setPosition(me.x, me.y, me.z); l.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0); }
    this.sea?.gain.setTargetAtTime((indoors ? 0.12 : 0.5) * look.sea, t, 0.4); this.pumps?.gain.setTargetAtTime(0.4 / (1 + ((this.hum ? Math.hypot(me.x - PUMPS.x, me.z - PUMPS.z) : 1e6) / (indoors ? 6 : 2.2)) ** 2), t, 0.3); this.breath?.gain.setTargetAtTime(hp > 0 && hp < 45 ? 0.35 : 0, t, 0.4);
    if ((this.horn -= dt) <= 0) { this.horn = 42 + Math.random() * 25; this.clip('fx_horn', 0.5, { x: -118, y: 40, z: -205 }, 0.3, 1, 130); }
    this.wet.gain.setTargetAtTime(indoors ? 0.85 : 0.07, t, 0.15);
    this.tension.gain.setTargetAtTime(fight ? 0.85 : 0, t, fight ? 0.6 : 2.5); if (!this.dead) this.hush.frequency.setTargetAtTime(hp < 40 ? 900 + hp * 45 : 20000, t, 0.12);
    if (fight && (this.beat -= dt) <= 0) { this.beat = 0.52; this.tone(64, 0.22, 0.32, null, 0, 'sine', 38); } if (hp > 0 && hp < 45 && (this.heart -= dt) <= 0) { this.heart = 0.75; this.tone(58, 0.11, 0.5, null, 0, 'sine', 40); this.tone(52, 0.12, 0.35, null, 0.17, 'sine', 38); }
  }
}
