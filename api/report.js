import {reportKey, testId, campaignIds} from '../lib/telegram-test.js';
import {equals, redis} from '../lib/core.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'GET') return res.status(405).end();
  const token = process.env.DWG_REPORT_TOKEN;
  if (!token || !equals(req.headers.authorization, 'Bearer ' + token)) return res.status(403).end();
  const day = req.query.date || new Date(Date.now() + 19800000).toISOString().slice(0,10);
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return res.status(400).end();
  try {
    const pairs = await redis('HGETALL', 'dwg:daily:{' + day + '}');
    const counts = {};
    for (let i = 0; i < pairs.length; i += 2) counts[pairs[i]] = Number(pairs[i+1]);
    const entries = await Promise.all([testId, ...campaignIds].map(async id => {
      const [shared, tracked] = (await redis('HMGET', reportKey(id), 'shared', 'tracked')).map(Number);
      return [id, {shared, tracked, total: shared + tracked}];
    }));
    const campaignsLifetime = Object.fromEntries(entries);
    return res.json({day,timezone:'Asia/Kolkata',counts,test500Lifetime:campaignsLifetime[testId],campaignsLifetime});
  } catch {
    return res.status(503).json({error:'Counters unavailable'});
  }
}
