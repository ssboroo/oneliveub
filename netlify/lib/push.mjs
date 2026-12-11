import { createHash } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import webpush from 'web-push';

export const pushStore = () => getStore('rainy-push');
const key = 'identity';
const readOptions = { type: 'json', consistency: 'strong' };

export async function vapidKeys(store = pushStore()) {
  const existing = await store.get(key, readOptions);
  if (existing) return existing;
  const keys = webpush.generateVAPIDKeys();
  const { modified } = await store.setJSON(key, keys, { onlyIfNew: true });
  return modified ? keys : await store.get(key, readOptions);
}

export function validateSubscription(input) {
  const endpoint = input?.endpoint;
  const { p256dh, auth } = input?.keys ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 1500 ||
      typeof p256dh !== 'string' || !/^[A-Za-z0-9_-]{87}$/.test(p256dh) ||
      typeof auth !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(auth)) throw new Error('Invalid subscription');
  const url = new URL(endpoint);
  const allowed = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'];
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.hash ||
      !(allowed.includes(url.hostname) || url.hostname.endsWith('.notify.windows.com') ||
      url.hostname.endsWith('.web.push.apple.com'))) throw new Error('Unknown push provider');
  return { endpoint: url.href, keys: { p256dh, auth } };
}

export function subscriptionKey(subscription) {
  return 'sub_' + createHash('sha256').update(subscription.endpoint).update('\0').update(subscription.keys.auth).digest('hex');
}

export function remindersFor(events, now = Date.now()) {
  return events.flatMap((event) => {
    if (event.status !== 'upcoming' || !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(event.starts ?? '')) return [];
    const timed = event.starts.length > 10;
    const start = Date.parse(event.starts + (timed ? ':00+08:00' : 'T00:00:00+08:00'));
    const due = start - (timed ? 30 * 60000 : 4 * 3600000);
    if (now < due || now >= start || now - due > 20 * 60000) return [];
    return [{ key: event.id + '|' + event.starts, title: event.title,
      body: timed ? 'Эхлэх цаг Улаанбаатарын цагаар ' + event.starts.slice(11) : 'Маргаашийн хуваарьт байна.',
      url: '/#events' }];
  });
}

export async function dispatchDue(events) {
  const reminders = remindersFor(events);
  if (!reminders.length) return 0;
  const store = pushStore();
  const keys = await store.get(key, readOptions);
  if (!keys) return 0;
  let sent = 0;
  const send = async ({ key: id }) => {
    const current = await store.getWithMetadata(id, readOptions);
    if (!current?.data) return;
    const record = current.data;
    const delivered = new Set(record.delivered);
    let changed = false;
    for (const item of reminders) {
      if (delivered.has(item.key)) continue;
      try {
        await webpush.sendNotification(record.subscription, JSON.stringify(item), {
          TTL: 900,
          timeout: 3500,
          vapidDetails: { subject: 'https://oneliveub.netlify.app', ...keys }
        });
        delivered.add(item.key);
        changed = true;
        sent++;
      } catch (error) {
        if ([404, 410].includes(error.statusCode)) {
          await store.delete(id);
          return;
        }
        console.error('Schedule notification delivery failed:', error.statusCode ?? error.code ?? 'unknown');
      }
    }
    if (changed) {
      await store.setJSON(id, { ...record, delivered: [...delivered].slice(-80) }, { onlyIfMatch: current.etag });
    }
  };

  for await (const page of store.list({ prefix: 'sub_', paginate: true })) {
    for (let offset = 0; offset < page.blobs.length; offset += 12) {
      await Promise.allSettled(page.blobs.slice(offset, offset + 12).map(send));
    }
  }
  return sent;
}
