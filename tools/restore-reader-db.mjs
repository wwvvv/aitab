import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const backupDir = path.join(root, 'runtime/reader-preview/backups');
const container = 'ddlitab-reader-db';
const database = 'ddli_lite_reader_preview';
const user = 'ddli_reader_admin';

async function main() {
  let file = process.argv[2];
  if (!file) {
    const entries = await fs.readdir(backupDir);
    const dumps = entries.filter(e => e.endsWith('.dump')).sort();
    if (dumps.length === 0) {
      throw new Error(`No dump files found in ${backupDir}`);
    }
    file = path.join(backupDir, dumps[dumps.length - 1]);
  } else if (!path.isAbsolute(file)) {
    file = path.resolve(root, file);
  }

  console.log(`Restoring database from ${file}...`);
  const dumpBuffer = await fs.readFile(file);

  const res = spawnSync('docker', [
    'exec', '-i', container,
    'pg_restore',
    '-U', user,
    '-d', database,
    '--clean',
    '--if-exists',
    '--no-owner',
    '--no-acl'
  ], {
    input: dumpBuffer,
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024,
    timeout: 120000
  });

  if (res.status !== 0 && res.status !== 1) { // 1 may be warnings about drop if-exists
    throw new Error(`pg_restore failed (exit code ${res.status}): ${res.stderr}`);
  }

  const countsRes = spawnSync('docker', [
    'exec', container,
    'psql',
    '-U', user,
    '-d', database,
    '-c', `
      SELECT
        (SELECT count(*) FROM itab_lite.public_websites) AS websites,
        (SELECT count(*) FROM itab_lite.public_wallpapers) AS wallpapers,
        (SELECT count(*) FROM itab_lite.public_widgets) AS widgets,
        (SELECT count(*) FROM itab_lite.public_widgets WHERE published=true) AS published_widgets;
    `
  ], { encoding: 'utf8' });

  console.log('Restored table counts:\n' + countsRes.stdout.trim());
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
