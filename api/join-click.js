import { need, redis } from '../lib/core.js';

const increment = `redis.call('HINCRBY', KEYS[1], ARGV[1], 1)
redis.call('EXPIRE', KEYS[1], 7776000)
return 1`;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  try {
    if (req.headers.origin !== new URL(need('SITE_URL')).origin) return res.status(403).end();
    const choice = req.query.choice;
    if (choice !== 'tracked' && choice !== 'untracked') return res.status(400).end();
    const day = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
    await redis('EVAL', increment, 1, 'dwg:daily:{' + day + '}', 'join_click_' + choice);
    return res.status(204).end();
  } catch {
    return res.status(503).end();
  }
}
