/** Mission 2, Dead Air. Mara wants to call for help; Keeper wants the mast silent and dark. Somebody answers who should not exist. */
import { DECK, MAST, STAIRS } from './level2.ts';
import type { Line, Stage } from './script.ts';
export { silence } from './story1.ts';
export const title = 'Dead Air', when = '21:10', go = 'Climb the hill', lead = 'The harbour light is out and nobody knows <b>Mara Voss</b> is here. On the hill behind the salt works there is a transmitter. One call would be enough.';
export const stages: Stage[] = [
  { goal: 'Climb to the radio station', at: { x: 30, y: 3, z: -119 }, zone: [8, 84, -141, -118.6], stand: [30.25, -120.25], from: { x: 30, z: -101, yaw: 0 }, say: [
    ['Mara', 'There\u2019s a transmitter up there. I can call the mainland.', 3.2], ['Keeper', 'And they would hear you before anybody else did.', 3], ['Mara', 'Then I\u2019ll be quick.', 1.6], ['Keeper', 'The station has no power. The generator is in the concrete hut, halfway up.', 4]] },
  { goal: 'Start the generator', at: { x: 17.4, y: 3.1, z: -137.6 }, hold: { seconds: 2.2, text: 'Hold E to start the generator', reach: 2 }, stand: [17.75, -136.25], then: { event: 'power' }, from: { x: 30, z: -120.4, yaw: 0.9 }, say: [
    ['Keeper', 'Generator first. Then we need to talk about that red light on the mast.', 4]] },
  { goal: 'Call for help from the transmitter', at: { x: 30.6, y: 4.6, z: -163.6 }, hold: { seconds: 2.6, text: 'Hold E to transmit', reach: 2.1 }, stand: [30.75, -162.25], then: { event: 'call', wave: 'a', look: [34.6, -150] }, rests: [{ z: -145, from: { x: 46, z: -144.4, yaw: 0.4 } }], from: { x: 19.6, z: -134, yaw: 3.1 }, say: [
    ['Mara', 'Power\u2019s back.', 1.4], ['Keeper', 'Think, Mara. One call, and every one of them knows where you are.', 3.8]] },
  { goal: 'Hold the station while the radio charges', at: { x: 34.6, y: 5, z: -156 }, defend: { seconds: 75, waves: [[22, 'b'], [46, 'c']] }, stand: [33.75, -158.75], from: { x: 32.4, z: -161.4, yaw: 3.1 }, say: [
    ['Mara', 'Any station, any station. This is the salt island. We need help.', 4], ['Ferry', 'Station calling, say again. This is the ferry Merrow.', 3.4], ['Mara', 'It\u2019s fading. The batteries need time.', 2.4], ['Keeper', 'They heard you. They are coming up the hill.', 2.8]] },
  { goal: 'Answer the ferry', at: { x: 30.6, y: 4.6, z: -163.6 }, hold: { seconds: 1.4, text: 'Hold E to answer', reach: 2.1 }, stand: [30.75, -162.25], from: { x: 32.4, z: -161.4, yaw: 3.1 }, say: [
    ['Mara', 'It\u2019s charged.', 1.2]] },
  { goal: 'Climb the mast and put out the red light', at: { x: MAST.x - 1.6, y: 3.6 + DECK + 1.2, z: MAST.z + 2.5 }, hold: { seconds: 1.8, text: 'Hold E to cut the light', reach: 2.2 }, then: { event: 'lightOut' }, climb: STAIRS, stand: STAIRS[0], from: { x: 32.4, z: -161.4, yaw: 3.1 }, say: [
    ['Mara', 'Merrow, this is the island. Go ahead.', 2.4], ['Ferry', 'Island, Merrow. Two hundred aboard, and we pass you at dawn. Your harbour light is dark. Can you confirm?', 6.4], ['Mara', 'Merrow, listen to me, do not\u2026', 2], ['Ferry', 'You are breaking up, island. Say again?', 2.6], ['Keeper', 'That was them, Mara. They can sound like anybody. Do not answer it again.', 4.4], ['Mara', 'You said nobody sails tonight.', 2], ['Keeper', 'And nobody does. Put out that red light and get off the hill.', 3.6]] },
];
export const ending: Line[] = [['Mara', 'There are lights on the water. Far out.', 2.8], ['Keeper', 'Fishing boats.', 1.6], ['Mara', 'Two hundred aboard, she said.', 2.2], ['Keeper', 'Go down to the port, Mara. Crane nine. I will explain it there.', 4]];
export const spotted: Line[] = [['Keeper', 'So much for quick. Use the walls.', 2.4]];
