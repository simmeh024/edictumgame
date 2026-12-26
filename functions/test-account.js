// A Forbidden Reach test account, as Auth lists it: known by its claims rather than a token. Auth is one for both databases,
// so the figures that count the world's players read these too unless they leave them out (functions/stats.js gather; part
// 0, PR 8c). In a file of its own without a package, because the nightly job (jobs/stats) reads stats.js with only its own
// packages installed: from 10 to 26 December 2026 it stopped at db.js, which needs the Admin SDK, and recorded no day.
export const isTestAccount = u => !!(u && u.customClaims && typeof u.customClaims.frt === 'string' && u.customClaims.frt.length > 0);
