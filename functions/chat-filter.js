/* The chat filter (#814, for the names players give their models; ideas 462 and 694 in the private design document:
   free text a player writes passes the chat filter, carries a report button and can be renamed by a moderator, #867).

   chatFilterWhy(text) says why a text does not pass, or '' when it does:
     - 'rude'  a word of the lists below: swearing, slurs and hate, in English, French and Spanish, however it is spelt
               (capitals, accents, letters doubled, digits for letters, letters spaced out or dotted apart);
     - 'link'  a web address or an invitation link.
   It is a first line only: no list catches everything, and a few innocent words share letters with rude ones. What gets
   past it is reported and renamed (#867).

   The lists are kept in ROT13, so that the file does not read as a list of slurs. WORDS match a whole word of the text,
   also with a plural s or es, or its letters doubled; STEMS match anywhere, also across spaces and dots ("f u c k"), and
   are the few that are part of almost no innocent word (those few are let through by name, INNOCENT). No import: the
   game may run it too. */

const rot = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const set = s => new Set(rot(s).split(' '));
const WORDS = set('nff nefr nffubyr nefrubyr onfgneq ovgpu obyybpx obyybpxf obare obbo obbof ohggubyr pyvg pbpx pbpxfhpxre pbba phz phag qvpx qvpxurnq qvyqb qlxr snt snttbg srypu shpx shpxre shpxvat tbbx unaqwbo wvmm xvxr zbgureshpxre anmv avttn avttre abapr cnxv crqb crqbcuvyr cnrqbcuvyr cravf cvff cbea cevpx chffl encr encvfg ergneq fpuybat fpebghz fuvg fyhg fcnfgvp fcvp gvg gvgf gvggl gbffre gjng intvan jnax jnaxre juber jbt puvax xxx urvy uvgyre zreqr chgnva chgr fnybcr pbaaneq pbaanffr raphyr avdhr avdhre pbhvyyr pbhvyyrf arter cq crqr ongneq fnynhq puvre sbhger chgn chgb zvreqn pnoeba wbqre znevpba craqrwb cbyyn iretn phyb tvyvcbyynf puvatn puvatnqn znznqn');
const STEMS = [...set('shpx fuvg phag avttre avttn snttbg zbgures pbpxfhpx juber fyhg cbea uvgyre anmv crqbcuvy cnrqbcuvy qvyqb wvmm')];
/* innocent words with a stem inside them: left out when the stems are looked for */
const INNOCENT = new Set(['snigger', 'sniggers', 'sniggered', 'sniggering', 'shiitake', 'shiitakes', 'scunthorpe']);
/* digits and signs read as letters */
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' };
const plain = s => String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const leet = s => s.replace(/[013457@$!|]/g, c => LEET[c]);
const once = s => s.replace(/([a-z])\1+/g, '$1');
const LINK = /\b(?:https?|www|ftp)\b|\bdiscord(?:app)?\s*\.|\.\s*(?:com|net|org|io|gg|ru|xyz|ly|me|tv|co|uk|de|fr|es|nl|info|biz|app|link|site|online)\b|\b[a-z0-9-]+\s*\[?\s*(?:dot)\s*\]?\s*(?:com|net|org|gg)\b/;
/* the hate number: 14 and 88 together */
const HATE_NUMBER = /(?:^|\D)14\D{0,3}88(?:\D|$)/;

/* the words of a text as the lists read them: letters only, digits read as letters, and a run of single letters
   (spaced or dotted apart) joined into one word */
function wordsOf(s) {
  const out = [], toks = leet(plain(s)).split(/[^a-z]+/).filter(Boolean);
  let run = '';
  for (const t of toks) {
    if (t.length === 1) { run += t; continue; }
    if (run.length > 1) out.push(run);
    run = '';
    out.push(t);
  }
  if (run.length > 1) out.push(run);
  return out;
}
const isWord = w => [w, once(w), w.replace(/e?s$/, ''), once(w).replace(/e?s$/, '')].some(x => x.length > 1 && WORDS.has(x));

/* why a text does not pass the chat filter: 'rude', 'link', or '' when it passes */
export function chatFilterWhy(text) {
  if (typeof text !== 'string' || !text.trim()) return '';
  const p = plain(text);
  if (LINK.test(p)) return 'link';
  if (HATE_NUMBER.test(p)) return 'rude';
  if (wordsOf(text).some(isWord)) return 'rude';
  const all = leet(p).split(/[^a-z]+/).filter(w => !INNOCENT.has(w)).join(''), one = once(all);
  if (STEMS.some(x => all.includes(x) || one.includes(x))) return 'rude';
  return '';
}
export const chatFilterOk = text => chatFilterWhy(text) === '';
