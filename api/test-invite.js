import { randomUUID } from 'node:crypto';
import { redis, tg, need } from '../lib/core.js';
import { sharedName, testId, validSource } from '../lib/telegram-test.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.method !== 'GET') return res.status(405).end();
  const source = req.query.source ?? testId;
  if (!validSource(source)) return res.status(400).end();
  const key = 'dwg:' + source + ':shared-invite';
  const lock = key + ':lock';
  const nonce = randomUUID();
  try {
    let link = await redis('GET', key);
    if (!link && await redis('SET', lock, nonce, 'NX', 'EX', 30) === 'OK') {
      try {
        link = await redis('GET', key);
        if (!link) {
          const invite = await tg('createChatInviteLink', {chat_id: need('TELEGRAM_CHAT_ID'), name: sharedName(source), creates_join_request: true});
          link = invite.invite_link;
          if (!/^https:\/\/t\.me\/\+[A-Za-z0-9_-]+$/.test(link)) throw new Error('Invalid invite');
          await redis('SET', key, link);
        }
      } finally {
        await redis('EVAL', "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end", 1, lock, nonce);
      }
    }
    if (!link) link = await redis('GET', key);
    if (link) return res.redirect(302, link);
  } catch { console.warn('Test invite temporarily unavailable'); }
  res.setHeader('Retry-After', '2');
  return res.status(503).send('Please refresh in a moment to open Telegram.');
}
