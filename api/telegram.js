import { redis,meta,need,keyed,equals,now,TTL,conversion,chatUserData,buildEvent } from '../lib/core.js';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');

  if(req.method!=='POST')
    return res.status(405).json({error:'Method not allowed'});

  if(!equals(req.headers['x-telegram-bot-api-secret-token'],process.env.TELEGRAM_WEBHOOK_SECRET))
    return res.status(403).json({error:'Forbidden'});

  try {
    const update=typeof req.body==='string'?JSON.parse(req.body):req.body;
    const event=conversion(update||{});

    const kind=update?.chat_join_request?'chat_join_request':update?.chat_member?'chat_member':'other';

    console.info('DWG webhook:',kind);

    if(!event){
      console.info('DWG ignored: no conversion');
      return res.status(200).json({ignored:true});
    }

    if(String(event.chat)!==need('TELEGRAM_CHAT_ID')){
      console.info('DWG ignored: chat ID mismatch');
      return res.status(200).json({ignored:true});
    }

    if(!Number.isSafeInteger(event.user)||!Number.isSafeInteger(event.time)||event.time>now()+60||now()-event.time>=TTL){
      console.info('DWG ignored: invalid user or time');
      return res.status(200).json({ignored:true});
    }

    const person=keyed(event.chat+':'+event.user);
    let record,inviteKey;

    if(event.link){
     const match = event.link.match(
  /^https:\/\/t\.me\/(?:\+|joinchat\/)([A-Za-z0-9_-]+)$/
);

const normalizedLink = match
  ? 'https://t.me/+' + match[1]
  : event.link;

const fingerprint = keyed(normalizedLink);
inviteKey = 'dwg:invite:' + fingerprint;

console.info('DWG invite received:', fingerprint.slice(0,16));
console.info('DWG link format:', match ? 'valid' : 'unsupported');

const value = await redis('GET', inviteKey);

console.info('DWG Redis match:', value ? 'YES' : 'NO');

      if(value){
        record=JSON.parse(value);
        const claimKey=inviteKey+':owner';

        await redis('SET',claimKey,person,'NX','EX',TTL);

        if(await redis('GET',claimKey)!==person){
          console.info('DWG ignored: invite already claimed');
          return res.status(200).json({ignored:true});
        }
      }
    }

    const personKey='dwg:person:'+person;

    if(!record&&event.name==='TelegramJoined'&&!event.link){
      const saved=await redis('GET',personKey);
      if(saved)record=JSON.parse(saved);
    }

    if(!record){
      console.info(event.link?'DWG ignored: invite not found in Redis':'DWG ignored: no invite or stored visitor');
      return res.status(200).json({ignored:true});
    }

    if(event.name==='Lead'){
      await redis('SET',personKey,JSON.stringify(record),'EX',Math.max(1,TTL-(now()-record.created)));
    }

    const id=keyed(event.name+':'+person+':'+record.visitor);
    const done='dwg:done:'+event.name+':'+person;

    if(await redis('GET',done)){
      console.info('DWG duplicate:',event.name);
      return res.status(200).json({duplicate:true});
    }

    const lock=done+':lock';
    const lockValue=String(update.update_id)+':'+now();

    if(await redis('SET',lock,lockValue,'NX','EX',30)!=='OK')
      return res.status(503).json({retry:true});

    try{
      await meta(buildEvent(event.name,id,event.time,'chat',chatUserData(record.user)));

      await redis('SET',done,id,'EX',TTL);

      console.info('DWG Meta accepted:',event.name);

    }finally{
      await redis('EVAL',"if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end",1,lock,lockValue);
    }

    return res.status(200).json({ok:true});

  }catch{
    console.warn('Webhook delivery failed; Telegram can retry');
    return res.status(503).json({retry:true});
  }
}
