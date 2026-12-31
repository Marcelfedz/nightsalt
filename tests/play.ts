import type { Bot } from '../src/sim/bot.ts';
import { Game, type Event } from '../src/sim/game.ts';
import { ammo } from '../src/sim/map.ts';
import { ground } from '../src/sim/space.ts';
/** Plays until it wins, coming back after each fall; `hit` watches the events. */
export function play(seed: number, bot: Bot, limit = 420, hit?: (e: Event, g: Game) => void, immortal = false, each?: (g: Game) => void) {
  const g = new Game(undefined, seed); let climbing = -1;
  while (!g.won && g.time < limit) {
    const o = g.objective!, p = g.player, [x, z] = o.stand, away = Math.hypot(x - p.x, z - p.z), few = g.weapon.total < 14;
    const box = few && climbing < 0 ? ammo.filter((_, k) => !g.taken.has(k)).map(([x, , z]) => ({ x, z, d: Math.hypot(x - p.x, z - p.z) })).filter((b) => b.d < 34 && (b.z > 9 ? 0 : b.z > -5 ? 1 : 2) === (p.z > 9 ? 0 : p.z > -5 ? 1 : 2)).sort((a, b) => a.d - b.d)[0] : null;
    if (climbing === g.stage && p.ground && bot.trail.length < (o.climb?.length ?? 0) - 1 && p.y < ground(x, z) + 0.3) { if (process.env.VERBOSE) console.log('fell off the stairs at', p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1)); bot.trail = []; climbing = -1; } // back to the foot of the stairs
    if (box) bot.go(box.x, box.z); else bot.go(x, z); if (o.climb && climbing !== g.stage && away < 0.9 && !box) { climbing = g.stage; bot.trail = o.climb.map(([x, z]) => ({ x, z })); }
    bot.use = !!o.hold && !box; const i = bot.input(g), near = bot.trail.length === 1 ? Math.hypot(o.at.x - p.x, o.at.z - p.z) < 2 : bot.use && away < 0.6; if (near && !i.fire && !i.aim) { const want = Math.atan2(-(o.at.x - p.x), -(o.at.z - p.z)), d = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw)); i.yaw = -Math.max(-0.1, Math.min(0.1, d)); }
    if (immortal) g.player.hp = 100; g.step(i); each?.(g); for (const e of g.take()) hit?.(e, g); if (g.player.hp <= 0) { g.retry(); bot.trail = []; climbing = -1; }
  }
  return g;
}
