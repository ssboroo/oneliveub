import { createHmac, randomUUID } from 'node:crypto';
import { getStore } from '@netlify/blobs';

const key = 'recent';
const headers = { 'Cache-Control': 'no-store' };
const respond = (data, status = 200) => Response.json(data, { status, headers });

export default async function handler(request, context) {
  const { method } = request;
  if (method !== 'GET' && method !== 'POST') {
    return respond({ error: 'Үйлдэл дэмжигдэхгүй.' }, 405);
  }

  try {
    const store = getStore('live-chat');
    const readOptions = { type: 'json', consistency: 'strong' };
    if (method === 'GET') {
      const messages = await store.get(key, readOptions);
      return respond({ messages: (messages ?? []).map(({ id, name, text, sentAt }) => ({ id, name, text, sentAt })) });
    }

    let payload;
    try {
      const body = await request.text();
      if (body.length > 4096) return respond({ error: 'Зурвас хэт урт байна.' }, 413);
      payload = JSON.parse(body);
    } catch {
      return respond({ error: 'Зурвасын мэдээлэл буруу байна.' }, 400);
    }

    const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
    const text = typeof payload?.text === 'string' ? payload.text.trim() : '';
    if (!name || name.length > 24 || !text || text.length > 300) {
      return respond({ error: 'Нэрээ 24, зурвасаа 300 хүртэлх тэмдэгтээр бичнэ үү.' }, 400);
    }

    const password = process.env.ADMIN_PASSWORD;
    const sender = context?.ip && password
      ? createHmac('sha256', password).update(context.ip).digest('hex')
      : null;
    const id = randomUUID();

    // Concurrent submissions retry against the latest version of the chat.
    for (let attempt = 0; attempt < 7; attempt += 1) {
      const current = await store.getWithMetadata(key, readOptions);
      const messages = current?.data ?? [];
      const sentAt = Date.now();
      if (sender && messages.some((item) => item.sender === sender && sentAt - item.sentAt < 2500)) {
        return respond({ error: 'Түр хүлээгээд дараагийн зурвасаа илгээнэ үү.' }, 429);
      }
      const message = { id, name, text, sentAt };
      const writeOptions = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
      const { modified } = await store.setJSON(
        key,
        [...messages.slice(-59), { ...message, sender }],
        writeOptions
      );
      if (modified) return respond({ message }, 201);
    }

    return respond({ error: 'Чат ачаалалтай байна. Дахин оролдоно уу.' }, 503);
  } catch (error) {
    console.error('Chat storage failed:', error.message);
    return respond({ error: 'Чатад холбогдож чадсангүй.' }, 500);
  }
}
