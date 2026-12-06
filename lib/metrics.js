import {redis} from './core.js';

const COUNT_ONCE = `
  if redis.call('SET', KEYS[2], '1', 'NX', 'EX', 604800) then
    redis.call('HINCRBY', KEYS[1], ARGV[1], 1)
    redis.call('EXPIRE', KEYS[1], 7776000)
  end
  return 1`;

// Counters are best effort. Never retry a Meta delivery because counting failed.
export async function count(metric, operation) {
  const day = new Date(Date.now() + 19800000).toISOString().slice(0,10);
  const bucket = 'dwg:daily:{' + day + '}';
  try {
    await redis('EVAL', COUNT_ONCE, 2, bucket, bucket + ':' + metric + ':' + operation, metric);
  } catch {
    console.warn('DWG daily counter unavailable');
  }
}
