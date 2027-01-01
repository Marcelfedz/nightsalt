/** Everything on top of the picture: title, pause, radio, objective, marker, prompts and the end card. */
import type { Event, Game } from './sim/game.ts';
import { MISSION } from './sim/map.ts';
import { go, lead, slug, STORIES, title, when } from './sim/mission.ts';
import { SPOKEN } from './sim/spoken.ts';
import { GUNS, SLOTS, type GunId, type Weapon } from './sim/weapon.ts';
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
export interface Settings { look: number; volume: number; invert: boolean; air: boolean; best: number; best2: number; /** best time of each mission */ times: number[]; /** the guns she had at the end of the first mission */ kit: Weapon['guns'] | null }
const KEY = 'nightsalt.v1'; export const settings: Settings = { look: 1, volume: 0.8, invert: false, air: true, best: 0, best2: 0, times: [], kit: null };
try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* a broken save is not worth a crash */ }
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private windows may refuse */ } };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export type Screen = 'title' | 'game' | 'pause' | 'down' | 'end';
export class Ui {
  screen: Screen = 'title'; private radio = $('#radio'); private goal = $('#goal'); private charge = $('#charge'); private mark = $('#mark'); private prompt = $('#prompt'); private note = $('#note'); private health = $('#health'); private hp = -1; private timers = new Map<HTMLElement, number>();
  constructor(act: { play: () => void; resume: () => void; again: () => void; volume: () => void }) {
    $('#lead').innerHTML = lead; $('#go').textContent = go; $('.when').textContent = `Salt island, ${when}`; $('#which').textContent = `Mission ${MISSION}`; $('#end h2').textContent = title;
    if (MISSION === 4) $('.keys').insertAdjacentHTML('beforeend', '<div><dt>F</dt><dd>Lamp on and off, once you have it</dd></div>');
    $('#missions').innerHTML = STORIES.map((s, n) => n + 1 === MISSION ? `<b aria-current="page">${n + 1}. ${s.title}</b>` : `<a href="?mission=${n + 1}">${n + 1}. ${s.title}</a>`).join('');
    const next = STORIES[MISSION]; $('#onward').hidden = !next; $('#replay').classList.toggle('quiet', !!next); $('#after').textContent = next ? `Next: ${next.title}.` : 'Next: Relight, the beacons on the coast. Not built yet.'; $('#onward').addEventListener('click', () => { location.search = `?mission=${MISSION + 1}`; });
    $('#go').addEventListener('click', act.play); $('#resume').addEventListener('click', act.resume); $('#restart').addEventListener('click', act.again); $('#replay').addEventListener('click', act.again); $('#rise').addEventListener('click', act.resume);
    const look = $<HTMLInputElement>('#look'), volume = $<HTMLInputElement>('#volume'), invert = $<HTMLInputElement>('#invert'); look.value = String(settings.look); volume.value = String(settings.volume); invert.checked = settings.invert;
    look.addEventListener('input', () => { settings.look = +look.value; store(); }); volume.addEventListener('input', () => { settings.volume = +volume.value; store(); act.volume(); }); invert.addEventListener('change', () => { settings.invert = invert.checked; store(); }); const air = $<HTMLInputElement>('#air'); air.checked = settings.air; air.addEventListener('change', () => { settings.air = air.checked; store(); }); this.show('title');
  }
  show(s: Screen) { this.screen = s; document.body.dataset.screen = s; for (const n of ['title', 'pause', 'down', 'end']) $(`#${n}`).hidden = n !== s; $('#hud').hidden = s !== 'game'; const f = $(`#${s} button:not([hidden])`); if (s !== 'game') f?.focus(); }
  private flash(e: HTMLElement, s: number) { e.classList.add('on'); clearTimeout(this.timers.get(e)); this.timers.set(e, window.setTimeout(() => e.classList.remove('on'), s * 1000)); }
  clear() { for (const e of [this.radio, this.goal, this.note]) e.classList.remove('on'); }
  tell(e: Event) {
    if (e.t === 'radio') { this.radio.dataset.who = e.line[0]; this.radio.querySelector('b')!.textContent = e.line[0]; this.radio.querySelector('span')!.textContent = e.line[1]; this.flash(this.radio, (SPOKEN[slug(e.line[1])] ?? e.line[2]) + 0.25); }
    if (e.t === 'goal') { this.goal.textContent = e.text; this.flash(this.goal, 7); } if (e.t === 'checkpoint') { this.note.textContent = 'Checkpoint'; this.flash(this.note, 1.8); } if (e.t === 'pickup' && e.n) { this.note.textContent = 'Ammunition'; this.flash(this.note, 1.4); }
  }
  private slots: HTMLElement[] = []; private seen = '';
  /** The bag: one place per gun, with its picture. */
  bag(pictures: Record<GunId, string>) { $('#bag ol').innerHTML = SLOTS.map((id, n) => `<li><kbd>${n + 1}</kbd><img src="${pictures[id]}" alt=""><h3>${GUNS[id].name}</h3><p class="kind">${GUNS[id].kind}</p><dl>${([['Damage', GUNS[id].body / 115], ['Speed', Math.min(1, 0.1 / GUNS[id].gap)], ['Aim', 1 - GUNS[id].aimed / 0.0065]] as const).map(([k, v]) => `<div><dt>${k}</dt><dd style="--v:${Math.max(0.06, v).toFixed(2)}"></dd></div>`).join('')}</dl><p class="rounds"></p></li>`).join(''); this.slots = [...document.querySelectorAll<HTMLElement>('#bag li')]; $('#belt').innerHTML = SLOTS.map((id, n) => `<li><kbd>${n + 1}</kbd><img src="${pictures[id]}" alt="${GUNS[id].name}"></li>`).join(''); }
  arms(game: Game, open: boolean) {
    $('#bag').hidden = !open; const w = game.weapon, key = JSON.stringify([w.guns, w.next ?? w.now]); if (key === this.seen) return; this.seen = key; const belt = [...document.querySelectorAll<HTMLElement>('#belt li')];
    SLOTS.forEach((id, n) => { const g = w.guns[id], on = (w.next ?? w.now) === id; for (const e of [this.slots[n], belt[n]]) { e.classList.toggle('none', !g); e.classList.toggle('on', on); } this.slots[n].querySelector('.rounds')!.textContent = g ? `${g.mag} loaded, ${g.reserve} spare` : 'Not found yet'; });
  }
  /** `at` is the objective on screen: 0..1 from the left and top, `front` false when it is behind. */
  update(game: Game, at: { x: number; y: number; front: boolean; far: number } | null) {
    // health: the pale part behind the bar stays a moment, so a hit shows how much it took
    const p = game.player, hp = Math.ceil(p.hp); if (hp !== this.hp) { this.hp = hp; this.health.style.setProperty('--hp', String(p.hp / 100)); this.health.firstElementChild!.textContent = String(hp); this.health.ariaValueNow = String(hp); this.health.classList.toggle('low', hp <= 35); } this.health.classList.toggle('healing', hp < 100 && hp > 0 && game.time - p.hurtAt > 4.5);
    const w = game.objective?.defend; this.charge.hidden = !w; if (w) { const k = 1 - game.siege / w.seconds; this.charge.style.setProperty('--k', String(k)); const t = `Radio ${Math.floor(k * 100)}%`; if (this.charge.firstElementChild!.textContent !== t) this.charge.firstElementChild!.textContent = t; }
    const o = game.objective, use = !!o?.hold && game.canUse && game.player.hp > 0, near = use ? null : game.nearGun; this.prompt.hidden = !use && !near; if (near) { this.prompt.querySelector('span')!.textContent = `Press E to take the ${GUNS[near.gun].name}`; this.prompt.style.setProperty('--k', '0'); } if (use) { this.prompt.querySelector('span')!.textContent = o!.hold!.text; this.prompt.style.setProperty('--k', String(Math.min(1, game.hold / o!.hold!.seconds))); }
    this.mark.hidden = !at || use; this.mark.style.opacity = String(1 - 0.75 * game.player.aim); if (at) { let { x, y } = at; if (!at.front) { x = x < 0.5 ? 0.96 : 0.04; y = 0.55; } this.mark.style.translate = `${Math.max(0.04, Math.min(0.96, x)) * innerWidth}px ${Math.max(0.1, Math.min(0.82, y)) * innerHeight}px`; const t = `${Math.round(at.far)} m`; if (this.mark.dataset.t !== t) { this.mark.dataset.t = t; this.mark.querySelector('span')!.textContent = t; } }
  }
  end(game: Game) {
    const s = game.stats, key = MISSION - 1, old = settings.times[key] || (MISSION === 1 ? settings.best : MISSION === 2 ? settings.best2 : 0), best = old && old < game.time ? old : game.time; settings.times[key] = best; settings.kit = structuredClone(game.weapon.guns); store();
    $('#stats').innerHTML = ([['Time', clock(game.time)], ['Best time', clock(best)], ['Accuracy', s.shots ? `${Math.round(s.hits / s.shots * 100)}%` : 'No shots fired'], ['Head shots', s.heads], ['Guards down', s.kills], ['Times spotted', s.seen], ['Falls', s.falls]] as [string, string | number][]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''); this.show('end');
  }
}
