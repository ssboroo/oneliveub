import { categories } from '../../public/event-categories.mjs';
import { readOfficial, withOfficialEvents } from '../lib/official.mjs';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { initialEvents } from '../data/initial-events.mjs';

const key = 'calendar';
const options = { type: 'json', consistency: 'strong' };
const respond = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
const digest = (value) => createHash('sha256').update(value).digest();

function mergeEvents(stored = []) {
  const byId = new Map(initialEvents.map((event) => [event.id, event]));
  for (const event of stored ?? []) {
    if (event.revision || !byId.has(event.id)) byId.set(event.id, event);
  }
  return [...byId.values()].filter((event) => event.country === 'MN');
}

function readEvent(data) {
  const fields = {};
  for (const [name, max] of Object.entries({
    title: 120, athlete: 90, opponent: 90, country: 2, opponentCountry: 2,
    category: 12, status: 12, year: 4, starts: 16, ends: 10, details: 240, result: 240
  })) {
    fields[name] = typeof data?.[name] === 'string' ? data[name].trim() : '';
    if (fields[name].length > max) throw new Error();
  }

  const { title, athlete, country, opponentCountry, category, status, year, starts, ends, result } = fields;
  if (!title || !athlete || country !== 'MN' ||
      (opponentCountry && !/^[A-Z]{2}$/.test(opponentCountry)) ||
      !Object.hasOwn(categories, category) ||
      !['upcoming', 'live', 'completed'].includes(status) ||
      (status === 'completed' && !result) ||
      (year && !/^20\d{2}$/.test(year)) ||
      (year && starts && !starts.startsWith(year + '-')) ||
      (!starts && !year && status === 'upcoming') ||
      (status === 'live' && !starts)) throw new Error();

  if (starts) {
    const forms = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/;
    if (!forms.test(starts)) throw new Error();
    const date = new Date(starts.length === 10 ? starts + 'T00:00Z' : starts + ':00Z');
    if (date.toISOString().slice(0, starts.length) !== starts) throw new Error();
  }

  if (ends) {
    if (!starts || !/^\d{4}-\d{2}-\d{2}$/.test(ends) || ends < starts.slice(0, 10) ||
        new Date(ends + 'T00:00Z').toISOString().slice(0, 10) !== ends) throw new Error();
  }

  for (const name of ['poster', 'athleteImage', 'opponentImage', 'watch', 'source']) {
    const value = typeof data?.[name] === 'string' ? data[name].trim() : '';
    if (!value) {
      fields[name] = '';
      continue;
    }
    if (value.length > 2048) throw new Error();
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error();
    fields[name] = url.href;
  }

  return fields;
}

export default async function handler(request) {
  try {
    const store = getStore('mongolian-sports');
    if (request.method === 'GET') {
      const [events, official] = await Promise.all([store.get(key, options), readOfficial()]);
      return respond({ events: withOfficialEvents(mergeEvents(events), official) });
    }
    if (request.method !== 'POST') return respond({ error: 'Үйлдэл дэмжигдэхгүй.' }, 405);

    const password = process.env.ADMIN_PASSWORD;
    if (!password) return respond({ error: 'Админ түлхүүр тохируулаагүй байна.' }, 503);
    if (!timingSafeEqual(digest(request.headers.get('authorization') ?? ''), digest('Bearer ' + password))) {
      return respond({ error: 'Админ нууц түлхүүр буруу байна.' }, 401);
    }

    let event;
    let id;
    let revision;
    try {
      const body = await request.text();
      if (body.length > 16000) throw new Error();
      const data = JSON.parse(body);
      event = readEvent(data);
      id = typeof data.id === 'string' ? data.id : '';
      revision = typeof data.revision === 'string' ? data.revision : '';
    } catch {
      return respond({ error: 'Тэмцээний мэдээлэл, огноо болон HTTPS холбоосуудаа шалгана уу.' }, 400);
    }

    const saved = { ...event, id: id || randomUUID(), revision: randomUUID() };
    const official = await readOfficial();
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const current = await store.getWithMetadata(key, options);
      const events = mergeEvents(current?.data);
      const previous = withOfficialEvents(events, official).find((item) => item.id === id);
      if (id && (!previous || (previous.revision ?? '') !== revision)) {
        return respond({ error: 'Бүртгэл шинэчлэгдсэн байна. Дахин сонгоод засна уу.' }, 409);
      }
      const next = [...events.filter((item) => item.id !== saved.id), saved];
      const condition = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
      if ((await store.setJSON(key, next, condition)).modified) return respond({ events: withOfficialEvents(next, official) });
    }
    return respond({ error: 'Түр хүлээгээд дахин хадгална уу.' }, 503);
  } catch (error) {
    console.error('Sports calendar storage failed:', error.message);
    return respond({ error: 'Тэмцээний мэдээлэлд холбогдож чадсангүй.' }, 500);
  }
}
