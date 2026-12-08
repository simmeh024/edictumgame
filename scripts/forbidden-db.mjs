// Whether a project has the Forbidden Reach's own Firestore database, forbidden (docs/forbidden-reach.md, part 0, PR 3).
// Deploy and Preview run this before they deploy anything: the database's rules go out with the others
// (firebase.forbidden.json), so a project without the database stops here, with a red error that says what to create,
// rather than half way through a deploy. Nothing is created here, and firebase.forbidden.json is written so that the
// Firebase CLI never creates it either: the owner creates it, once, in the same location as (default).
//
//   GOOGLE_APPLICATION_CREDENTIALS=/path/key.json node scripts/forbidden-db.mjs --project <id>
//
// Only a database that is there lets the deploy go on. Missing, or not readable by the deploy's service account, or not
// reachable after three tries, the step fails and nothing is deployed; re-running the workflow tries again.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { accessToken, retry } from './schedule-ready.mjs';

export const DB = 'forbidden', LOCATION = 'eur3';

/* how to create it, for the messages */
export const howTo = project => `Create it once: Firebase console › Firestore Database › Add database (https://console.firebase.google.com/project/${project}/firestore), `
  + `database ID ${DB}, location ${LOCATION} (the same as (default)), Native mode, Standard edition, then Create. Or: `
  + `gcloud firestore databases create --database=${DB} --location=${LOCATION} --type=firestore-native --project=${project}. `
  + `Then re-run this workflow.`;

/* the answer to GET projects/<id>/databases/forbidden: status (a number, or 0 when it could not be asked) and its body
   → {ok, title, message} */
export function verdict(project, status, body, err = '') {
  if (status === 200) {
    const loc = body && body.locationId || 'an unknown location', type = body && body.type || '';
    const odd = [loc !== LOCATION && `it is in ${loc}, not ${LOCATION}`, type && type !== 'FIRESTORE_NATIVE' && `it is ${type}, not Firestore Native`].filter(Boolean);
    return { ok: true, title: 'The Forbidden Reach database is there',
      message: `Project ${project} has the Firestore database ${DB} (${loc})${odd.length ? `; note: ${odd.join(', ')}` : ''}. Its rules (firestore.forbidden.rules) go out with this deploy.` };
  }
  if (status === 404) return { ok: false, title: 'The Forbidden Reach database is missing',
    message: `Nothing was deployed: project ${project} has no Firestore database named ${DB}, whose rules (firestore.forbidden.rules) this deploy includes. ${howTo(project)}` };
  if (status === 403 || status === 401) return { ok: false, title: 'The Forbidden Reach database could not be checked',
    message: `Nothing was deployed: the deploy's service account may not read project ${project}'s Firestore databases (HTTP ${status}; it needs datastore.databases.getMetadata, which the Firebase Admin role of README.md, Owner setup, step 5 holds). ${err}`.trim() };
  return { ok: false, title: 'The Forbidden Reach database could not be checked',
    message: `Nothing was deployed: whether project ${project} has the Firestore database ${DB} could not be told (${status ? 'HTTP ' + status : 'no answer'}${err ? ': ' + err : ''}). Re-run this workflow; if it is missing, ${howTo(project)}` };
}

export async function check(project, key) {
  let token;
  try { token = await retry('token', () => accessToken(key)); }
  catch (e) { return verdict(project, 0, null, 'could not sign in as the service account: ' + e.message); }
  for (let i = 1; ; i++) {
    let r;
    try { r = await fetch(`https://firestore.googleapis.com/v1/projects/${project}/databases/${DB}`, { headers: { authorization: `Bearer ${token}` } }); }
    catch (e) { if (i < 3) { await new Promise(res => setTimeout(res, 2000 * i)); continue; } return verdict(project, 0, null, e.message); }
    if ((r.status >= 500 || r.status === 429) && i < 3) { await new Promise(res => setTimeout(res, 2000 * i)); continue; }
    const text = await r.text(), body = (() => { try { return JSON.parse(text); } catch (e) { return null; } })();
    return verdict(project, r.status, body, r.status === 200 ? '' : text.slice(0, 200).replace(/\s+/g, ' '));
  }
}

async function main() {
  const args = process.argv.slice(2), i = args.indexOf('--project'), project = i >= 0 ? args[i + 1] : '', keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!project || !keyPath) { console.error('forbidden-db.mjs: --project <id> and GOOGLE_APPLICATION_CREDENTIALS are needed'); process.exit(2); }
  const v = await check(project, JSON.parse(readFileSync(keyPath, 'utf8')));
  if (v.ok) console.log(v.message);
  else console.log(`::error title=${v.title}::${v.message}`);
  if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${v.title}\n\n${v.message}\n\n`, { flag: 'a' });
  if (!v.ok) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
