/** The shape of the island around the place where the mission happens: sea to the south and the west, a village and hills to the east, the road inland to the north. Metres; the sea is at SEA. */
export const SEA = -0.42;
/** The part that is played on, kept flat. */
export const FLAT = { x0: -44.2, x1: 60, z0: -78, z1: 60.5 };
/** The radio hill: a flat shelf HILL metres up where the second mission happens, and the mast on it. */
export const HILL = 15, SHELF = { x0: 7, x1: 85, z0: -195.5, z1: -97 }, FAR_MAST = { x: 54, z: -168 };
/** Two more places cut into the island: the port, at the water's edge west of the hill, and the power station high up to the north. */
export const PORT = { x0: -86, x1: -14, z0: -192, z1: -100, h: 0 }, POWER = { x0: -6, x1: 72, z0: -306, z1: -222, h: 22 };
const SHELVES = [{ ...SHELF, h: HILL }, PORT, POWER];
/** Is this inside one of the flat places? `m` widens them. */
export const levelled = (x: number, z: number, m = 0) => [FLAT, ...SHELVES].some((s) => x > s.x0 - m && x < s.x1 + m && z > s.z0 - m && z < s.z1 + m);
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const rough = (x: number, z: number) => noise(x, z) * 0.55 + noise(x * 2.1 + 9, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 5) * 0.17;
const smooth = (a: number, b: number, t: number) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 along the quay of the port. */
const harbour = (z: number) => smooth(PORT.z0 - 12, PORT.z0 - 2, z) * (1 - smooth(PORT.z1 + 2, PORT.z1 + 12, z));
/** Crests: 1 along sharp lines, 0 between them. */
const ridge = (x: number, z: number) => (1 - Math.abs(2 * noise(x, z) - 1)) ** 2;
/** How far inland a point is, negative at sea. The shore wanders, but not where the player lands. */
export function inland(x: number, z: number) {
  const calm = Math.min(1, Math.max(0, (Math.abs(x + 3) - 26) / 30)), south = 63.1 + (rough(x / 26, 3) - 0.45) * 30 * calm + smooth(40, 190, x) * 34 - z, west = x - FLAT.x0 + 6 * smooth(46, 58, z) + (rough(7, z / 24) - 0.45) * 22 * smooth(46, 62, Math.abs(z)) - smooth(-90, -230, z) * 40, north = z + 390, east = 260 - x, port = harbour(z); return Math.min(south, west + (Math.max(west, x - PORT.x0 + 0.6) - west) * port, north, east);
}
export function land(x: number, z: number) {
  const d = inland(x, z), out = Math.max(FLAT.x0 - x, x - FLAT.x1, FLAT.z0 - z, z - FLAT.z1);
  const quay = 1 - smooth(44, 54, z), steep = 0.16 + (x < 0 && z > FLAT.z0 - 4 ? quay * 0.7 : 0) + harbour(z) * 0.7; let h = d < 0 ? Math.max(-7, SEA + d * steep - (steep - 0.16) * 2.4) : Math.min(0, SEA + d * 0.16); if (out <= 0) return -0.12; if (d > 0) {
    const e = smooth(FLAT.x1 + 6, 165, x) * 34, n = smooth(-76, -210, z) * 30, bank = smooth(0, 16, d), r = rough(x / 38, z / 38), s = rough(x / 9 + 4, z / 9); h = h * (1 - bank) + bank * ((e + n) * (0.45 + 0.9 * r) + s * 1.5 * smooth(0, 14, out)); const lip = smooth(2, 16, Math.max(-78 - z, x - FLAT.x1 - 2)); if (lip > 0) h = Math.max(h, lip * 1.6 * s * bank);
    // crags: sharp crests that grow with the height, and ledges as in rock laid down in layers
    const high = smooth(3, 22, h) * smooth(6, 40, out); h += high * (ridge(x / 47 + 3, z / 47) * 13 + ridge(x / 19, z / 19 + 8) * 5.5 + ridge(x / 7.5 + 2, z / 7.5) * 1.6 - 5); const step = 4.2, f = h / step - Math.floor(h / step), ledge = (Math.floor(h / step) + smooth(0.25, 0.75, f)) * step; h += (ledge - h) * 0.55 * high * smooth(0.35, 0.6, rough(x / 31 + 7, z / 31)); }
  for (const s of SHELVES) { const off = Math.max(s.x0 - x, x - s.x1, s.z0 - z, z - s.z1); if (off > 18 || (s === PORT && d < 0)) continue; const k = 1 - smooth(1, 15, off + (rough(x / 6, z / 6) - 0.5) * 5 * smooth(0.5, 5, off)); h += (s.h + (off < 0 ? -0.5 : -0.35 + rough(x / 3, z / 3) * 0.5 * smooth(0, 2, off)) - h) * k; }
  return h - 0.12 * (1 - smooth(0, 1.5, out));
}
