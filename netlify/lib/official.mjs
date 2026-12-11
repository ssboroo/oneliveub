import { createHash } from 'node:crypto';
import { load } from 'cheerio';
import { getStore } from '@netlify/blobs';
import fallback from '../data/official-initial.json' with { type: 'json' };
import roster from '../../public/athletes-data.json' with { type: 'json' };

const storeName = 'rainy-official-sources';
const key = 'latest';
const urls = {
  ijfResults: 'https://ijf.org/members/country/MGL/results',
  ijfCalendar: 'https://ijf.org/members/country/MGL',
  oneNews: 'https://www.onefc.com/feed/',
  oneAthlete: 'https://www.onefc.com/athletes/enkh-orgil-baatarkhuu/',
  uwwCalendar: 'https://uww.org/articles/ranking-series-hosts-2027-zagreb-coralville-ulaanbaatar',
  fibaCalendar: 'https://about.fiba.basketball/en/news/mongolia-to-host-fiba-3x3-asia-cup-2027'
};
const trim = (text) => text.replace(/\s+/g, ' ').trim();
const digest = (text) => createHash('sha256').update(text).digest('hex').slice(0, 20);
const athletes = new Map(roster.map((athlete) => [athlete.id, athlete]));

function dateOf(label) {
  const normalized = label.replace(/([A-Za-z]{3})\s*(\d{1,2}),?\s*(20\d{2})/, '$1 $2, $3');
  const date = new Date(normalized + ' UTC');
  return Number.isFinite(+date) ? date.toISOString().slice(0, 10) : '';
}

export function parseIJFResults(html) {
  const $ = load(html);
  const found = new Map();
  for (const entry of $('a[href^="/judoka/"]').toArray()) {
    const row = $(entry).parent().children();
    if (row.length !== 4 || row[1] !== entry) continue;
    const date = dateOf(trim($(row[0]).children().first().text()));
    const title = trim($(row[0]).children().last().text());
    const id = $(entry).attr('href').split('/').at(-1);
    const position = trim($(row[2]).text());
    const division = trim($(row[3]).text());
    if (!date || !title || !/^\d+$/.test(id) || !position || !division) continue;
    const profile = athletes.get('ijf-' + id);
    const name = profile?.name || trim($(entry).find('span.font-bold').first().text());
    if (!name) continue;
    const eventId = 'ijf-result-' + digest([date, title, id, division].join('|'));
    const result = position.replace(/^(\d+)\. place$/, '$1-р байр') + ' · ' + division;
    found.set(eventId, { id: eventId, title, athlete: name, country: 'MN', category: 'Judo',
      starts: date, status: 'completed', result, source: urls.ijfResults, athleteImage: profile?.photo ?? '',
      athleteId: 'ijf-' + id, official: 'IJF' });
  }
  if (!found.size) throw new Error('No IJF result rows recognised');
  return [...found.values()];
}

export function parseIJFSchedule(html) {
  const $ = load(html);
  const found = new Map();
  for (const item of $('a[href^="/events/"]').toArray()) {
    const card = $(item);
    const href = card.attr('href');
    const text = trim(card.text());
    if (!/Save to calendar/.test(text)) continue;
    const dates = Array.from(text.matchAll(/[A-Z][a-z]{2}\s*\d{1,2}\s*20\d{2}/g), (m) => dateOf(m[0]));
    const title = card.find('img[alt]').first().attr('alt')?.trim();
    if (!title || dates.length < 2 || !dates.every(Boolean) || dates[1] < dates[0]) continue;
    const eventId = href === '/events/gs_mgl2027' ? 'ijf-ulaanbaatar-2027' : 'ijf-calendar-' + digest(href);
    found.set(eventId, { id: eventId, title, starts: dates[0], ends: dates[1], year: dates[0].slice(0, 4), category: 'Judo',
      status: 'upcoming', country: 'MN', athlete: 'Монголын жүдо бөхийн баг', source: 'https://ijf.org' + href, official: 'IJF' });
  }
  if (!found.size) throw new Error('No IJF schedule entries recognised');
  return [...found.values()];
}

export function parseONEFeed(xml) {
  const $ = load(xml, { xml: true });
  const items = $('channel > item').toArray();
  if (!items.length) throw new Error('ONE RSS feed contained no items');
  const news = [];
  const updates = [];
  for (const entry of items) {
    const item = $(entry);
    const title = trim(item.children('title').text());
    const url = trim(item.children('link').text());
    const published = new Date(item.children('pubDate').text());
    const article = item.children('content\\:encoded').text();
    const content = trim(load(article).text());
    if (!title || !/^https:\/\/www\.onefc\.com\/(news|features|videos)\//.test(url) || !Number.isFinite(+published)) continue;
    const localAthlete = /enkh[-– ]orgil|baatarkhuu|narantungalag|jadambaa|shinechagtga|zoltsetseg|purev otgonjargal/i;
    if (!localAthlete.test(title) && !/(mongolia|mongolian)/i.test(title) && !localAthlete.test(content.slice(0, 750))) continue;
    news.push({ title, url, published: published.toISOString(), source: 'ONE Championship' });
    if (url.includes('/the-inner-circle-42-main-event-result-') &&
        /Tang Kai won a unanimous decision over .*Enkh.Orgil Baatarkhuu/i.test(content.slice(0, 550))) {
      updates.push({ id: 'one-inner-circle-42', status: 'completed',
        result: 'Тан Кай шүүгчдийн санал нэгтэй шийдвэрээр ялсан. Аваргын бүс эзэнгүй хэвээр үлдэв.', source: url, official: 'ONE Championship' });
    }
  }
  return { news, updates };
}

export function parseONERecord(html) {
  const text = trim(load(html)('body').text());
  const record = text.match(/Wins\s*-\s*(\d+)\s+Losses\s*-\s*(\d+)/i);
  if (!record) throw new Error('ONE record not recognised');
  const finishes = text.match(/Finishes\s*(\d+)\s*Finish Rate/i);
  return { id: 'enkh-orgil', wins: Number(record[1]), losses: Number(record[2]),
    finishes: finishes ? Number(finishes[1]) : null, url: urls.oneAthlete };
}

export function parseUWWCalendar(html) {
  const body = trim(load(html)('body').text());
  const match = body.match(/Ulaanbaatar,\s*Mongolia\s*\(([A-Z][a-z]+)\s+(\d{1,2})\s*[-–]\s*(\d{1,2}),\s*(2027)\)/);
  if (!match) throw new Error('UWW Ulaanbaatar dates not recognised');
  const [, month, start, end, year] = match;
  return { id: 'uww-ulaanbaatar-2027', starts: dateOf(month + ' ' + start + ', ' + year),
    ends: dateOf(month + ' ' + end + ', ' + year), year, source: urls.uwwCalendar, official: 'UWW' };
}

export function parseFIBACalendar(html) {
  const body = trim(load(html)('body').text());
  const match = body.match(/Mongolia will host the FIBA 3x3 Asia Cup 2027, from ([A-Z][a-z]+\s+\d{1,2}) to ([A-Z][a-z]+\s+\d{1,2})/i);
  if (!match) throw new Error('FIBA Ulaanbaatar dates not recognised');
  return { id: 'fiba-3x3-asia-2027', starts: dateOf(match[1] + ', 2027'), ends: dateOf(match[2] + ', 2027'),
    year: '2027', source: urls.fibaCalendar, official: 'FIBA' };
}

export async function readOfficial() {
  try {
    return await getStore(storeName).get(key, { type: 'json', consistency: 'strong' }) ?? fallback;
  } catch {
    return fallback;
  }
}

export async function syncOfficial() {
  const current = await readOfficial();
  const sources = [
    ['ijfResults', parseIJFResults], ['ijfCalendar', parseIJFSchedule],
    ['oneNews', parseONEFeed], ['oneAthlete', parseONERecord],
    ['uwwCalendar', parseUWWCalendar], ['fibaCalendar', parseFIBACalendar]
  ];
  const checkedAt = new Date().toISOString();
  const result = await Promise.allSettled(sources.map(async ([name, parse]) => {
    const response = await fetch(urls[name], { headers: { 'User-Agent': 'Mozilla/5.0 RAINY-SPORTS-calendar' },
      signal: AbortSignal.timeout(8500) });
    if (!response.ok) throw new Error(name + ' HTTP ' + response.status);
    return parse(await response.text());
  }));
  const accumulated = { ...current, sources: { ...current.sources } };
  for (const [index, entry] of result.entries()) {
    const [name] = sources[index];
    accumulated.sources[name] = { ...accumulated.sources[name], checkedAt, ok: entry.status === 'fulfilled' };
    if (entry.status !== 'fulfilled') {
      console.error('Official data source unavailable:', name, entry.reason.message);
      continue;
    }
    accumulated.sources[name].updatedAt = checkedAt;
    if (name === 'ijfResults') {
      const items = new Map([...(current.ijfResults ?? []), ...entry.value].map((e) => [e.id, e]));
      accumulated.ijfResults = [...items.values()].sort((a,b) => b.starts.localeCompare(a.starts)).slice(0, 450);
    } else if (name === 'oneNews') {
      const news = new Map([...(current.oneNews ?? []), ...entry.value.news].map((item) => [item.url, item]));
      accumulated.oneNews = [...news.values()].sort((a,b) => b.published.localeCompare(a.published)).slice(0, 30);
      const updates = new Map([...(current.oneUpdates ?? []), ...entry.value.updates].map((item) => [item.id, item]));
      accumulated.oneUpdates = [...updates.values()];
    } else {
      accumulated[name] = entry.value;
    }
  }
  await getStore(storeName).setJSON(key, accumulated);
  return accumulated.sources;
}

export function withOfficialEvents(events, snapshot) {
  const merged = new Map(events.map((event) => [event.id, event]));
  for (const event of snapshot.ijfCalendar ?? []) {
    const saved = merged.get(event.id);
    if (!saved) merged.set(event.id, event);
  }
  for (const event of [...(snapshot.ijfCalendar ?? []), snapshot.uwwCalendar, snapshot.fibaCalendar].filter(Boolean)) {
    const saved = merged.get(event.id);
    if (saved && !saved.revision && saved.status === 'upcoming' && event.starts && event.ends) merged.set(event.id,
      { ...saved, starts: event.starts, ends: event.ends, year: event.year, source: event.source, official: event.official });
  }
  for (const event of snapshot.ijfResults ?? []) {
    if (!merged.has(event.id)) merged.set(event.id, event);
  }
  for (const result of snapshot.oneUpdates ?? []) {
    const saved = merged.get(result.id);
    if (saved && saved.status !== 'completed' && /the inner circle 42/i.test(saved.title) &&
        saved.athlete === 'Б. Энх-Оргил') {
      merged.set(result.id, { ...saved, ...result });
    }
  }
  return [...merged.values()];
}
