// Small statistics for the start-up baseline (test/perf/baseline.mjs): quantiles by linear interpolation between the
// sorted samples (the "type 7" rule of R and numpy), so the median of 10 runs is the mean of the 5th and 6th and the
// p75 lies between the 7th and the 8th. Samples that are not finite numbers (a run that never reached the moment)
// are left out; with none left the answer is null.
export function finite(xs) { return (xs || []).filter(x => typeof x === 'number' && Number.isFinite(x)); }

export function quantile(xs, q) {
  const v = finite(xs).sort((a, b) => a - b);
  if (!v.length) return null;
  if (!(q >= 0 && q <= 1)) throw new RangeError('quantile q must be between 0 and 1');
  const i = (v.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return v[lo] + (v[hi] - v[lo]) * (i - lo);
}

export const median = xs => quantile(xs, 0.5);
export const p75 = xs => quantile(xs, 0.75);

// median, p75, min, max and how many samples counted
export function summary(xs) {
  const v = finite(xs);
  return { n: v.length, median: median(v), p75: p75(v), min: v.length ? Math.min(...v) : null, max: v.length ? Math.max(...v) : null };
}
