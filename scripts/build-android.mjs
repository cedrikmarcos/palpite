import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const android = fileURLToPath(new URL('../android/', import.meta.url));
const task = process.argv[2];
if (!['assembleDebug', 'bundleRelease'].includes(task)) throw new Error('Unknown task');
const windows = process.platform === 'win32';
const result = spawnSync(windows ? 'gradlew.bat' : './gradlew', [task], {
  cwd: android, stdio: 'inherit', shell: windows
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
