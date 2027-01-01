// The level is chosen when a process starts, so every mission after the first has its own.
import { spawn } from 'node:child_process';
const codes = await Promise.all([2, 3, 4].map((n) => new Promise((done) => spawn(process.execPath, ['--test', 'tests/station.ts'], { stdio: 'inherit', env: { ...process.env, NIGHTSALT_MISSION: String(n) } }).on('exit', done))));
process.exit(codes.some((c) => c !== 0) ? 1 : 0);
