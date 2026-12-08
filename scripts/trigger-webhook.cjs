const { createHmac } = require('node:crypto');
const endpoint = process.argv[2];
const secret = process.env.ZF_WEBHOOK_SECRET;
if (!endpoint || !secret) { console.error('Set ZF_WEBHOOK_SECRET; run node scripts/trigger-webhook.cjs https://your-domain/api/webhooks/zfrontier'); process.exit(1); }
const body = JSON.stringify({ event: 'sync' });
const timestamp = String(Math.floor(Date.now() / 1000));
const signature = 'sha256=' + createHmac('sha256', secret).update(timestamp + '.' + body).digest('hex');
fetch(endpoint, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json', 'X-ZF-Timestamp': timestamp, 'X-ZF-Signature': signature }, body, signal: AbortSignal.timeout(65000) })
  .then(async response => { console.log(response.status, await response.text()); if (!response.ok) process.exitCode = 1; })
  .catch(() => { console.error('Webhook request failed'); process.exitCode = 1; });
