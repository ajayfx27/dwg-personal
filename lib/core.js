import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
export const TTL = 7 * 86400;
export const now = () => Math.floor(Date.now()/1000);
export const hash = s => createHash('sha256').update(String(s)).digest('hex');
export const keyed = s => createHmac('sha256', need('TRACKING_SECRET')).update(String(s)).digest('hex');
export function need(key) {const val=process.env[key];if(!val) throw new Error('Missing '+key);return val;}
export function equals(a,b) {if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export const uuid = x => typeof x==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(x);
export function cookieId(value,type) {
  if(typeof value!=='string'||value.length>650)return '';
  const pattern=type==='fbc'?/^fb\.\d+\.\d{10,16}\.[A-Za-z0-9_-]{1,500}$/:/^fb\.\d+\.\d{10,16}\.\d{1,30}$/;
  return pattern.test(value)?value:'';
}
export function getIP(req) {
  const ip=String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return isIP(ip)?ip:'';
}
export async function jsonFetch(url, options, label) {
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(4500)});
  let data;try{data=await response.json();}catch{throw new Error(label+' invalid response');}
  if(!response.ok||data.error||data.ok===false)throw new Error(label+' request failed ('+response.status+')');
  return data;
}
export async function redis(...args){
  const data=await jsonFetch((process.env.KV_REST_API_URL || need('UPSTASH_REDIS_REST_URL')),{
    method:'POST',headers:{Authorization:'Bearer '+(process.env.KV_REST_API_TOKEN || need('UPSTASH_REDIS_REST_TOKEN')),'Content-Type':'application/json'},
    body:JSON.stringify(args)
  },'Redis');
  return data.result;
}
export async function tg(method,body){
  const data=await jsonFetch('https://api.telegram.org/bot'+need('TELEGRAM_BOT_TOKEN')+'/'+method,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  },'Telegram');
  return data.result;
}
export async function meta(event){
  const id=need('META_PIXEL_ID'),version=process.env.META_GRAPH_VERSION || 'v25.0';
  if(!/^\d+$/.test(id)||!/^v\d+\.\d+$/.test(version))throw new Error('Invalid Meta config');
  const data=await jsonFetch('https://graph.facebook.com/'+version+'/'+id+'/events',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+need('META_ACCESS_TOKEN')},
    body:JSON.stringify({data:[event],...(process.env.META_TEST_EVENT_CODE?{test_event_code:process.env.META_TEST_EVENT_CODE}:{})})
  },'Meta');
  if(data.events_received!==1)throw new Error('Meta event not accepted');
}
export function buildEvent(name,id,time,source,user){
  const event={event_name:name,event_id:id,event_time:time,action_source:source,user_data:user};
  if(source==='website')event.event_source_url=new URL('/',need('SITE_URL')).href;
  return event;
}
export function userData(body,req){
  const result={external_id:hash(body.visitor)};
  for(const key of ['fbc','fbp']){const value=cookieId(body[key],key);if(value)result[key]=value;}
  const ip=getIP(req),ua=req.headers['user-agent'];
  if(ip)result.client_ip_address=ip;
  if(typeof ua==='string'&&ua.length<=1024)result.client_user_agent=ua;
  return result;
}
export function chatUserData(user) {
  // Website identifiers from the consented visit; do not pass stale browser IP/UA
  // as if they came from Telegram. Never transfer a Telegram account ID.
  return Object.fromEntries(Object.entries(user).filter(([key])=>['external_id','fbc','fbp'].includes(key)));
}
export function membership(member){return ['member','administrator','creator'].includes(member?.status)||(member?.status==='restricted'&&member.is_member===true);}
export function conversion(update){
  const j=update.chat_join_request;
  if(j)return {name:'Lead',chat:j.chat?.id,user:j.from?.id,link:j.invite_link?.invite_link,time:j.date};
  const m=update.chat_member;
  if(m&&!membership(m.old_chat_member)&&membership(m.new_chat_member))return {name:'TelegramJoined',chat:m.chat?.id,user:m.new_chat_member?.user?.id,link:m.invite_link?.invite_link,time:m.date};
  return null;
}
