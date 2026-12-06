import { keyed, redis } from './core.js';

export const testId = 'dec500';
export const campaignIds = ["52579676378348","52579677019948","52579677130948","52579680975548"];
export function validSource(id) { return id === testId || campaignIds.includes(id); }
export function sharedName(id) { return id === testId ? 'DWG-500-shared' : 'DWG-' + id; }
export function reportKey(id) { return 'dwg:{' + id + '}:requests'; }
const recordFirstRequest = `
  if redis.call('HSETNX', KEYS[1], ARGV[1], 1) == 1 then
    redis.call('HINCRBY', KEYS[1], ARGV[2], 1)
  end
  redis.call('EXPIRE', KEYS[1], 7776000)
  return 1`;

export function recordTestRequest(chat, user, route, id) {
  const member = keyed(id + ':' + chat + ':' + user);
  return redis('EVAL', recordFirstRequest, 1, reportKey(id), member, route);
}
