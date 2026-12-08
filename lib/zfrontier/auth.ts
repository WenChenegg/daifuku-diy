import { createHmac, timingSafeEqual } from 'node:crypto';
export function equal(a: string, b: string) {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export function bearer(header: string | null, secret: string | undefined) {
  return !!secret && secret.length >= 16 && !!header && equal(header, `Bearer ${secret}`);
}
export function webhookValid(body: string, timestamp: string | null, signature: string | null, secret: string | undefined, now = Date.now()) {
  if (!secret || secret.length < 16 || !timestamp || !/^\d{10}$/.test(timestamp) || !signature || !/^sha256=[a-f0-9]{64}$/.test(signature)) return false;
  if (Math.abs(now - Number(timestamp) * 1000) > 300000) return false;
  const expected = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  return equal(signature, `sha256=${expected}`);
}
