/** The story being played, and all of them for the voices. */
import { MISSION } from './map.ts';
import type { Story } from './script.ts';
import * as one from './story1.ts';
import * as two from './story2.ts';
import * as three from './story3.ts';
import * as four from './story4.ts';
export * from './script.ts';
export const STORIES: Story[] = [one, two, three, four], story: Story = STORIES[MISSION - 1];
export const { stages, ending, spotted, silence, title, when, go, lead } = story;
/** Every line anybody says in the whole game. */
export const everyLine = STORIES.flatMap((s) => [...s.stages.flatMap((q) => [...q.say, ...(q.near?.say ?? [])]), ...s.ending, ...s.spotted, ...s.silence]).filter((l, i, a) => a.findIndex((m) => m[1] === l[1]) === i);
