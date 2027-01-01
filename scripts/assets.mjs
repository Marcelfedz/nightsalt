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
import * as dsp from './dsp.mjs';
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
async function pack(doc, to, { tex = 1024, ratio = 1, error = 0.004, most = Infinity } = {}) {
  const count = doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0); if (count * ratio > most) { ratio = most / count; error = Math.max(error, 0.035); }
  const steps = [dedup(), prune(), resample()];
  if (ratio < 1) steps.push(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }));
  steps.push(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [tex, tex], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...steps); await io.write(to, doc); console.log(size(to));
}
mkdirSync(OUT + 'tex', { recursive: true }); mkdirSync(OUT + 'snd', { recursive: true });

// Poly Haven models (CC0): [id, texture size, share of the triangles kept]
const props = [['service_pistol', 1024, 0.7], ['ammo_box', 512, 1], ['old_military_crate', 512, 0.6], ['wooden_military_crate', 512, 0.3], ['wooden_crate_02', 512, 1], ['barrel_03', 512, 1], ['metal_jerrycan_green', 512, 0.4], ['vintage_radio_transceiver', 512, 0.25], ['concrete_road_barrier_02', 512, 0.06], ['propane_tank', 512, 1],
  // the coast and what grows on it
  ['namaqualand_boulder_03', 1024, 0.006, 0.08], ['namaqualand_boulder_05', 1024, 0.006, 0.08], ['rock_07', 512, 0.025, 0.08], ['shrub_03', 512, 0.08, 0.5], ['shrub_02', 512, 0.03, 0.5], ['covered_car', 1024, 0.6], ['utility_box_02', 512, 0.6], ['painted_wooden_bench', 512, 1], ['rock_face_01', 1024, 0.12, 0.03], ['rock_face_02', 1024, 0.09, 0.03], ['namaqualand_cliff_02', 1024, 0.007, 0.08],
  // what fills the rooms
  ['old_bed_frame', 512, 0.06, 0.03], ['painted_wooden_nightstand', 256, 1], ['painted_wooden_chair_01', 256, 1], ['painted_wooden_table', 512, 1], ['painted_wooden_cabinet', 512, 1], ['painted_wooden_shelves', 256, 1], ['painted_wooden_stool', 256, 1], ['wall_clock', 256, 0.4], ['metal_office_desk', 512, 0.4], ['desk_lamp_arm_01', 256, 0.12, 0.02], ['drawer_cabinet', 512, 0.12, 0.02], ['metal_stool_02', 256, 0.4], ['binder_notebook', 256, 0.12, 0.02], ['clipboard', 256, 0.4], ['Television_01', 256, 1],
  ['steel_frame_shelves_01', 512, 0.8], ['worn_metal_rack', 256, 0.6], ['tool_cart', 512, 0.12, 0.02], ['metal_tool_chest', 256, 0.25, 0.02], ['metal_toolbox', 256, 0.2, 0.02], ['portable_generator', 256, 0.2, 0.02], ['power_box_01', 256, 0.2, 0.02], ['korean_fire_extinguisher_01', 256, 0.25, 0.02], ['hand_truck', 256, 0.25, 0.02], ['cardboard_box_01', 512, 0.12, 0.02], ['plastic_crate_02', 256, 0.6, 0.02], ['cement_bag', 256, 1], ['barrel_stove', 256, 0.3, 0.02], ['old_tyre', 256, 0.6],
  ['pot_enamel_01', 256, 0.2, 0.02], ['vintage_electric_kettle', 256, 0.15, 0.02], ['vintage_oil_lamp', 256, 0.4], ['hanging_picture_frame_01', 256, 0.5], ['wicker_basket_01', 256, 0.12, 0.03], ['wooden_bucket_01', 256, 0.5], ['sofa_02', 512, 0.8], ['wooden_ladder', 256, 0.4], ['lifebuoy', 256, 0.25, 0.02], ['life_jacket', 256, 0.4, 0.02], ['hanging_industrial_lamp', 256, 0.25, 0.02], ['wooden_bookshelf_worn', 512, 0.4], ['industrial_wall_lamp', 256, 0.6], ['plastic_bottle_gallon', 256, 0.12, 0.02]];
/** Seen many at a time. */
const LIGHT = { wooden_crate_02: 1100, wooden_military_crate: 1500, old_military_crate: 1500, barrel_03: 800, concrete_road_barrier_02: 1000, rock_face_01: 1300, rock_face_02: 1300, namaqualand_cliff_02: 1300 };
/** What fills the rooms: there are a hundred of them in view, so none may be heavy. */
const indoors = new Set(props.slice(props.findIndex(([id]) => id === 'old_bed_frame')).map(([id]) => id));
await pool(props, 3, async ([id, tex, ratio, error]) => {
  const to = `${OUT}${id}.glb`; if (existsSync(to) && !force) return;
  const g = (await files(id)).gltf['1k'].gltf, main = await get(g.url, `${id}/${id}.gltf`);
  await pool(Object.entries(g.include), 3, ([p, v]) => get(v.url, `${id}/${p}`));
  await pack(await io.read(main), to, { tex, ratio, error, most: indoors.has(id) ? 1300 : LIGHT[id] ?? Infinity });
});
// Poly Haven surfaces (CC0): colour, normal and packed occlusion/roughness/metal
/** Seen from very near all the time: twice the resolution. */
const SHARP = new Set(['gravel_floor_02', 'white_rough_plaster', 'concrete_wall_004']);
const surfaces = ['damp_sand', 'coast_sand_rocks_02', 'concrete_wall_004', 'concrete_floor_worn_001', 'worn_corrugated_iron', 'weathered_brown_planks', 'rusty_metal_02', 'plastered_wall_04', 'gravel_floor_02', 'rustic_stone_wall_02', 'snow_02', 'withered_grass', 'cliff_side', 'rocks_ground_01', 'clay_roof_tiles_02', 'white_rough_plaster', 'rough_plaster_broken', 'asphalt_02', 'plank_flooring_02'];
await pool(surfaces, 3, async (id) => {
  const f = await files(id);
  await pool([['Diffuse', 'c'], ['nor_gl', 'n'], ['arm', 'r']].filter(([, s]) => !(id === 'cliff_side' && s === 'r') && !(id === 'rocks_ground_01' && s !== 'c')), 3, async ([k, s]) => {
    const to = `${OUT}tex/${id}_${s}.webp`; if (existsSync(to) && !force) return;
    const big = SHARP.has(id) && s !== 'r'; await sharp(await get(f[k][big ? '2k' : '1k'].jpg.url, `${id}_${s}${big ? '_2k' : ''}.jpg`)).resize(s === 'r' ? 512 : big ? 2048 : 1024).webp({ quality: s === 'n' ? 88 : 80 }).toFile(to); console.log(size(to));
  });
});
// Cloth for the uniforms: only its brightness is used (CC0)
if (!existsSync(OUT + 'tex/linen.webp') || force) { const f = await files('rough_linen'); await sharp(await get(f.Diffuse['1k'].jpg.url, 'linen.jpg')).resize(512).greyscale().normalise().webp({ quality: 80 }).toFile(OUT + 'tex/linen.webp'); console.log(size(OUT + 'tex/linen.webp')); }
// Poly Haven sky (CC0): a small HDR for the light, a sharper picture to look at
for (const [id, name] of [['qwantani_dusk_2_puresky', 'sky'], ['qwantani_moonrise_puresky', 'night']]) {
  const f = await files(id), hdr = `${OUT}${name}.hdr`, picture = `${OUT}${name}.webp`; if (!existsSync(hdr) || force) { writeFileSync(hdr, readFileSync(await get(f.hdri['1k'].hdr.url, `${name}.hdr`))); console.log(size(hdr)); }
  if (!existsSync(picture) || force) { await sharp(await get(f.tonemapped.url, `${name}.jpg`), { limitInputPixels: false }).resize(4096).webp({ quality: 86 }).toFile(picture); console.log(size(picture)); }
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
if (!existsSync(OUT + 'smg.glb') || force) await pack(await io.read(await get(TIDE + 'models/djmaesen_smg45/smg45_weapon.glb', 'smg.glb')), OUT + 'smg.glb', { tex: 1024, ratio: 0.6 });
if (!existsSync(OUT + 'arms.glb') || force) await pack(await io.read(await get(TIDE + 'models/djmaesen_smg45/smg45_pistol_service_arms.glb', 'arms.glb')), OUT + 'arms.glb', { ratio: 0.8 });
if (!existsSync(OUT + 'rifle_arms.glb') || force) await pack(await io.read(await get(TIDE + 'models/djmaesen_smg45/smg45_rifle_arms.glb', 'rifle_arms.glb')), OUT + 'rifle_arms.glb', { ratio: 0.8 });
if (!existsSync(OUT + 'warden.glb') || force) { const d = await io.read(await get(TIDE + 'models/steel_tide_m4a1/steel_tide_m4a1.glb', 'm4.glb')); for (const n of d.getRoot().listNodes()) if (/^(SpareMagazine|Suppressor)/.test(n.getName())) n.dispose(); await pack(d, OUT + 'warden.glb'); }
{ const id = 'bolt_action_rifle_7_62', to = OUT + 'longshore.glb'; if (!existsSync(to) || force) { const g = (await files(id)).gltf['1k'].gltf, main = await get(g.url, `${id}/${id}.gltf`); await pool(Object.entries(g.include), 3, ([p, v]) => get(v.url, `${id}/${p}`)); const d = await io.read(main); for (const n of d.getRoot().listNodes()) if (/bolt_b$|bullet_54mm$/.test(n.getName())) n.dispose(); await pack(d, to, { ratio: 0.6 }); } }
if (!existsSync(OUT + 'mara.glb') || force) { // Mara herself (CC0), with only what the title and the landing need
  const d = await io.read(await get(TIDE + 'models/quaternius_female_operator/quaternius_female_operator.glb', 'female.glb')); for (const a of d.getRoot().listAnimations()) if (!['idle', 'ready_idle', 'walk'].includes(a.getName())) a.dispose(); await pack(d, OUT + 'mara.glb'); }
// Recordings of real firearms and footsteps (CC0)
const BANG = 'https://raw.githubusercontent.com/petroulacl/fps-asset-kit/main/sfx/firearm_sfx/Prepared%20SFX%20Library/';
const guns = { pistol: ['Walther%20PPQ', 'X_39P', 'X_31P', { tail: 0.95, body: 0.7 }], smg: ['Carl%20Gustav%20M45', 'G_31P', 'G_20P', { tail: 0.45, body: 0.55, seconds: 1.6 }], rifle: ['AR-15', 'D_32P', 'D_24P', { tail: 0.7, body: 0.6, seconds: 2.4 }], bolt: ['Tikka', 'W_29P', 'W_24P', { tail: 0.8, body: 0.8, seconds: 3 }] };
const absent = (names) => force || names.some((n) => !existsSync(`${OUT}snd/${n}.ogg`));
await pool(Object.entries(guns), 2, async ([k, [dir, near, far, how]]) => {
  if (!absent([1, 2, 3].map((n) => `${k}_${n}`).concat(`${k}_far`))) return;
  const [a, b] = await Promise.all([near, far].map(async (n) => dsp.decode(await get(`${BANG}${dir}/${n}.wav`, `${n}.wav`)))), A = dsp.onsets(a), B = dsp.onsets(b), s = how.seconds ?? 2, take = (x, t, l = s) => dsp.cut(x, t - 0.002, t + l);
  for (let n = 0; n < 3; n++) { const to = `${OUT}snd/${k}_${n + 1}.ogg`; dsp.encode(dsp.gunshot(take(a, A[n % A.length], 0.9), take(b, B[(n + 1) % B.length]), how), to); console.log(size(to)); }
  const to = `${OUT}snd/${k}_far.ogg`; dsp.encode(dsp.level(dsp.fade(dsp.low(take(b, B[0]), 3200), 0.001, s * 0.6), 0.9), to); console.log(size(to));
});
// Magazine out, magazine in, slide or bolt, cut from recordings of real handling (CC0, kept on GitHub by zuujis-cc0)
const HANDLING = 'https://raw.githubusercontent.com/zuujis-cc0/opengameart-sound-effect-9/HEAD/', cuts = { pistol_out: ['handgun-reload-sound-effect/reload.wav', 0.08, 0.42], pistol_in: ['handgun-reload-sound-effect/reload.wav', 0.52, 0.94], pistol_rack: ['handgun-reload-sound-effect/reload.wav', 0.98, 1.55], rifle_out: ['gun-reload-sounds/assaultriflereload1_0.wav', 0.05, 0.42], rifle_in: ['gun-reload-sounds/gunreload1.wav', 0.04, 0.4], rifle_rack: ['gun-reload-sounds/assaultriflereload1_0.wav', 1.0, 1.54], bolt_rack: ['gun-reload-sounds/shotguncock_0.wav', 0, 0.47] };
await pool(Object.entries(cuts), 3, async ([k, [f, from, end]]) => { if (!absent([k])) return; const to = `${OUT}snd/${k}.ogg`; dsp.encode(dsp.level(dsp.fade(dsp.cut(dsp.decode(await get(HANDLING + f, f.split('/').pop())), from, end), 0.002, 0.08), 0.85), to); console.log(size(to)); });
const ogg = (from, to) => { if (existsSync(to) && !force) return; const r = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', from, '-ac', '1', '-c:a', 'libvorbis', '-q:a', '4', to], { encoding: 'utf8' }); if (r.status) throw new Error(r.stderr); console.log(size(to)); };
const STEPS = 'https://raw.githubusercontent.com/petroulacl/fps-asset-kit/main/sfx/footsteps_flac/Fantozzi-';
await pool(['Sand', 'Stone'].flatMap((s) => ['L1', 'L2', 'R1', 'R2'].map((n) => [s, n])), 3, async ([s, n]) => ogg(await get(`${STEPS}${s}${n}.flac`, `${s}${n}.flac`), `${OUT}snd/${s.toLowerCase()}${n}.ogg`));
