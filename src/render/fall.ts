/** Mara's last seconds, seen from her eyes: the jolt, the knees, the side of the face on the ground, and the lids closing. Times in real seconds. */
export const FALL = 5.2;
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, part = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export interface Pose { /** Height of the eyes above the ground. */ height: number; roll: number; pitch: number; /** How far the view has turned towards whoever fired, 0 to 1. */ turn: number; /** 0 sees well, 1 sees nothing. */ blur: number; grey: number; lids: number; /** Speed of the world. */ pace: number; hands: number }
export function fallPose(t: number, from: number, side = 1): Pose {
  const knees = ease(part(t, 0.12, 0.8)), down = part(t, 0.95, 1.5) ** 2, bounce = t > 1.5 ? Math.exp(-(t - 1.5) * 7) * Math.abs(Math.sin((t - 1.5) * 15)) * 0.09 : 0, on = down >= 1 ? 1 : down;
  const blink = Math.max(ease(part(t, 2.5, 2.75)) * (1 - ease(part(t, 2.85, 3.2))) * 0.82, ease(part(t, 3.9, 5)));
  return { height: from + (0.92 - from) * knees + (0.17 - 0.92) * on + bounce, roll: side * (0.13 * ease(part(t, 0, 0.3)) + 0.12 * knees + 1.12 * on - bounce * 0.8), pitch: -0.2 * Math.sin(Math.PI * part(t, 0, 0.35)) - 0.24 * knees * (1 - on) + 0.05 * on, turn: ease(part(t, 0.25, 1.6)), blur: 0.35 * (1 - part(t, 0, 0.4)) + 0.5 * ease(part(t, 1.45, 1.6)) * (1 - 0.75 * ease(part(t, 1.7, 2.4))) + 0.8 * ease(part(t, 3.4, 5)), grey: ease(part(t, 0.3, 3.2)) * 0.9, lids: blink, pace: t < 1.7 ? 0.38 : 0.7, hands: ease(part(t, 0.1, 0.6)) };
}
