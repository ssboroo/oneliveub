import { eventPoster } from './event-posters.mjs';

const api = '/.netlify/functions/events';
const byId = (id) => document.getElementById(id);
const filters = byId('eventFilters');
const yearSelect = byId('eventYear');
const athleteCards = byId('athleteCards');
const cards = byId('eventCards');
const notice = byId('eventNotice');
const dialog = byId('eventAdmin');
const form = byId('eventForm');
const feedback = byId('eventAdminNotice');
const save = byId('saveEvent');
const editFields = ['title', 'category', 'status', 'athlete', 'country', 'opponent', 'opponentCountry',
  'athleteImage', 'opponentImage', 'poster', 'watch', 'source', 'result', 'year', 'ends', 'details'];
const categories = { ONE: 'ONE', UFC: 'UFC', Boxing: 'Boxing', Judo: 'Judo', Wrestling: 'Чөлөөт бөх', Basketball: 'Сагсан бөмбөг', Hockey: 'Хоккей', Other: 'Бусад' };
const states = { upcoming: 'Товлогдсон', live: '● LIVE', completed: 'Дууссан' };
const dateFormat = new Intl.DateTimeFormat('mn-MN', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Ulaanbaatar'
});
let events;
let category = '';
let state = '';
let year = '2027';
let requestVersion = 0;
let revision = '';

function node(tag, classes, text) {
  const element = document.createElement(tag);
  element.className = classes;
  if (text !== undefined) element.textContent = text;
  return element;
}

function filterGroup(options, label, change) {
  const group = node('div', 'flex flex-wrap gap-1.5');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', label);
  for (const [value, title] of options) {
    const button = node('button', 'event-filter rounded-full border border-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-200', title);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(!value));
    button.addEventListener('click', () => {
      for (const sibling of group.children) sibling.setAttribute('aria-pressed', String(sibling === button));
      change(value);
      render();
    });
    group.append(button);
  }
  filters.append(group);
}

filterGroup([['', 'Бүх спорт'], ...Object.entries(categories)], 'Спорт', (value) => { category = value; });
filterGroup([['', 'Бүгд'], ['upcoming', 'Хуваарь'], ['live', 'LIVE'], ['completed', 'Үр дүн']], 'Төлөв', (value) => {
  state = value;
  if (value !== yearSelect.dataset.state) {
    year = value === 'completed' || value === 'live' ? '' : value === 'upcoming' ? '2027' : year;
    yearSelect.value = year;
    yearSelect.dataset.state = value;
  }
});
yearSelect.addEventListener('change', () => {
  year = yearSelect.value;
  render();
});

function image(src, classes, alt) {
  const photo = node('img', classes);
  photo.alt = alt;
  photo.loading = 'lazy';
  photo.decoding = 'async';
  photo.referrerPolicy = 'no-referrer';
  if (src) photo.src = src;
  return photo;
}

function participant(name, country, portrait) {
  const person = node('div', 'event-person flex min-w-0 items-center gap-2.5');
  const placeholder = node('span', '', Array.from(name)[0] ?? '–');
  placeholder.dataset.portrait = '';
  placeholder.setAttribute('aria-hidden', 'true');
  if (portrait) {
    const photo = image(portrait, 'shrink-0', name);
    photo.dataset.portrait = '';
    photo.addEventListener('error', () => photo.replaceWith(placeholder), { once: true });
    person.append(photo);
  } else {
    person.append(placeholder);
  }

  const details = node('div', 'min-w-0');
  details.append(node('p', 'break-words text-sm font-bold text-white', name));
  if (country) {
    const code = node('div', 'mt-1 flex items-center gap-1.5 text-[10px] font-semibold text-zinc-400');
    const flag = image('https://flagcdn.com/w40/' + country.toLowerCase() + '.png', 'h-3 w-4 rounded-sm object-cover', '');
    flag.addEventListener('error', () => flag.remove(), { once: true });
    code.append(flag, country);
    details.append(code);
  }
  person.append(details);
  return person;
}

function updateCountdowns() {
  for (const element of cards.querySelectorAll('[data-start]')) {
    if (element.dataset.dateOnly === 'yes') {
      const todayInUlaanbaatar = Math.floor((Date.now() + 8 * 3600000) / 86400000);
      const targetCalendarDay = Math.floor((Number(element.dataset.start) + 8 * 3600000) / 86400000);
      const days = targetCalendarDay - todayInUlaanbaatar;
      const label = days > 0 ? days + ' өдөр үлдлээ' : days === 0 ? 'Товлосон өдөр өнөөдөр' : 'Эхлэх тов өнгөрсөн';
      if (element.textContent !== label) element.textContent = label;
      continue;
    }
    const seconds = Math.ceil((Number(element.dataset.start) - Date.now()) / 1000);
    if (seconds <= 0) {
      if (element.textContent !== 'Товлосон цаг болсон') element.textContent = 'Товлосон цаг болсон';
      continue;
    }
    const days = Math.floor(seconds / 86400);
    const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
      .map((value) => String(value).padStart(2, '0')).join(':');
    const text = (days ? days + ' өдөр · ' : '') + clock;
    if (element.textContent !== text) element.textContent = text;
  }
}

function eventCard(event) {
  const article = node('article', 'event-card');
  const cover = node('div', 'event-cover');
  const artwork = eventPoster(event);
  if (artwork) {
    const photo = image(artwork.src, '', event.title);
    photo.addEventListener('error', () => photo.remove(), { once: true });
    cover.append(photo);
    if (artwork.credit) cover.append(node('span', 'event-art-credit', artwork.credit));
  }
  const badges = node('div', 'event-badges');
  const status = node('span', '', states[event.status]);
  status.dataset.state = event.status;
  badges.append(node('span', '', categories[event.category]), status);
  cover.append(badges);
  const body = node('div', 'flex flex-1 flex-col gap-3 p-4');
  body.append(node('h3', 'text-base font-extrabold leading-tight text-white', event.title));
  if (event.starts) {
    const datetime = event.starts.length > 10;
    const date = new Date((datetime ? event.starts + ':00' : event.starts + 'T00:00:00') + '+08:00');
    const clock = datetime ? ' · ' + event.starts.slice(11, 16) : '';
    const end = event.ends ? new Date(event.ends + 'T00:00:00+08:00') : null;
    const range = end ? ' — ' + dateFormat.format(end) : '';
    const time = node('time', 'text-xs text-zinc-400', dateFormat.format(date) + clock + range);
    time.dateTime = datetime ? event.starts + ':00+08:00' : event.starts;
    body.append(time);
    if (event.status === 'upcoming') {
      const countdown = node('div', 'text-sm font-extrabold tabular-nums text-sky-300');
      countdown.setAttribute('aria-label', 'Эхлэх хүртэлх хугацаа');
      countdown.setAttribute('role', 'timer');
      countdown.dataset.start = String(+date);
      countdown.dataset.dateOnly = datetime ? 'no' : 'yes';
      body.append(countdown);
    }
  } else if (event.status === 'upcoming') {
    body.append(node('p', 'text-xs font-semibold text-sky-300', 'Огноо хүлээгдэж байна'));
  }
  if (event.details) body.append(node('p', 'text-xs leading-relaxed text-zinc-400', event.details));

  const lineup = node('div', 'grid gap-2 border-t border-zinc-800 pt-3');
  lineup.append(participant(event.athlete, event.country, event.athleteImage));
  if (event.opponent) lineup.append(participant(event.opponent, event.opponentCountry, event.opponentImage));
  body.append(lineup);
  if (event.result) body.append(node('p', 'rounded-lg bg-emerald-950/55 px-3 py-2 text-sm font-semibold text-emerald-200', event.result));

  const links = node('div', 'mt-auto flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold');
  if (event.watch) {
    const watch = node('a', 'rounded-lg bg-sky-500 px-3 py-2 text-black hover:bg-sky-400',
      event.status === 'completed' ? 'Бичлэг үзэх ↗' : 'Дамжуулалт үзэх ↗');
    watch.href = event.watch;
    watch.target = '_blank';
    watch.rel = 'noopener noreferrer';
    links.append(watch);
  } else if (event.status === 'live') {
    const watch = node('a', 'rounded-lg bg-red-600 px-3 py-2 text-white', 'Шууд үзэх');
    watch.href = '#watch';
    links.append(watch);
  }

  if (event.source) {
    const source = node('a', 'text-zinc-400 hover:text-white', 'Эх сурвалж ↗');
    source.href = event.source;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    links.append(source);
  }
  if (links.childElementCount) body.append(links);
  article.append(cover, body);
  return article;
}

const profiles = [
  { name: 'Б. Энх-Оргил', category: 'ONE', stats: 'ONE-д 7 ялалт, 2 ялагдал · 5 хугацаанаас өмнөх ялалт', source: 'https://www.onefc.com/athletes/enkh-orgil-baatarkhuu/' },
  { name: 'Д. Батгэрэл', category: 'UFC', stats: 'Мэргэжлийн MMA · 12 ялалт, 5 ялагдал, 0 тэнцээ', source: 'https://www.ufc.com/athlete/batgerel-danaa' },
  { name: 'Б. Баасанхүү', category: 'Judo', stats: '−48 кг · 2024 оны дэлхийн аварга, Парисын олимпын мөнгө', source: 'https://www.ijf.org/judoka/65319/overview' },
  { name: 'Э. Цэндбаатар', category: 'Boxing', stats: 'Рио 2016 · 56 кг-ын шөвгийн найм', source: 'https://www.iba.sport/wp-content/uploads/2021/06/Boxing2016-Rio-2016-Olympic-Games-Results-Book.pdf#page=102' }
];

function eventYear(event) {
  return event.starts?.slice(0, 4) || event.year || '';
}

let lastProfileEvents;
function renderAthletes() {
  if (lastProfileEvents === events) return;
  lastProfileEvents = events;
  const knownNames = new Set(profiles.map(({ name }) => name));
  const others = new Map();
  for (const record of events) {
    if (record.country !== 'MN' || record.status !== 'completed' || knownNames.has(record.athlete)) continue;
    if (!others.has(record.athlete)) {
      others.set(record.athlete, { name: record.athlete, category: record.category });
    }
  }
  athleteCards.replaceChildren(...[...profiles, ...others.values()].map((profile) => {
    const records = events.filter((event) => event.country === 'MN' && event.athlete === profile.name);
    const history = records.filter((event) => event.status === 'completed')
      .sort((a, b) => (b.starts || '').localeCompare(a.starts || ''));
    const card = node('article', 'rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4');
    card.append(participant(profile.name, 'MN', records.find((event) => event.athleteImage)?.athleteImage));
    if (profile.stats) {
      card.append(node('p', 'mt-3 text-sm font-semibold text-sky-200', profile.stats));
    }
    const details = node('details', 'mt-3 border-t border-zinc-800 pt-3');
    details.append(node('summary', 'cursor-pointer text-sm font-semibold text-white', 'Бүртгэгдсэн үр дүн · ' + history.length));
    const list = node('ul', 'mt-2 space-y-2');
    for (const event of history) {
      const item = node('li', 'rounded-lg bg-zinc-950/70 p-2.5 text-xs text-zinc-300');
      const title = event.title + (event.opponent ? ' · ' + event.opponent : '');
      item.append(node('p', 'font-semibold text-white', title));
      if (event.starts) item.append(node('p', 'mt-0.5 text-zinc-400', event.starts.slice(0, 10)));
      item.append(node('p', 'mt-1', event.result));
      list.append(item);
    }
    details.append(list);
    if (profile.source) {
      const source = node('a', 'mt-3 inline-block text-xs font-semibold text-sky-300 hover:underline', 'Албан ёсны дэлгэрэнгүй ↗');
      source.href = profile.source;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      details.append(source);
    }
    card.append(details);
    return card;
  }));
}

function render() {
  if (!events) return;
  const rank = { live: 0, upcoming: 1, completed: 2 };
  const options = [...new Set(['2027', ...events.map(eventYear).filter(Boolean)])].sort().reverse();
  if (yearSelect.options.length !== options.length + 1 ||
      options.some((value, i) => yearSelect.options[i]?.value !== value)) {
    yearSelect.replaceChildren(...options.map((value) => new Option(value, value)), new Option('Бүх он', ''));
    yearSelect.value = year;
  }
  const visible = events.filter((event) =>
    event.country === 'MN' && (!category || event.category === category) &&
    (!state || event.status === state) && (!year || eventYear(event) === year));
  visible.sort((a, b) => rank[a.status] - rank[b.status] ||
    (a.status === 'upcoming' ? (a.starts || '9999').localeCompare(b.starts || '9999') : b.starts.localeCompare(a.starts)));
  cards.replaceChildren(...visible.map(eventCard));
  notice.hidden = visible.length > 0;
  notice.textContent = 'Энэ сонголтод тэмцээн бүртгэгдээгүй байна.';
  updateCountdowns();
  renderAthletes();
}

async function refresh() {
  const version = ++requestVersion;
  try {
    const response = await fetch(api, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (version !== requestVersion || JSON.stringify(events) === JSON.stringify(data.events)) return;
    events = data.events;
    render();
  } catch {
    if (!events) {
      notice.textContent = 'Тэмцээнүүдийг ачаалж чадсангүй. Дахин холбогдож байна…';
    }
  }
}

function selectEvent(id) {
  const selected = events?.find((event) => event.id === id);
  for (const field of editFields) {
    form.elements[field].value = selected?.[field] ?? (field === 'country' ? 'MN' :
      field === 'category' ? 'ONE' : field === 'status' ? 'upcoming' : '');
  }
  form.elements.date.value = selected?.starts.slice(0, 10) ?? '';
  form.elements.time.value = selected?.starts.slice(11) ?? '';
  revision = selected?.revision ?? '';
}

function fillChoices() {
  const select = form.elements.existing;
  const previous = select.value;
  select.replaceChildren(new Option('Шинэ тэмцээн', ''), ...(events ?? []).map((event) => new Option(event.title + ' · ' + event.athlete, event.id)));
  select.value = previous || '';
}

byId('openEventAdmin').addEventListener('click', () => {
  byId('adminModal').classList.add('hidden');
  form.elements.password.value = byId('adminPassInput').value;
  byId('adminPassInput').value = '';
  feedback.textContent = '';
  fillChoices();
  selectEvent(form.elements.existing.value);
  dialog.showModal();
});

byId('closeEventAdmin').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => { form.elements.password.value = ''; });
form.elements.existing.addEventListener('change', () => {
  selectEvent(form.elements.existing.value);
  feedback.textContent = '';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (save.disabled) return;
  const { existing, password, date, time, ...record } = Object.fromEntries(new FormData(form));
  record.country = record.country.toUpperCase();
  record.opponentCountry = record.opponentCountry.toUpperCase();
  record.starts = date && time ? date + 'T' + time : date;
  if (record.status === 'upcoming' && !date && !record.year) {
    feedback.textContent = 'Эхлэх огноо эсвэл тэмцээний оныг оруулна уу.';
    return;
  }
  save.disabled = true;
  feedback.textContent = 'Хадгалж байна…';
  try {
    const response = await fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + password },
      body: JSON.stringify({ ...record, id: existing, revision }), signal: AbortSignal.timeout(12000)
    });
    const data = await response.json();
    if (!response.ok) {
      feedback.textContent = data.error ?? 'Хадгалах үед алдаа гарлаа.';
      if (response.status === 409) {
        await refresh();
        fillChoices();
        selectEvent(existing);
      }
      return;
    }
    requestVersion += 1;
    events = data.events;
    fillChoices();
    form.elements.existing.value = existing || events.at(-1).id;
    selectEvent(form.elements.existing.value);
    render();
    feedback.textContent = 'Хадгаллаа.';
  } catch {
    feedback.textContent = 'Хадгалалтыг баталгаажуулж чадсангүй.';
  } finally {
    save.disabled = false;
  }
});

refresh();
setInterval(updateCountdowns, 1000);
setInterval(() => { if (!document.hidden) refresh(); }, 15000);
