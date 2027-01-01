#!/usr/bin/env node
/**
 * Records the voices and effects that are missing in public/assets/voice, with ElevenLabs, and writes how long each line lasts.
 *   ELEVENLABS_API_KEY=... node scripts/voices.mjs [--check]     --check also transcribes every voice and compares it with the script
 * Originals are kept in .cache/voice, so changing a filter costs nothing.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import * as dsp from './dsp.mjs';
import { everyLine, slug } from '../src/sim/mission.ts';
const KEY = process.env.ELEVENLABS_API_KEY, OUT = 'public/assets/voice/', RAW = '.cache/voice/', API = 'https://api.elevenlabs.io/v1/'; mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true });
const VOICE = { Keeper: 'JBFqnCBsd6RMkjVDRZzb', Mara: 'EXAVITQu4vr4xnSDxMaL', Ferry: 'pFZP5JQG7iQjIQuC4Bku', a: 'N2lVS1w4EtoT3dr4eOWO', b: 'SOYHLrjzK2X1ezoPC6cr', c: 'pNInz6obpgDQGcFmaJgB' };
/** How each line is acted. Keeper is warm and patient, and only slips once. */
const ACT = { 'the-log-ten-past-six-lighthouse-asks-for-all-lights-out-toni': '[reading aloud, slowly realising]', 'they-landed-at-seven-keeper': '[quiet, cold]', 'i-had-seen-their-boats-i-was-afraid': '[a pause, then ashamed]', 'you-never-told-me-that': '[flat, suspicious]', 'he-s-down-now-talk': '[out of breath, firm]', 'that-is-not-an-explanation': '[angry, held back]', 'it-is-the-only-one-that-keeps-you-alive-tonight': '[soft, a little threatening]', 'that-was-them-mara-they-can-sound-like-anybody-do-not-answer-': '[firm, too quick, over a radio]', 'you-said-nobody-sails-tonight': '[quiet, not convinced]', 'fishing-boats': '[after a pause, light]', 'merrow-listen-to-me-do-not': '[urgent, cut off]', 'they-heard-you-they-are-coming-up-the-hill': '[tense]', 'any-station-any-station-this-is-the-salt-island-we-need-help': '[clear, into a microphone]',  'nobody-sails-tonight': '[hesitates, then flat]', 'all-of-them-mara': '[soft, final]', 'they-ve-seen-you-get-behind-the-salt': '[urgent]', 'and-for-anyone-at-sea': '[doubtful]', 'you-want-them-all-out': '[suspicious]', 'mara-mara-answer-me': '[worried, over a radio]', 'talk-to-me-mara-please': '[pleading, over a radio]', 'no-not-here-not-yet': '[quiet, bitter, over a radio]', 'who-is-this': '[wary, whispering]', 'hard-to-miss': '[dry]', 'light-s-out': '[breathing hard]' };
const jobs = everyLine.map(([who, text]) => ({ id: slug(text), who, text, act: ACT[slug(text)] ?? (who === 'Ferry' ? '[professional ship officer on a bad radio]' : who === 'Keeper' ? '[warm, calm, over a radio]' : '[low voice]') }));
const BARKS = { spotted1: ['Contact! She\u2019s right there!', '[shouting]'], spotted2: ['I see her! Open fire!', '[shouting]'], heard1: ['What was that?', '[tense]'], heard2: ['Hold on. I heard something.', '[tense, low]'], lost1: ['I lost her. Keep looking.', '[frustrated]'], reload1: ['Reloading! Cover me!', '[shouting]'], push1: ['Moving up!', '[shouting]'], down1: ['Man down! Man down!', '[shouting, alarmed]'] };
for (const v of ['a', 'b', 'c']) for (const [k, [text, act]] of Object.entries(BARKS)) jobs.push({ id: `${v}_${k}`, who: v, text, act });
const EFFECTS = {
  glass1: ['a house window pane shattered by a bullet, sharp crack and shards falling on a hard floor', 1.8, 0.6], glass2: ['old window glass smashing suddenly, bright shards raining on concrete, close', 1.8, 0.6],
  sea: ['calm sea at dusk, small waves lapping on a sandy shore, light wind, a few distant seagulls, one far buoy bell, no music, seamless ambience', 22, 0.35, true], pumps: ['inside an old pump house, two large industrial water pumps humming steadily, faint dripping water, seamless ambience', 14, 0.4, true],
  horn: ['a single deep lighthouse foghorn far away across the water, long echo', 6, 0.5], gate: ['heavy steel sliding gate opening slowly, metal grinding on rails, ends with a loud clang', 4.5, 0.5], breaker: ['heavy industrial breaker switch pulled down, loud clunk, electric hum dies away', 2.5, 0.5], crank: ['one turn of a rusty hand crank, metal ratchet clicks and creaks', 1, 0.5], fall: ['a soldier in heavy gear collapses on gravel, body fall and equipment clatter, no voice', 1.4, 0.5],
  gundrop: ['a pistol dropped on wet gravel, metal clatter, one bounce, close, dry', 1, 0.5], lastbreath: ['a wounded female soldier exhales her last weak breath, very close, dry, no music', 2.2, 0.5], ringing: ['tinnitus after an explosion, high pitched ringing in the ears fading out, muffled, no music', 5, 0.5],
  hurt1: ['a short female grunt of pain, soldier hit, close, dry, no music', 0.7, 0.5], hurt2: ['a short sharp female gasp of pain, close, dry, no music', 0.7, 0.5], hurt3: ['a female soldier groans in pain through her teeth, short, close, dry', 0.8, 0.5], breath: ['a female soldier breathing heavily, exhausted and wounded, close, dry, no music', 4, 0.5, true],
};
async function call(path, body, to) {
  if (existsSync(to) && statSync(to).size) return true; if (!KEY) { console.log('no key, skipped', to); return false; }
  for (let n = 0; ; n++) { const r = await fetch(API + path, { method: 'POST', headers: { 'xi-api-key': KEY, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) }); if (r.ok) { writeFileSync(to, Buffer.from(await r.arrayBuffer())); return true; } const t = (await r.text()).slice(0, 200); if (n > 3 || ![409, 429, 500, 503].includes(r.status)) throw new Error(`${r.status} ${t}`); await new Promise((ok) => setTimeout(ok, 1500 * (n + 1))); }
}
const pool = async (list, n, fn) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); };
/** Cuts the silence at both ends. */
const trim = (a, floor = 0.012) => { const n = a[0].length; let i = 0, j = n - 1; while (i < n && Math.abs(a[0][i]) < floor) i++; while (j > i && Math.abs(a[0][j]) < floor) j--; return dsp.cut(a, i / dsp.RATE - 0.02, j / dsp.RATE + 0.09); };
const band = (a, lo, hi, k) => dsp.level(dsp.drive(dsp.low(dsp.low(dsp.high(dsp.high(dsp.level(a, 0.9), lo), lo), hi), hi), k), 0.85), hiss = (a, g) => a.map((c) => c.map((v) => v + (Math.random() - 0.5) * g));
const spoken = {};
await pool(jobs, 3, async (j) => {
  const raw = `${RAW}${j.id}.mp3`; if (!await call(`text-to-speech/${VOICE[j.who]}?output_format=mp3_44100_128`, { text: `${j.act} ${j.text}`, model_id: 'eleven_v4' }, raw)) return; let a = trim(dsp.decode(raw));
  a = j.who === 'Ferry' ? hiss(band(a, 480, 2300, 3.4), 0.07) : j.who === 'Keeper' ? hiss(band(a, 330, 3100, 2.6), 0.018) : j.who === 'Mara' ? dsp.level(dsp.high(a, 90), 0.85) : band(a, 260, 4300, 1.7); dsp.encode(dsp.fade(a, 0.004, 0.05), `${OUT}${j.id}.ogg`, 3); if (j.who.length > 1) spoken[j.id] = +(a[0].length / dsp.RATE).toFixed(2);
});
await pool(Object.entries(EFFECTS), 3, async ([k, [text, seconds, influence, loop]]) => {
  const raw = `${RAW}fx_${k}.mp3`; if (!await call('sound-generation', { text, duration_seconds: seconds, prompt_influence: influence, ...(loop ? { loop: true } : {}) }, raw)) return; let a = dsp.decode(raw); if (!loop) a = dsp.fade(trim(a, 0.006), 0.002, 0.12); dsp.encode(dsp.level(a, 0.85), `${OUT}fx_${k}.ogg`, loop ? 4 : 5);
});
writeFileSync('src/sim/spoken.ts', `/** Written by scripts/voices.mjs: how long each line lasts, in seconds. */\nexport const SPOKEN: Record<string, number> = ${JSON.stringify(Object.fromEntries(Object.entries(spoken).sort()), null, 2)};\n`);
console.log(`${jobs.length} lines, ${jobs.reduce((n, j) => n + j.text.length, 0)} characters, ${Object.keys(EFFECTS).length} effects`);
if (process.argv.includes('--check')) await pool(jobs, 3, async (j) => { const f = new FormData(); f.append('model_id', 'scribe_v1'); f.append('language_code', 'en'); f.append('tag_audio_events', 'false'); f.append('file', new Blob([readFileSync(`${OUT}${j.id}.ogg`)]), 'a.ogg'); const r = await fetch(`${API}speech-to-text`, { method: 'POST', headers: { 'xi-api-key': KEY }, body: f, signal: AbortSignal.timeout(90000) }), t = r.ok ? (await r.json()).text : `error ${r.status}`, plain = (s) => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim(); if (plain(t) !== plain(j.text)) console.log(`? ${j.id}: "${t}"`); });
