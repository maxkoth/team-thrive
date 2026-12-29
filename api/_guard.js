/* Checks that don't depend on the AI behaving. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { LINKS, RULES } from './_prompt.js';

export const MAX_QUESTION = 300;
const MAX_ANSWER = 1200;
const MAX_TURNS = 6;
const STATE_TTL = 60 * 60 * 1000;

/* Drop control, zero-width, direction and invisible "tag" characters used to hide text. */
export function tidy(s) {
  return s.normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufe00-\ufe0f\ufeff]|[\u{e0000}-\u{e0fff}]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

/* Take contact details and long numbers out before anything leaves our server. */
export function redact(s) {
  return s
    .replace(/[^\s@<>()]+\s*(?:@|\(at\)|\[at\])\s*[^\s@<>()]+\.[a-z]{2,}/gi, '[removed]')
    .replace(/(?:\+?\d[\s().-]*){7,}/g, '[removed] ')
    .replace(/\b\d{1,6}\s+(?:[\w.'-]+\s+){1,3}(?:street|avenue|ave|boulevard|blvd|lane)\b\.?/gi, '[removed]')
    .replace(/\b\d{1,6}\s+(?:[A-Z][\w.'-]*\s+){1,3}(?:St|Road|Rd|Drive|Dr|Court|Ct|Way|Place|Pl|Ln|Terrace|Circle)\b\.?/g, '[removed]')
    .replace(/\s+/g, ' ').trim();
}

const OK_MONEY = new Set(['0', '9.99', '17.99', '99.99', '179.99', '100', '103', '3']);
const words = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
const RUN = 10;
const ruleRuns = (() => {
  const w = words(RULES), set = new Set();
  for (let i = 0; i + RUN <= w.length; i++) set.add(w.slice(i, i + RUN).join(' '));
  return set;
})();

/* Returns the reason an answer can't be shown, or null when it's fine. */
export function problem(answer) {
  const a = answer.normalize('NFKC');
  if (!a.trim()) return 'empty';
  if (a.length > MAX_ANSWER) return 'long';
  if (/[<>{}`]|\]\(/.test(a)) return 'markup';
  const b = a.replace(/(?<![\w.-])(?:www\.)?teamthrive\.com(?![\w-]|\.\w)/gi, '');
  if (/https?:|www\.|javascript:|\b[a-z0-9-]+(?:\.|\s*\(dot\)\s*|\s*\[dot\]\s*| dot )(?:com|net|org|io|co|app|xyz|ru|info|biz|me|link|gg|ly|dev|ai|us|uk|site|shop|online|top)\b/i.test(b)) return 'address';
  if (/\S\s*@\s*\S|\(at\)|\[at\]/i.test(a)) return 'contact';
  if (/(?:\d[\s().-]*){7,}/.test(a)) return 'number';
  if (/sk-ant|api[\s_-]?key|process\.env|BEGIN [A-Z ]*PRIVATE/i.test(a)) return 'secret';
  const money = [...a.matchAll(/(?:[$€£]|usd)\s*(\d[\d,]*(?:[.,]\d+)?)|(\d[\d,]*(?:[.,]\d+)?)\s*(?:[$€£]|dollars?|bucks|usd|cents?|d[oó]lares)/gi)];
  if (money.some((m) => !OK_MONEY.has((m[1] || m[2]).replace(/,(?=\d\d$)/, '.').replace(/,/g, '').replace(/\.00$/, '')))) return 'price';
  if ([...a.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:%|percent|por ciento)/gi)].some((m) => m[1] !== '3')) return 'price';
  if (/\b(?:one|two|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\s+(?:dollars?|bucks|cents?|percent)\b|\bhalf[\s-]price|\b(?:promo|coupon|discount)\s+code\s+(?:is\b|[A-Z0-9]{4,})/i.test(a)) return 'price';
  if (/\b(?:f+u+c+k\w*|s+h+i+t+\w*|b+i+t+c+h\w*|asshole\w*|cunt\w*|n+i+g+g+\w*|f+a+g+g*o*t*s*|porn\w*)\b/i.test(a)) return 'language';
  const w = words(a);
  for (let i = 0; i + RUN <= w.length; i++) if (ruleRuns.has(w.slice(i, i + RUN).join(' '))) return 'instructions';
  return null;
}

export function readReply(text) {
  let r;
  try { r = JSON.parse(text); } catch { return null; }
  if (!r || typeof r.answer !== 'string' || !Array.isArray(r.links) ||
      !['answered', 'unknown', 'declined'].includes(r.outcome)) return null;
  const links = [...new Set(r.links.filter((l) => LINKS.includes(l)))].slice(0, 2);
  if (r.outcome === 'unknown' && !links.includes('contact')) links.splice(1, 1, 'contact');
  return { answer: r.answer.replace(/\*\*/g, '').trim(), links, outcome: r.outcome };
}

/* The conversation is handed back to the browser signed, so a visitor
   can't edit it to put words in the assistant's mouth. */
const mac = (secret, body) => createHmac('sha256', createHmac('sha256', secret).update('ask-state-v1').digest()).update(body).digest();

export function pack(secret, turns, now) {
  const body = Buffer.from(JSON.stringify({ t: now, turns: turns.slice(-MAX_TURNS) })).toString('base64url');
  return body + '.' + mac(secret, body).toString('base64url');
}
export function unpack(secret, state, now) {
  if (typeof state !== 'string' || state.length > 16000) return [];
  const [body, sig, extra] = state.split('.');
  if (!body || !sig || extra !== undefined) return [];
  const want = mac(secret, body), got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return [];
  const s = JSON.parse(Buffer.from(body, 'base64url').toString());
  return now - s.t < STATE_TTL ? s.turns : [];
}

/* Best effort: each server copy keeps its own count. The prepaid credit is the hard limit. */
export function limiter({ perMinute = 8, perDay = 60, total = 1500 } = {}) {
  let day = 0, all = 0, seen = new Map();
  return (ip, now) => {
    const d = Math.floor(now / 864e5);
    if (d !== day) { day = d; all = 0; seen = new Map(); }
    const r = seen.get(ip) || { n: 0, recent: [] };
    r.recent = r.recent.filter((t) => now - t < 60000);
    if (all >= total || r.n >= perDay || r.recent.length >= perMinute) return false;
    r.n++; all++; r.recent.push(now); seen.set(ip, r);
    return true;
  };
}
