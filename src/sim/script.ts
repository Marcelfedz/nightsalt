/** How a mission is written down. */
import type { Way } from './build.ts';
export type Line = [who: 'Keeper' | 'Mara' | 'Ferry' | 'Halden', text: string, seconds: number];
/** The file name of a line: its own words. */
export const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export interface Stage {
  goal: string; at: { x: number; y: number; z: number };
  /** Finished by walking in, by holding E, or by staying alive for a while. */
  zone?: [x0: number, x1: number, z0: number, z1: number]; hold?: { seconds: number; text: string; reach: number; loud?: boolean }; /** Or when everything has been said. */ listen?: boolean; /** Or when these are down. */ clear?: string[]; defend?: { seconds: number; waves: [second: number, wave: string][] };
  /** Where to stand for it. The bot goes there. */
  stand: [x: number, z: number];
  /** What it sets off. */
  then?: { event?: 'lightOut' | 'gate' | 'power' | 'call' | 'crane' | 'stop' | 'blackout' | 'lamp'; open?: string[]; wave?: string; look?: [number, number] };
  /** Said once when she gets past this line, going north. */
  near?: { z: number; say: Line[] }; /** Places to wake up on the way, saved when nobody is fighting. */ rests?: { z: number; from: Way }[];
  /** No marker on the screen: she does not know the way either. */ blind?: boolean;
  /** Steps too high for routes: the bot climbs them point by point. */
  climb?: [number, number][];
   from: Way; say: Line[];
}
export interface Story { stages: Stage[]; ending: Line[]; spotted: Line[]; silence: Line[]; title: string; when: string; /** The title page: who and why, and the button. */ lead: string; go: string }
