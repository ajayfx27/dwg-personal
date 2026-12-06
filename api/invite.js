import {validSource} from '../lib/telegram-test.js';
import {count} from '../lib/metrics.js';
import { redis,tg,meta,need,keyed,uuid,now,TTL,userData,getIP,buildEvent } from '../lib/core.js';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  try {
    if(req.headers.origin!==new URL(need('SITE_URL')).origin)return res.status(403).json({error:'Origin not allowed'});
    const b=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(b?.consent!==true||!uuid(b.visitor)||!uuid(b.eventId))return res.status(400).json({error:'Invalid request'});
    const pixelId=need('META_PIXEL_ID');
    if (b.pixelId && b.pixelId !== pixelId) return res.status(409).json({error:'Reload the page'});
    const user=userData(b,req);
    const rateKey='dwg:rate:'+keyed(getIP(req)||'unknown')+':'+Math.floor(now()/60);
    // Atomic rate limiter expires with the minute bucket. Also bound overall bot usage.
    const script="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],120) end; return n";
    const [local,global]=await Promise.all([redis('EVAL',script,1,rateKey),redis('EVAL',script,1,'dwg:global:'+Math.floor(now()/60))]);
    if(local>12||global>120)return res.status(429).json({error:'Try again later'});
    const invite=await tg('createChatInviteLink',{chat_id:need('TELEGRAM_CHAT_ID'),name:'dwg-'+b.eventId.slice(0,16),expire_date:now()+TTL,creates_join_request:true});
    const link=invite?.invite_link;
    if(typeof link!=='string'||!/^https:\/\/t\.me\/\+[A-Za-z0-9_-]+$/.test(link))throw new Error('Invalid invite');
    const fingerprint = keyed(link);
const saved = await redis(
  'SET',
  'dwg:invite:' + fingerprint,
  JSON.stringify({test: validSource(b.test) ? b.test : undefined, user, pixelId, created: now(), visitor: b.visitor}),
  'EX',
  TTL
);

if (saved !== 'OK') {
  throw new Error('Redis save failed');
}

await count('invite_saved', fingerprint);
console.info('DWG invite saved:', fingerprint.slice(0,16));
    // Browser and server copies use identical event name and ID.
    // A Meta click failure must not obstruct the user's invite.
    if(user.client_user_agent)try{await meta(buildEvent('TelegramClick',b.eventId,now(),'website',user));}catch{console.warn('TelegramClick server delivery failed');}
    return res.status(200).json({invite:link});
  } catch {console.warn('Invite setup failed');return res.status(503).json({error:'Invite temporarily unavailable'});}
}
