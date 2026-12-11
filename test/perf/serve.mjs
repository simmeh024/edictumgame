// A static server for the start-up baseline (test/perf/baseline.mjs) that plays a slow network itself, because the
// browser's own throttling needs the DevTools Network domain, which spoils the timings (docs/initium-maxima/baseline.md).
// It serves a build folder like Firebase Hosting does (firebase.json): the same Cache-Control headers, clean URLs,
// ETags with 304 answers, and brotli at quality 11 (what Hosting sent for game.js on 11 Dec 2026: 2.74 MB of 10.4 MB),
// gzip for a browser that does not take brotli. There is no /__/firebase/init.json, so the game starts in its local
// mode. Compressed copies are kept in a cache folder by content hash, so only a changed file is compressed again.
//
// Throttling: every answer waits `latency` ms before its first byte, then the bodies share one line of `bps` bits a
// second, sent in 16 KB pieces (a token bucket that catches up on timer jitter, so the long-run rate is exact).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml' };
const SQUEEZE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.webmanifest', '.xml', '.ico']);
const CHUNK = 16384;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
/* until the socket takes more, or the browser hung up */
const drained = res => new Promise(r => { const done = () => { res.off('drain', done); res.off('close', done); r(); }; res.on('drain', done); res.on('close', done); });

// firebase.json's headers, in its order (a later match wins); anything else gets Hosting's default of an hour
export function cacheControl(p) {
  let v = 'max-age=3600';
  if (p === '/' || /\.html$/.test(p)) v = 'no-cache';
  if (p === '/push-sw.js' || p === '/version.json') v = 'no-cache';
  if (/^\/vendor\//.test(p) || /^\/assets\//.test(p)) v = 'public, max-age=31536000, immutable';
  if (/\.(svg|png|webp|ico|webmanifest)$/.test(p)) v = 'public, max-age=86400';
  return v;
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f, out); else out.push(f);
  }
  return out;
}

// brotli (quality 11) and gzip copies of every compressible file under the given folders, made once per content
export async function squeezeAll(dirs, cacheDir, log = () => {}) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const files = dirs.filter(Boolean).flatMap(d => walk(d)).filter(f => SQUEEZE.has(path.extname(f)));
  const map = new Map(), todo = [];
  for (const f of files) {
    const buf = fs.readFileSync(f), h = sha(buf), br = path.join(cacheDir, h + '.br'), gz = path.join(cacheDir, h + '.gz');
    map.set(f, { h, br, gz });
    if (!fs.existsSync(br)) todo.push([buf, br, 'br']);
    if (!fs.existsSync(gz)) todo.push([buf, gz, 'gz']);
  }
  if (todo.length) {
    const t = Date.now(), big = todo.reduce((s, x) => s + x[0].length, 0);
    log(`compressing ${todo.length} files (${(big / 1e6).toFixed(1)} MB) as Hosting does, once (brotli 11 takes about a minute for the game)`);
    /* the biggest first, so the long ones run side by side on the thread pool */
    todo.sort((a, b) => b[0].length - a[0].length);
    await Promise.all(todo.map(([buf, to, kind]) => new Promise((res, rej) => {
      const done = (e, out) => { if (e) return rej(e); const tmp = to + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, out); fs.renameSync(tmp, to); res(); };
      if (kind === 'br') zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length } }, done);
      else zlib.gzip(buf, { level: 9 }, done);
    })));
    log(`compressed in ${((Date.now() - t) / 1000).toFixed(0)} s`);
  }
  return map;
}

// serve(root, {cacheDir, overlay}) → {url, port, setThrottle, useOverlay, take, close}. The overlay is a folder whose
// files replace or add to root's while useOverlay(true) (the "right after a deploy" variant).
export async function serve(root, { cacheDir, overlay = null, log = () => {} } = {}) {
  root = path.resolve(root);
  overlay = overlay && path.resolve(overlay);
  const squeezed = await squeezeAll([root, overlay], cacheDir, log);
  const mem = new Map(); /* file → {raw, h (content hash), br, gz} in memory, so disk noise stays out of the timings */
  const load = f => {
    let m = mem.get(f);
    if (m) return m;
    const raw = fs.readFileSync(f), s = squeezed.get(f), h = s ? s.h : sha(raw);
    m = { raw, h, br: s && fs.readFileSync(s.br), gz: s && fs.readFileSync(s.gz) };
    mem.set(f, m);
    return m;
  };
  const state = { latency: 0, bps: 0, overlay: false, freeAt: 0, log: [], encodings: new Set() };
  const within = (base, p) => { const f = path.join(base, p); return f.startsWith(base + path.sep) || f === base ? f : null; };
  const isFile = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };
  function resolve(p) {
    const bases = state.overlay && overlay ? [overlay, root] : [root];
    const tries = p.endsWith('/') ? [p + 'index.html'] : [p, p + '.html', p + '/index.html'];
    for (const t of tries) for (const b of bases) { const f = within(b, t); if (f && isFile(f)) return f; }
    return null;
  }
  async function body(res, buf) {
    if (!state.bps) { res.end(buf); return; }
    for (let off = 0; off < buf.length; off += CHUNK) {
      const c = buf.subarray(off, off + CHUNK), now = performance.now();
      /* one shared line: a piece starts when the line is free; a line that fell a little behind (a late timer) keeps
         its pace by sending at once, and one left idle starts from now */
      const start = state.freeAt >= now - 50 ? state.freeAt : now;
      state.freeAt = start + c.length * 8000 / state.bps;
      const wait = state.freeAt - performance.now();
      if (wait > 1) await sleep(wait);
      if (res.destroyed) return;
      if (!res.write(c)) await drained(res);
    }
    res.end();
  }
  const server = http.createServer(async (q, res) => {
    const t0 = performance.now();
    let p;
    try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch (e) { res.writeHead(400).end(); return; }
    const ae = String(q.headers['accept-encoding'] || '');
    state.encodings.add(ae);
    if (state.latency) await sleep(state.latency);
    if (res.destroyed) return;
    const rec = { p, st: 200, enc: '', bytes: 0, t: Math.round(t0) };
    state.log.push(rec);
    const head = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
    /* an empty page on the site's own origin, where the harness writes the saved nation into localStorage */
    if (p === '/__perf/blank') { res.writeHead(200, { ...head, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end('<!doctype html><title>blank</title>'); return; }
    const f = resolve(p);
    if (!f) {
      rec.st = 404;
      const nf = resolve('/404.html');
      const b = nf ? load(nf).raw : Buffer.from('Not found');
      res.writeHead(404, { ...head, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'content-length': b.length });
      await body(res, b); rec.bytes = b.length; return;
    }
    const m = load(f), ext = path.extname(f);
    let buf = m.raw, enc = '';
    if (m.br && /\bbr\b/.test(ae)) { buf = m.br; enc = 'br'; } else if (m.gz && /\bgzip\b/.test(ae)) { buf = m.gz; enc = 'gzip'; }
    const etag = `"${m.h.slice(0, 32)}${enc ? '-' + enc : ''}"`;
    const h = { ...head, 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': cacheControl(p === '/' ? '/' : '/' + path.relative(state.overlay && overlay && f.startsWith(overlay + path.sep) ? overlay : root, f).split(path.sep).join('/')), etag };
    if (SQUEEZE.has(ext)) h.vary = 'Accept-Encoding';
    if (q.headers['if-none-match'] === etag) { rec.st = 304; res.writeHead(304, h).end(); return; }
    if (enc) h['content-encoding'] = enc;
    h['content-length'] = buf.length;
    rec.enc = enc; rec.bytes = buf.length;
    res.writeHead(200, h);
    if (q.method === 'HEAD') { res.end(); return; }
    await body(res, buf);
  });
  server.keepAliveTimeout = 30000;
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  return {
    port, url: `http://127.0.0.1:${port}/`,
    setThrottle({ latency = 0, bps = 0 } = {}) { state.latency = latency; state.bps = bps; state.freeAt = 0; },
    useOverlay(on) { state.overlay = !!on; },
    /* what was served since the last call: requests, 304s, 404s and body bytes on the wire */
    take() { const L = state.log; state.log = []; return { req: L.length, n304: L.filter(r => r.st === 304).length, n404: L.filter(r => r.st === 404).length, bytes: L.reduce((s, r) => s + r.bytes, 0), paths: L.map(r => r.st + ' ' + r.p + (r.enc ? ' ' + r.enc : '')) }; },
    encodings: () => [...state.encodings],
    close() { return new Promise(r => { server.closeAllConnections && server.closeAllConnections(); server.close(() => r()); }); }
  };
}
