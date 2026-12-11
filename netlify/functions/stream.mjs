import { createHash, timingSafeEqual } from 'node:crypto';
import { getStore } from '@netlify/blobs';
import { defaultConfig, parseSource } from '../../public/source.mjs';

const headers = { 'Cache-Control': 'no-store' };
const respond = (data, status = 200) => Response.json(data, { status, headers });
const digest = (value) => createHash('sha256').update(value).digest();

export default async function handler(request) {
  try {
    if (request.method === 'GET') {
      const stream = await getStore('broadcast').get('current', {
        type: 'json',
        consistency: 'strong'
      });
      return respond(stream ?? defaultConfig);
    }

    if (request.method !== 'PUT') return respond({ error: 'Арга дэмжигдэхгүй.' }, 405);

    const password = process.env.ADMIN_PASSWORD;
    if (!password) return respond({ error: 'Netlify дээр ADMIN_PASSWORD тохируулаагүй байна.' }, 503);
    const credentials = request.headers.get('authorization') ?? '';
    if (!timingSafeEqual(digest(credentials), digest('Bearer ' + password))) {
      return respond({ error: 'Админ нууц түлхүүр буруу байна.' }, 401);
    }

    let config;
    try {
      const body = await request.text();
      if (body.length > 8192) return respond({ error: 'Мэдээлэл хэт урт байна.' }, 413);
      const data = JSON.parse(body);
      const title = typeof data?.title === 'string' ? data.title.trim() : '';
      const streamUrl = typeof data?.streamUrl === 'string' ? data.streamUrl.trim() : '';
      if (!title || title.length > 160 || !streamUrl || streamUrl.length > 4096) {
        return respond({ error: 'Гарчиг болон дамжуулалтын линкээ шалгана уу.' }, 400);
      }
      parseSource(streamUrl);
      config = { title, streamUrl: new URL(streamUrl).href };
    } catch {
      return respond({ error: 'Зөв HTTPS холбоос оруулна уу.' }, 400);
    }

    await getStore('broadcast').setJSON('current', config);
    return respond(config);
  } catch (error) {
    console.error('Broadcast storage failed:', error.message);
    return respond({ error: 'Дамжуулалтын тохиргоонд холбогдож чадсангүй.' }, 500);
  }
}
