/* The monthly flag competition ran once, in November 2026, and gave way to Certamen (Vexillum is its flag week). Its
   page and ops were removed on 12 December 2026; its records stay in Firestore, server only:
     flagc/2026-11                 {n, st, res: {top: [{e, u, nm, rg, fl, …}]}}: the podium
     flagc/2026-11/hall/{eid}      {u, nm, rg, fl, …}: every flag with its owner
     flagc/2026-11/flags/{eid}     {u, nm, rg, fl, …}: the entries
     flagc/2026-11/mine/{uid}, votes/{uid}, reps/{eid~uid}: whose entry, a judge's scores, a judge's reports
     fcDraft/{uid}                 the design a player was working on
   A closed account, or a nation an admin removes, must still leave them: its scores, reports and draft go, and its uid
   and name are blanked wherever a flag of its stays (a former nation's flag keeps its place and score). The halls of
   Certamen (certamen/{e}/hall) are cleared by the same collection-group pass, as they always were. */
const MONTHS = ['2026-11'];

export async function fcForget(db, uid) {
  if (typeof uid !== 'string' || !uid) return;
  const blank = { u: '', nm: '', rg: '' };
  for (const c of MONTHS) {
    const root = 'flagc/' + c;
    await db.doc(root + '/votes/' + uid).delete().catch(() => {});
    await db.doc(root + '/mine/' + uid).delete().catch(() => {});
    const [reps, flags] = await Promise.all([
      db.collection(root + '/reps').where('by', '==', uid).get().catch(() => ({ docs: [] })),
      db.collection(root + '/flags').where('u', '==', uid).get().catch(() => ({ docs: [] }))]);
    for (const r of reps.docs) await r.ref.delete().catch(() => {});
    for (const f of flags.docs) await f.ref.set(blank, { merge: true }).catch(() => {});
  }
  await db.doc('fcDraft/' + uid).delete().catch(() => {});
  const halls = await db.collectionGroup('hall').where('u', '==', uid).get().catch(() => ({ docs: [] }));
  for (const h of halls.docs) {
    await h.ref.set(blank, { merge: true });
    const comp = h.ref.parent.parent, s = await comp.get(), top = (s.exists && s.get('res.top')) || [];
    if (Array.isArray(top) && top.some(r => r && r.u === uid)) await comp.set({ res: { top: top.map(r => (r && r.u === uid ? { ...r, ...blank } : r)) } }, { merge: true });
  }
}
