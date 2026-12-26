// The level is chosen when a process starts, so the second mission has its own.
import { spawnSync } from 'node:child_process';
process.exit(spawnSync(process.execPath, ['--test', 'tests/station.ts'], { stdio: 'inherit', env: { ...process.env, NIGHTSALT_MISSION: '2' } }).status ?? 1);
