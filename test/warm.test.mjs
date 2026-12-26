// Warm instances (functions/warm.js): one kept instance each for civic, accounts, the referee and the admin console, on the live project only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const src = f => readFileSync(new URL('../functions/' + f, import.meta.url), 'utf8');
const warmOf = env => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', "import('./functions/warm.js').then(m=>process.stdout.write(String(m.WARM)))"],
    { cwd: new URL('..', import.meta.url), env: { ...process.env, EDICTUM_WARM: env ?? '' }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};

test('only EDICTUM_WARM=1 keeps an instance warm', () => {
  assert.equal(warmOf('1'), '1');
  for (const v of ['', '0', 'true', 'on', ' 1']) assert.equal(warmOf(v), '0', JSON.stringify(v));
});

test('civic, accounts, the referee and the admin console ask for WARM minimum instances', () => {
  for (const [file, name] of [['civic.js', 'civic'], ['accounts.js', 'accounts'], ['index.js', 'referee'], ['admin.js', 'adminConsole']]) {
    const s = src(file);
    assert.match(s, /import \{ WARM \} from '\.\/warm\.js';/, file);
    assert.match(s, new RegExp(`export const ${name} = onCall\\(\\{[^}]*minInstances: WARM,`), name);
  }
});

test('Deploy writes EDICTUM_WARM=1 for the live project unless WARM_INSTANCES is off, and Preview never does', () => {
  const deploy = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  assert.match(deploy, /WARM_INSTANCES: \$\{\{ vars\.WARM_INSTANCES \}\}/);
  assert.match(deploy, /if \[ "\$WARM_INSTANCES" != "off" \]; then\n\s+printf 'EDICTUM_WARM=1\\n' >> "functions\/\.env\.\$PROJECT_ID"/);
  assert.ok(deploy.indexOf('EDICTUM_WARM=1') < deploy.indexOf('npx firebase deploy --only functions'), 'written before the functions deploy');
  const preview = readFileSync(new URL('../.github/workflows/preview.yml', import.meta.url), 'utf8');
  assert.ok(!preview.includes('EDICTUM_WARM'), 'staging previews run without warm instances');
});
