/** Mission 4, Blackout. One switch, and the man who has been guiding her all night forgets that the control room has a radio. */
import { LAMP } from './level4.ts';
import type { Line, Stage } from './script.ts';
export const title = 'Blackout', when = '23:50', go = 'Go in', lead = 'One last switch, says Keeper, and the whole island will be blind. <b>Mara Voss</b> has put out every light he asked for. Clouds are coming in, and she still has no answer.';
export const stages: Stage[] = [
  { goal: 'Get into the turbine hall', at: { x: 10, y: 1.6, z: -252.4 }, zone: [4.4, 33.6, -283.6, -253.4], stand: [10.25, -255.25], from: { x: 6, z: -224.6, yaw: 0 }, say: [
    ['Keeper', 'This is the last one, Mara. Stop the turbines, then pull the main breaker.', 4.4], ['Mara', 'And then you tell me who asked for the dark at ten past six.', 3.4], ['Keeper', 'Then you will understand everything.', 2.4]] },
  { goal: 'Stop the turbines', at: { x: 19.4, y: 1.3, z: -283.2 }, hold: { seconds: 2.4, text: 'Hold E to close the steam', reach: 2 }, then: { event: 'stop' }, stand: [19.25, -282.25], rests: [{ z: -262, from: { x: 8.6, z: -264, yaw: 0 } }], from: { x: 10, z: -254.6, yaw: 0 }, say: [
    ['Keeper', 'The valve is at the far end, between the two machines and the back wall.', 4]] },
  { goal: 'Pull the main breaker in the control room', at: { x: 11.6, y: 1.3, z: -295.3 }, hold: { seconds: 2, text: 'Hold E to pull the breaker', reach: 2 }, then: { event: 'blackout' }, stand: [11.75, -294.25], from: { x: 17, z: -281.4, yaw: 1.2 }, say: [
    ['Mara', 'They\u2019re slowing down.', 1.6], ['Keeper', 'The breaker. Through the door behind you.', 2.6]] },
  { goal: 'Listen', at: { x: 11.3, y: 1, z: -290.4 }, listen: true, stand: [11.75, -292.25], from: { x: 12, z: -293.4, yaw: 3.1 }, say: [
    ['Halden', 'Lighthouse, this is Grey Two. The island is dark. Every light but yours.', 4.6], ['Keeper', 'Good. Mine goes out at dawn, when they are too close to turn.', 4.2], ['Halden', 'And the witness?', 1.4], ['Keeper', 'Goes down with the ferry, like the rest. Nobody will look for one among two hundred.', 5], ['Mara', 'It\u2019s you, Keeper.', 1.6], ['Keeper', '\u2026Mara. Of course. There is a radio in that room.', 3.4], ['Mara', 'There was never anybody to hide from.', 2.4], ['Keeper', 'Only me. And you have been so useful. Grey Two, she is in the control room. Find her.', 5.4]] },
  { goal: 'Find a lamp in the store next door', at: { x: LAMP.x, y: LAMP.y + 0.3, z: LAMP.z }, hold: { seconds: 0.4, text: 'Hold E to take the lamp', reach: 1.9 }, then: { event: 'lamp', wave: 'hunt', look: [14, -290] }, stand: [30.25, -293.75], from: { x: 12, z: -293.4, yaw: 3.1 }, say: [
    ['Mara', 'I can\u2019t see a thing. There has to be a lamp.', 2.6]] },
  { goal: 'Get out to the east. F turns the lamp on and off', at: { x: 62, y: 1, z: -238 }, blind: true, zone: [44, 72, -240, -222], then: { wave: 'last', look: [66, -229] }, stand: [66.25, -238.75], from: { x: 29.4, z: -291.6, yaw: -1.5 }, say: [
    ['Mara', 'They have lamps too. If I see theirs, they can see mine.', 3.2], ['Keeper', 'It is a small island, Mara. Where are you going to go?', 3.4]] },
  { goal: 'Open the gate on the cliff', at: { x: 69.5, y: 1.3, z: -226.4 }, hold: { seconds: 3, text: 'Hold E to crank the gate open', reach: 2, loud: true }, then: { event: 'gate', open: ['gate'] }, stand: [69.25, -225.25], from: { x: 67.6, z: -236.6, yaw: 3.1 }, say: [
    ['Mara', 'To put back what I took.', 2]] },
];
export const ending: Line[] = [['Mara', 'I put out every light for you. I can light them again.', 3.4], ['Keeper', 'With what? You have just killed the power yourself.', 3.2], ['Mara', 'There were fires on this coast before there were wires.', 3.2], ['Keeper', 'Six hours, Mara. Then they are on the rocks.', 3.2], ['Mara', 'Then I\u2019d better run.', 1.8]];
export const spotted: Line[] = [['Keeper', 'Quietly, Mara. Quietly.', 2]];
/** He does not pretend any more. */
export const silence: Line[] = [['Keeper', 'Stay down, Mara. It is easier.', 2.6], ['Keeper', 'You did well. Rest now.', 2.4], ['Keeper', 'Grey Two, do you have her?', 2.2]];
