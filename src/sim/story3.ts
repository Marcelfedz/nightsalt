/** Mission 3, Crane Nine. Keeper owes her an explanation. What she finds instead is a line in a log, written before anybody had landed. */
import type { Line, Stage } from './script.ts';
export { silence } from './story1.ts';
export const title = 'Crane Nine', when = '22:35', go = 'Go down to the port', lead = 'Keeper says he will explain everything at crane nine. Between <b>Mara Voss</b> and the crane there is a port full of containers, and riflemen looking down on it. Follow the red lines: they are looking for you.';
export const stages: Stage[] = [
  { goal: 'Reach the lookout by the gate', at: { x: -24, y: 1.6, z: -112 }, zone: [-28, -20, -118, -110.6], stand: [-24.25, -115.75], from: { x: -23, z: -103.4, yaw: 0 }, say: [
    ['Mara', 'I\u2019m at the port. Where are you?', 2.2], ['Keeper', 'Where I always am. Crane nine is at the far end of the quay.', 3.6], ['Mara', 'You said you would explain.', 1.8], ['Keeper', 'When you are out of their sights. There are riflemen up high. Take the lookout first.', 4.6]] },
  { goal: 'Take the rifle and bring down the three riflemen', at: { x: -50, y: 6, z: -140 }, clear: ['crane-7', 'roof', 'stack-3'], stand: [-25.75, -116.25], from: { x: -24, z: -112, yaw: 0 }, say: [
    ['Mara', 'Somebody left a rifle.', 1.6], ['Keeper', 'Crane seven, the warehouse roof, and the tall stack. If the red line stops on you, move.', 5]] },
  { goal: 'Look for answers in the harbour office', at: { x: -47, y: 1, z: -152 }, hold: { seconds: 1.8, text: 'Hold E to read the harbour log', reach: 2.1 }, stand: [-47.25, -150.25], rests: [{ z: -138, from: { x: -44, z: -136, yaw: 0 } }], from: { x: -24, z: -116, yaw: 1.2 }, say: [
    ['Keeper', 'Good shooting. Now the crane.', 2.2], ['Mara', 'First I want to see who was working here this morning.', 3]] },
  { goal: 'Lift the container with crane nine', at: { x: -75, y: 1.3, z: -167.2 }, hold: { seconds: 3, text: 'Hold E to lift the container', reach: 2, loud: true }, then: { event: 'crane', open: ['stack'], wave: 'winch', look: [-70, -163] }, stand: [-74.75, -166.25], from: { x: -44.6, z: -150.6, yaw: 3.1 }, say: [
    ['Mara', 'The log. Ten past six. \u201cLighthouse asks for all lights out tonight.\u201d', 4.6], ['Mara', 'They landed at seven, Keeper.', 2.2], ['Keeper', '\u2026I had seen their boats. I was afraid.', 3], ['Mara', 'You never told me that.', 1.8], ['Keeper', 'There is a container in the only gap of the fence. Crane nine can lift it.', 3.8]] },
  { goal: 'Take out the rifleman on crane nine', at: { x: -72.6, y: 9, z: -178 }, clear: ['nine'], stand: [-65.75, -166.75], from: { x: -72.6, z: -164.6, yaw: -1.2 }, say: [
    ['Keeper', 'There is one more, up on nine. He is the best they have.', 3.2]] },
  { goal: 'Put out the lights of the quay', at: { x: -35, y: 1.2, z: -189.4 }, hold: { seconds: 2, text: 'Hold E to cut the quay lights', reach: 2 }, then: { event: 'lightOut' }, stand: [-35.25, -188.25], from: { x: -66, z: -171.6, yaw: -0.8 }, say: [
    ['Mara', 'He\u2019s down. Now talk.', 2], ['Keeper', 'First the lights of the quay. Then I talk.', 2.8]] },
];
export const ending: Line[] = [['Mara', 'It\u2019s dark. Explain.', 2], ['Keeper', 'There is one switch left. The power station, up north. Throw it and they are blind, all of them.', 5.4], ['Mara', 'That is not an explanation.', 2], ['Keeper', 'It is the only one that keeps you alive tonight.', 3]];
export const spotted: Line[] = [['Keeper', 'They know. Keep a container between you and them.', 2.8]];
