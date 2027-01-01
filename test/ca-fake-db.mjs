// The stand-in Firestore of the Citadel Ares suites that fight battles (test/ca-battles.test.mjs, test/ca-hold.test.mjs):
// a Map of documents by path, in db.store. Not a test itself.
/* a stand-in Firestore: dotted fields, ==, <=, >, >=, orderBy, getAll with read options, merge (into maps, as the real one,
   with arrayUnion and a field deleted) and mergeFields, reads before writes; orderBy the document's id (anything but a name)
   with startAfter */
export function fakeDb(docs = {}) {
  const store = new Map(Object.entries(docs));
  let auto = 0;
  const field = (d, k) => k.split('.').reduce((o, x) => (o == null ? undefined : o[x]), d);
  const snap = path => ({ exists: store.has(path), id: path.split('/').pop(), ref: ref(path), createTime: store.has(path) ? { toMillis: () => 1 } : undefined, data: () => (store.has(path) ? structuredClone(store.get(path)) : undefined), get: k => (store.has(path) ? field(store.get(path), k) : undefined) });
  const ref = path => ({ path, id: path.split('/').pop(), collection: c => coll(path + '/' + c), get: async () => snap(path),
    set: async (d, o) => { setDoc(path, d, o); }, delete: async () => { store.delete(path); } });
  const coll = cp => {
    const q = { f: [], o: [], n: Infinity, a: '' };
    const api = {
      doc: id => ref(cp + '/' + (id ?? 'auto' + String(++auto).padStart(4, '0'))),
      add: async d => { const r = api.doc(); await r.set(d); return r; },
      where: (k, op, v) => (q.f.push([k, op, v]), api), orderBy: k => (typeof k === 'string' && q.o.push(k), api), startAfter: id => (q.a = id, api), limit: n => (q.n = n, api), select: () => api, get: async () => api._run(),
      _run: () => {
        const ok = (s, [k, op, v]) => {
          const x = s.get(k);
          if (op === '==') return x === v;
          if (op === '<=') return x <= v;
          if (op === '>') return x > v;
          if (op === '>=') return x >= v;
          if (op === 'array-contains') return Array.isArray(x) && x.includes(v);
          if (op === 'array-contains-any') return Array.isArray(x) && v.some(y => x.includes(y));
          throw new Error('op ' + op);
        };
        const rows = [...store.keys()].filter(p => p.startsWith(cp + '/') && !p.slice(cp.length + 1).includes('/')).map(snap).filter(s => q.f.every(f => ok(s, f)));
        rows.sort((a, b) => { for (const k of q.o) if (a.get(k) !== b.get(k)) return a.get(k) < b.get(k) ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
        const docs = rows.filter(s => s.id > q.a).slice(0, q.n);
        return { empty: !docs.length, size: docs.length, docs };
      },
    };
    return api;
  };
  const isMap = o => !!o && typeof o === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(o)), gone = v => !!v && !!v.constructor && v.constructor.name === 'DeleteTransform';
  /* set with merge: a map goes into the map that is there, field by field; any other value takes the place of the one before */
  const into = (was, d) => {
    const out = { ...(isMap(was) ? was : {}) };
    for (const [k, v] of Object.entries(d)) { if (gone(v)) delete out[k]; else out[k] = isMap(v) && Object.keys(v).length ? into(out[k], v) : plainOf({ [k]: v }, out)[k]; }
    return out;
  };
  /* set with mergeFields: each of the fields named takes the value it has in d, whole */
  const only = (was, d, fields) => {
    const out = structuredClone(was || {});
    for (const f of fields) {
      const path = typeof f === 'string' ? f.split('.') : f.toArray ? f.toArray() : f.segments, last = path[path.length - 1];
      let o = out, v = d;
      for (const k of path.slice(0, -1)) { o = o[k] = isMap(o[k]) ? o[k] : {}; v = v[k]; }
      o[last] = structuredClone(v[last]);
    }
    return out;
  };
  const setDoc = (p, d, o) => { store.set(p, o && o.mergeFields ? only(store.get(p), d, o.mergeFields) : o && o.merge ? into(store.get(p), d) : plainOf(d)); };
  const plainOf = (d, was) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v && v.constructor && v.constructor.name === 'ArrayUnionTransform' ? [...((was && was[k]) || []), ...structuredClone(v.elements)] : structuredClone(v)]));
  const db = {
    store, doc: ref, collection: coll,
    getAll: async (...rs) => rs.filter(r => r && typeof r.path === 'string').map(r => snap(r.path)),
    recursiveDelete: async r => { for (const k of [...store.keys()]) if (k === r.path || k.startsWith(r.path + '/')) store.delete(k); },
    batch: () => { const w = []; return { set: (r, d, o) => { w.push(() => r.set(d, o)); }, delete: r => { w.push(() => r.delete()); }, commit: async () => { for (const f of w) await f(); } }; },
    async runTransaction(fn) {
      const w = [];
      let wrote = false;
      const tx = {
        get: async x => { if (wrote) throw new Error('a read after a write'); return x._run ? x._run() : snap(x.path); },
        getAll: async (...rs) => { if (wrote) throw new Error('a read after a write'); return rs.filter(r => r && typeof r.path === 'string').map(r => snap(r.path)); },
        set: (r, d, o) => { wrote = true; w.push(['set', r.path, d, o]); },
        create: (r, d) => { wrote = true; w.push(['create', r.path, d]); },
        update: (r, d) => { wrote = true; w.push(['update', r.path, d]); },
        delete: r => { wrote = true; w.push(['delete', r.path]); },
      };
      const out = await fn(tx);
      for (const [op, p, d, o] of w) {
        if (op === 'delete') store.delete(p);
        else if (op === 'update') { if (!store.has(p)) throw new Error('no document to update: ' + p); store.set(p, { ...store.get(p), ...plainOf(d) }); }
        else { if (op === 'create' && store.has(p)) throw new Error('exists: ' + p); setDoc(p, d, o); }
      }
      return out;
    },
  };
  return db;
}
