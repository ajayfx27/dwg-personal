import { keyed, redis } from './core.js';

export const testId = 'dec500';
export const sharedName = 'DWG-500-shared';
export const reportKey = 'dwg:{dec500}:requests';
const recordFirstRequest = `
  if redis.call('HSETNX', KEYS[1], ARGV[1], 1) == 1 then
    redis.call('HINCRBY', KEYS[1], ARGV[2], 1)
  end
  redis.call('EXPIRE', KEYS[1], 7776000)
  return 1`;

export function recordTestRequest(chat, user, route) {
  const member = keyed(testId + ':' + chat + ':' + user);
  return redis('EVAL', recordFirstRequest, 1, reportKey, member, route);
}
