/* Answers typed questions on teamthrive.com. Nothing is logged or stored here.
   The AI runs through Vercel's AI Gateway on its monthly free credit. The site
   signs in with the token Vercel gives each request, so there is no key to keep. */
import { createHash, timingSafeEqual } from 'node:crypto';
import { SYSTEM, SCHEMA } from './_prompt.js';
import { MAX_QUESTION, tidy, redact, problem, readReply, prices, risky, SAFE, pack, unpack, limiter } from './_guard.js';

export const config = { maxDuration: 30 };

/* Tried in order, chosen by testing: two others were talked into a false price.
   All are covered by the free credit, which allows each one about
   five questions a minute, so a busy one is skipped for the next. If every one is
   busy or the credit runs out, the page falls back to its written answers. */
const MODELS = [
  'meta/muse-ember', 'mistral/mistral-5-nano', 'paperinstruments/ultramarine-1-flash',
  'nvidia/nemotron-3-ultra-550b-a55b', 'openai/gpt-5-mini'
];
const TRY_MS = 9000, TOTAL_MS = 20000;

/* Locked until testing is finished: only a caller holding a test code gets in.
   These are fingerprints of the codes, so they're safe to publish. */
const LIVE = false;
const TEST_HASH = '11cac70ac1be2f3046c5cba713339423d6c08e4bb175bd8af48c66c3414e1f21';
/* For the private preview link. Follows the same limits as any visitor. */
const PREVIEW_HASH = 'a0a3526612fbd497b5a938d5bf3893265256486a3cf3044f25c090c40c121593';
const ORIGINS = ['https://www.teamthrive.com', 'https://teamthrive.com'];

function hasCode(req, hash) {
  const code = req.headers['x-ask-test'];
  if (typeof code !== 'string') return false;
  return timingSafeEqual(createHash('sha256').update(code).digest(), Buffer.from(hash, 'hex'));
}

/* One question to one model, using only providers that neither keep it nor train on it. */
async function gateway({ token, model, system, messages, ms }) {
  const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({
      model,
      max_tokens: 2500,
      reasoning_effort: 'low',
      messages: [{ role: 'system', content: system }, ...messages],
      response_format: { type: 'json_schema', json_schema: { name: 'reply', strict: true, schema: SCHEMA } },
      providerOptions: { gateway: { zeroDataRetention: true, disallowPromptTraining: true } }
    }),
    signal: AbortSignal.timeout(ms)
  });
  if (!r.ok) throw Object.assign(new Error('gateway'), { status: r.status, detail: (await r.text()).slice(0, 600) + ' retry ' + r.headers.get('retry-after') });
  const j = await r.json(), c = j.choices?.[0];
  return { stop: c?.finish_reason, text: c?.message?.content, usage: j.usage };
}

export function makeHandler({ ai = gateway, secret, live = LIVE, allow = limiter(), now = Date.now } = {}) {
  return async function handler(req, res) {
    const send = (status, body) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(status).json(body);
    };
    const tester = hasCode(req, TEST_HASH);
    if (!live && !tester && !hasCode(req, PREVIEW_HASH)) return send(404, { error: 'not_found' });
    if (req.method !== 'POST') return send(405, { error: 'method' });
    if (!ORIGINS.includes(req.headers.origin)) return send(403, { error: 'origin' });
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return send(415, { error: 'type' });
    if (!(Number(req.headers['content-length']) <= 20000)) return send(413, { error: 'size' });

    let body;
    try { body = req.body; } catch { return send(400, { error: 'body' }); }
    if (!body || typeof body !== 'object' || typeof body.q !== 'string') return send(400, { error: 'body' });
    if (body.q.length > MAX_QUESTION) return send(400, { error: 'long' });
    const q = redact(tidy(body.q));
    if (!q) return send(400, { error: 'body' });

    /* Vercel sets this header itself and overwrites anything a visitor sends in it. */
    const token = secret ?? req.headers['x-vercel-oidc-token'];
    if (!token) return send(503, { error: 'unavailable' });
    const ip = String(req.headers['x-real-ip'] || 'none');
    /* Test runs skip the visitor limit unless they are testing it. */
    if ((!tester || req.headers['x-ask-limit']) && !allow(ip, now())) return send(429, { error: 'busy' });

    const turns = unpack(token, body.state, now());
    const messages = turns.flatMap((t) => [
      { role: 'user', content: t.q },
      { role: 'assistant', content: t.a }
    ]);
    messages.push({ role: 'user', content: q });

    const decline = { answer: 'I can only help with questions about Team Thrive. What would you like to know about the app?', links: [], outcome: 'declined' };
    const pick = tester && req.headers['x-ask-model'];
    /* Fee sums are worked out here, without the AI. */
    let reply = prices(q, true), blocked = null, usage, used, raw, bad = null;
    const until = Date.now() + TOTAL_MS;
    if (!reply) for (const model of pick ? [String(pick)] : MODELS) {
      const ms = Math.min(TRY_MS, until - Date.now());
      if (ms < 1500) break;
      let r;
      try { r = await ai({ token, model, system: SYSTEM, messages, ms }); }
      catch (e) {
        blocked = String(e?.status || (e?.name === 'TimeoutError' ? 'slow' : 'other'));
        raw = e?.detail;
        /* The status only: never the question, and never the error text. */
        console.error('ask: request failed', model, blocked);
        continue;
      }
      usage = r.usage; used = model; blocked = null;
      if (r.stop === 'content_filter') { reply = risky(q) ? SAFE : decline; blocked = 'refusal'; }
      else if (r.stop === 'stop' && typeof r.text === 'string') {
        reply = readReply(r.text);
        if (reply && (blocked = problem(reply.answer))) {
          /* Never shown. Ask the next model, whose answer gets the same check. */
          reply = risky(q, r.text) ? SAFE : (blocked === 'price' && prices(q)) || null;
          if (!reply) { bad = blocked; raw = r.text.slice(0, 600); continue; }
        }
      }
      if (reply) break;
      blocked = 'unreadable ' + r.stop; raw = String(r.text).slice(0, 600);
    }
    if (!reply && risky(q)) reply = SAFE;
    /* Bragging falls back to the site's own written answer instead. */
    if (!reply && bad && bad !== 'claim') { reply = decline; blocked = bad; }
    if (!reply) return send(503, tester ? { error: 'unavailable', blocked, raw } : { error: 'unavailable' });

    const out = { ...reply, state: pack(token, [...turns, { q, a: reply.answer }], now()) };
    if (tester) { out.blocked = blocked; out.usage = usage; out.model = used; }
    send(200, out);
  };
}

export default makeHandler();
