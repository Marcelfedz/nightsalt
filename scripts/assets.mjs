#!/usr/bin/env node
/**
 * Rebuilds public/assets from the original downloads (kept in .cache). Sources and licences: CREDITS.md
 *   node scripts/assets.mjs            everything that is missing
 *   node scripts/assets.mjs --force    everything again
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, join, meshopt, palette, prune, resample, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const force = process.argv.includes('--force'), OUT = 'public/assets/', CACHE = '.cache/dl/';
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const get = async (url, to) => {
  to = CACHE + to; if (existsSync(to) && statSync(to).size) return to; mkdirSync(dirname(to), { recursive: true });
  for (let i = 0; ; i++) try { const r = await fetch(url, { headers: { 'user-agent': 'game-asset-script' }, signal: AbortSignal.timeout(90000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); writeFileSync(to, Buffer.from(await r.arrayBuffer())); return to; } catch (e) { if (i > 2) throw e; }
};
const files = async (id) => JSON.parse(readFileSync(await get(`https://api.polyhaven.com/files/${id}`, `${id}.json`), 'utf8'));
const pool = async (list, n, fn) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); };
const size = (f) => `${f.replace(OUT, '')} ${(statSync(f).size / 1024).toFixed(0)} KB`;
async function pack(doc, to, { tex = 1024, ratio = 1 } = {}) {
  const steps = [dedup(), prune(), resample()];
  if (ratio < 1) steps.push(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.004 }));
  steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...steps); await io.write(to, doc); console.log(size(to));
}
mkdirSync(OUT + 'tex', { recursive: true }); mkdirSync(OUT + 'snd', { recursive: true });

// Poly Haven models (CC0): [id, texture size, share of the triangles kept]
const props = [['service_pistol', 1024, 0.7], ['ammo_box', 512, 1], ['old_military_crate', 512, 0.6], ['wooden_military_crate', 512, 0.3], ['wooden_crate_02', 512, 1], ['barrel_03', 512, 1], ['metal_jerrycan_green', 512, 0.4], ['vintage_radio_transceiver', 512, 0.25], ['concrete_road_barrier_02', 512, 0.06], ['propane_tank', 512, 1]];
await pool(props, 3, async ([id, tex, ratio]) => {
  const to = `${OUT}${id}.glb`; if (existsSync(to) && !force) return;
  const g = (await files(id)).gltf['1k'].gltf, main = await get(g.url, `${id}/${id}.gltf`);
  await pool(Object.entries(g.include), 3, ([p, v]) => get(v.url, `${id}/${p}`));
  await pack(await io.read(main), to, { tex, ratio });
});
// Poly Haven surfaces (CC0): colour, normal and packed occlusion/roughness/metal
const surfaces = ['damp_sand', 'coast_sand_rocks_02', 'concrete_wall_004', 'concrete_floor_worn_001', 'worn_corrugated_iron', 'weathered_brown_planks', 'rusty_metal_02', 'plastered_wall_04', 'gravel_floor_02', 'rustic_stone_wall_02'];
await pool(surfaces, 3, async (id) => {
  const f = await files(id);
  await pool([['Diffuse', 'c'], ['nor_gl', 'n'], ['arm', 'r']], 3, async ([k, s]) => {
    const to = `${OUT}tex/${id}_${s}.webp`; if (existsSync(to) && !force) return;
    await sharp(await get(f[k]['1k'].jpg.url, `${id}_${s}.jpg`)).resize(s === 'c' ? 1024 : 512).webp({ quality: 80 }).toFile(to); console.log(size(to));
  });
});
// Poly Haven sky (CC0): a small HDR for the light, a sharper picture to look at
{
  const f = await files('qwantani_dusk_2_puresky');
  if (!existsSync(OUT + 'sky.hdr') || force) { writeFileSync(OUT + 'sky.hdr', readFileSync(await get(f.hdri['1k'].hdr.url, 'sky.hdr'))); console.log(size(OUT + 'sky.hdr')); }
  if (!existsSync(OUT + 'sky.webp') || force) { await sharp(await get(f.tonemapped.url, 'sky.jpg'), { limitInputPixels: false }).resize(4096).webp({ quality: 86 }).toFile(OUT + 'sky.webp'); console.log(size(OUT + 'sky.webp')); }
}
// Soldier and first-person arms (CC BY 4.0), as adapted by Operation Steel Tide
const TIDE = 'https://raw.githubusercontent.com/AetherRadar/operation-steel-tide/main/assets/';
const KEEP = new Set(['aim_crouch_idle', 'aim_idle', 'aim_run', 'aim_walk', 'death', 'hit', 'idle', 'ready_idle', 'ready_run', 'ready_walk', 'reload', 'walk']);
if (!existsSync(OUT + 'soldier.glb') || force) {
  const d = await io.read(await get(TIDE + 'models/bamen_military_soldier/bamen_military_soldier_animated.glb', 'soldier.glb'));
  for (const a of d.getRoot().listAnimations()) if (!KEEP.has(a.getName())) a.dispose();
  await d.transform(palette({ min: 2 }), join({ keepNamed: false })); // eleven plain materials become one
  await pack(d, OUT + 'soldier.glb');
}
if (!existsSync(OUT + 'smg.glb') || force) await pack(await io.read(await get(TIDE + 'models/djmaesen_smg45/smg45_weapon.glb', 'smg.glb')), OUT + 'smg.glb', { tex: 512, ratio: 0.3 });
if (!existsSync(OUT + 'arms.glb') || force) await pack(await io.read(await get(TIDE + 'models/djmaesen_smg45/smg45_pistol_service_arms.glb', 'arms.glb')), OUT + 'arms.glb', { ratio: 0.8 });
// Recordings of real firearms and footsteps (CC0)
const sounds = { shot: 'p226/p226_player_near', shot_far: 'p226/p226_enemy_distant', smg: 'mp5a5/mp5a5_world', smg_far: 'mp5a5/mp5a5_enemy_distant' };
const ogg = (from, to) => { if (existsSync(to) && !force) return; const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', from, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', to], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); console.log(size(to)); };
await pool(Object.entries(sounds), 3, async ([k, p]) => ogg(await get(`${TIDE}audio/weapons/${p}.wav`, `${k}.wav`), `${OUT}snd/${k}.ogg`));
const STEPS = 'https://raw.githubusercontent.com/petroulacl/fps-asset-kit/main/sfx/footsteps_flac/Fantozzi-';
await pool(['Sand', 'Stone'].flatMap((s) => ['L1', 'L2', 'R1', 'R2'].map((n) => [s, n])), 3, async ([s, n]) => ogg(await get(`${STEPS}${s}${n}.flac`, `${s}${n}.flac`), `${OUT}snd/${s.toLowerCase()}${n}.ogg`));
