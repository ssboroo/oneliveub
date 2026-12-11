import { pushStore, subscriptionKey, validateSubscription, vapidKeys } from '../lib/push.mjs';

const answer = (value, status = 200) =>
  Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });

export default async (request) => {
  try {
    const store = pushStore();
    if (request.method === 'GET') return answer({ publicKey: (await vapidKeys(store)).publicKey });
    if (request.method !== 'POST' && request.method !== 'DELETE') return answer({ error: 'Method not allowed' }, 405);
    const origin = request.headers.get('origin');
    if (origin !== new URL(request.url).origin) return answer({ error: 'Origin not allowed' }, 403);

    let subscription;
    try {
      const body = await request.text();
      if (body.length > 4096) throw new Error();
      subscription = validateSubscription(JSON.parse(body));
    } catch {
      return answer({ error: 'Invalid subscription' }, 400);
    }

    const key = subscriptionKey(subscription);
    if (request.method === 'DELETE') await store.delete(key);
    else await store.setJSON(key, { subscription, delivered: [] }, { onlyIfNew: true });
    return answer({ ok: true });
  } catch {
    return answer({ error: 'Notification service unavailable' }, 503);
  }
};
