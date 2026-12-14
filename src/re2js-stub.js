/* What the build bundles in place of re2js (build.py, firebase_js). Firestore 12 carries re2js, a regular-expression
   engine of about 150 KB, for three functions of its Pipelines queries (like, regex_contains, regex_match) evaluated
   in the browser. The game never builds a Pipelines query, so the engine was 40 KB of brotli that every player
   downloaded before play for nothing (docs/load-speed.md, "Firebase without re2js"). Should a pipeline with a regular
   expression ever run, it fails with this error rather than quietly matching nothing. */
export class RE2JS {
  static compile() { throw new Error('Edictum: Firestore pipelines with regular expressions are not built in (src/re2js-stub.js)'); }
}
