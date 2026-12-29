/* Temporary: checks what the site's own Vercel sign-in can reach. Needs the
   test code, and never returns the sign-in token. Remove after setup. */
import { createHash, timingSafeEqual } from 'node:crypto';

export const config = { maxDuration: 60 };
const TEST_HASH = '11cac70ac1be2f3046c5cba713339423d6c08e4bb175bd8af48c66c3414e1f21';
const GW = 'https://ai-gateway.vercel.sh';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const code = req.headers['x-ask-test'];
  if (typeof code !== 'string' || !timingSafeEqual(createHash('sha256').update(code).digest(), Buffer.from(TEST_HASH, 'hex'))) return res.status(404).json({ error: 'not_found' });
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  const out = { signedIn: Boolean(token), from: process.env.AI_GATEWAY_API_KEY ? 'key' : req.headers['x-vercel-oidc-token'] ? 'header' : process.env.VERCEL_OIDC_TOKEN ? 'env' : 'none', plan: undefined };
  const hide = (s) => (token ? s.split(token).join('[token]') : s);
  const get = async (path, body) => {
    try {
      const t = Date.now();
      const r = await fetch(GW + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(25000) });
      return { status: r.status, ms: Date.now() - t, text: hide(await r.text()) };
    } catch (e) { return { status: 0, text: e.name }; }
  };
  const b = req.body || {};
  if (b.models) { const r = await get('/v1/models'); out.models = r.status === 200 ? JSON.parse(r.text) : r; }
  if (b.credits) out.credits = await get('/v1/credits');
  if (Array.isArray(b.chat)) out.chat = await Promise.all(b.chat.slice(0, 12).map(async (c) => ({ model: c.model, ...(await get(c.path === 'messages' ? '/v1/messages' : '/v1/chat/completions', (({ path, ...rest }) => rest)(c))) })));
  res.status(200).json(out);
}
