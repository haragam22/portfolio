// Runs pytest (ML pipeline, film data, trailer edit) with the project venv (ml/.venv) when it exists, else the system `python` (CI).
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const candidates = ['ml/.venv/Scripts/python.exe', 'ml/.venv/bin/python'];
const python = candidates.find((p) => existsSync(p)) ?? 'python';
const r = spawnSync(python, ['-m', 'pytest', '-q', 'ml/tests', 'film/tests', 'trailer/tests'], {
  stdio: 'inherit',
});
process.exit(r.status ?? 1);
