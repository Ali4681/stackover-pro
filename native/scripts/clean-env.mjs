#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const args = new Set(process.argv.slice(2));
const HARD = args.has('--hard');

const targets = [
  '.expo',
  '.cache',
  '.parcel-cache',
  'node_modules',
  // platform/build caches if present
  path.join('android', '.gradle'),
  path.join('android', 'app', 'build'),
  path.join('ios', 'build'),
];

if (HARD) {
  targets.push('package-lock.json');
}

const rmrf = async (p) => {
  const full = path.join(root, p);
  try {
    await fs.promises.rm(full, { recursive: true, force: true });
    console.log('removed', p);
  } catch (e) {
    // ignore missing
  }
};

(async () => {
  for (const t of targets) {
    await rmrf(t);
  }
  // also clear Expo CLI cache directory hint (non-fatal if missing)
  const expoCache = path.join(root, '.expo');
  try { await fs.promises.rm(expoCache, { recursive: true, force: true }); } catch {}
  console.log('\nClean complete:', HARD ? 'hard' : 'soft');
})();

