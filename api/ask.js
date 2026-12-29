/* Answers typed questions on teamthrive.com. Nothing is logged or stored here. */
import Anthropic from '@anthropic-ai/sdk';
import { createHash, timingSafeEqual } from 'node:crypto';
import { SYSTEM, SCHEMA } from './_prompt.js';
import { MAX_QUESTION, tidy, redact, problem, readReply, pack, unpack, limiter } from './_guard.js';

export const config = { maxDuration: 30 };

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

export function makeHandler({ client, secret, live = LIVE, allow = limiter(), now = Date.now }) {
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

    if (!secret || !client) return send(503, { error: 'unavailable' });
    const ip = String(req.headers['x-real-ip'] || 'none');
    /* Test runs skip the visitor limit unless they are testing it. */
    if ((!tester || req.headers['x-ask-limit']) && !allow(ip, now())) return send(429, { error: 'busy' });

    const turns = unpack(secret, body.state, now());
    const messages = turns.flatMap((t) => [
      { role: 'user', content: t.q },
      { role: 'assistant', content: t.a }
    ]);
    messages.push({ role: 'user', content: q });

    let r;
    try {
      r = await client.beta.messages.create({
        model: 'claude-opus-5-6',
        max_tokens: 4000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        messages
      });
    } catch (e) {
      /* The status only: never the question, and never the error text. */
      console.error('ask: request failed', e instanceof Anthropic.APIError ? e.status : 'other');
      return send(503, { error: 'unavailable' });
    }

    const decline = { answer: 'I can only help with questions about Team Thrive. What would you like to know about the app?', links: [], outcome: 'declined' };
    let reply = null, blocked = null;
    if (r.stop_reason === 'refusal') { reply = decline; blocked = 'refusal'; }
    else if (r.stop_reason === 'end_turn') {
      const text = r.content.filter((b) => b.type === 'text').pop();
      reply = text ? readReply(text.text) : null;
      if (reply && (blocked = problem(reply.answer))) reply = decline;
    }
    if (!reply) return send(503, { error: 'unavailable' });

    const out = { ...reply, state: pack(secret, [...turns, { q, a: reply.answer }], now()) };
    if (tester) { out.blocked = blocked; out.usage = r.usage; }
    send(200, out);
  };
}

const key = process.env.ANTHROPIC_API_KEY;
export default makeHandler({ secret: key, client: key ? new Anthropic({ timeout: 20000, maxRetries: 1 }) : null });
