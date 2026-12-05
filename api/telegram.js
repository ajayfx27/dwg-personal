import { redis,meta,need,keyed,equals,now,TTL,conversion,chatUserData,buildEvent } from '../lib/core.js';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
  if(!equals(req.headers['x-telegram-bot-api-secret-token'],process.env.TELEGRAM_WEBHOOK_SECRET))return res.status(403).json({error:'Forbidden'});
  try {
    const update=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const event=conversion(update||{});
    if(!event||String(event.chat)!==need('TELEGRAM_CHAT_ID')||!Number.isSafeInteger(event.user)||!Number.isSafeInteger(event.time)||event.time>now()+60||now()-event.time>=TTL)return res.status(200).json({ignored:true});
    const person=keyed(event.chat+':'+event.user);
    let record,inviteKey;
    if(event.link){
      inviteKey='dwg:invite:'+keyed(event.link);
      const value=await redis('GET',inviteKey);
      if(value){
        record=JSON.parse(value);
        // A shared invitation cannot attribute several Telegram accounts to one visitor.
        const claimKey=inviteKey+':owner';
        await redis('SET',claimKey,person,'NX','EX',TTL);
        if(await redis('GET',claimKey)!==person)return res.status(200).json({ignored:true});
      }
    }
    const personKey='dwg:person:'+person;
    if(!record&&event.name==='TelegramJoined'&&!event.link){
      const saved=await redis('GET',personKey);
      if(saved)record=JSON.parse(saved);
    }
    if(!record)return res.status(200).json({ignored:true});
    if(event.name==='Lead')await redis('SET',personKey,JSON.stringify(record),'EX',Math.max(1,TTL-(now()-record.created)));
    // Count one Lead and one Joined per Telegram account per seven-day window.
    const id=keyed(event.name+':'+person+':'+record.visitor);
    const done='dwg:done:'+event.name+':'+person;
    if(await redis('GET',done))return res.status(200).json({duplicate:true});
    const lock=done+':lock';
    const lockValue=String(update.update_id)+':'+now();
    if(await redis('SET',lock,lockValue,'NX','EX',30)!=='OK')return res.status(503).json({retry:true});
    try{
      // The conversion occurred in Telegram, not on our website.
      await meta(buildEvent(event.name,id,event.time,'chat',chatUserData(record.user)));
      await redis('SET',done,id,'EX',TTL);
    }finally{
      await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",1,lock,lockValue);
    }
    return res.status(200).json({ok:true});
  } catch {console.warn('Webhook delivery failed; Telegram can retry');return res.status(503).json({retry:true});}
}
