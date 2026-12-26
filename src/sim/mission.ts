/** Mission 1 as data: what to do, where, what is said on the radio, and where Mara wakes up after falling. */
export type Line = [who: 'Keeper' | 'Mara', text: string, seconds: number];
/** The file name of a line: its own words. */
export const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
export interface Stage { goal: string; at: { x: number; y: number; z: number }; hold?: { seconds: number; text: string; reach: number }; from: { x: number; z: number; yaw: number }; say: Line[] }
export const stages: Stage[] = [
  { goal: 'Cross the salt pans to the pump house', at: { x: -2, y: 1.4, z: 9 }, from: { x: -3, z: 57, yaw: 0 }, say: [
    ['Keeper', 'Mara? You reached the beach. Good. Stay low, they are all over the pans.', 4.2], ['Mara', 'Who is this?', 1.6], ['Keeper', 'They call me Keeper. I look after the lighthouse. Can you see it?', 3.8], ['Mara', 'Hard to miss.', 1.6], ['Keeper', 'Halden Grey took the island this morning. Get to the pump house. Quietly, if you can.', 5]] },
  { goal: 'Put out the harbour light', at: { x: -6.5, y: 1.3, z: -4.2 }, hold: { seconds: 1.6, text: 'Hold E to pull the breaker', reach: 1.9 }, from: { x: -2, z: 7.6, yaw: 0 }, say: [['Keeper', 'The harbour light runs off this building. Put it out, so they can\u2019t aim by it.', 4.6]] },
  { goal: 'Get through the yard to the service gate', at: { x: 4.4, y: 1.2, z: -68.9 }, hold: { seconds: 3.2, text: 'Hold E to crank the gate open', reach: 2 }, from: { x: 5.5, z: -1.5, yaw: 0 }, say: [
    ['Mara', 'Light\u2019s out.', 1.6], ['Keeper', 'Good. Every light you put out is one less for them.', 3.6], ['Mara', 'And for anyone at sea?', 2.2], ['Keeper', '\u2026Nobody sails tonight.', 2.6], ['Keeper', 'They noticed. The back door is open now. Go through the yard.', 3.8]] },
];
export const ending: Line[] = [['Keeper', 'That road climbs to the radio mast. There are more lights on the way.', 4.4], ['Mara', 'You want them all out?', 2.2], ['Keeper', 'All of them, Mara.', 2.6]];
export const spotted: Line[] = [['Keeper', 'They\u2019ve seen you. Get behind the salt.', 2.8]], atGate: Line[] = [['Keeper', 'The gate has a hand crank. It is loud, so make sure you\u2019re alone.', 4]];
/** Keeper, when she stops answering. */
export const silence: Line[] = [['Keeper', 'Mara? Mara, answer me.', 2.4], ['Keeper', 'Talk to me, Mara. Please.', 2.4], ['Keeper', 'No. Not here. Not yet.', 2.6]];
/** Places to wake up on the way through the yard, saved when nobody is fighting. */
export const YARD = [{ z: -27, from: { x: 1, z: -24, yaw: 0 } }, { z: -48, from: { x: -3.4, z: -44, yaw: 0 } }];
