import { categories } from './event-categories.mjs';
import { portrait as athletePortrait } from './portraits.mjs';
import { createCountdown, updateCountdowns } from './countdown.mjs';
import { eventPoster } from './event-posters.mjs';

const api = '/.netlify/functions/events';
const byId = (id) => document.getElementById(id);
const yearSelect = byId('eventYear');
const athleteCards = byId('athleteCards');
const featured = byId('featuredEvent');
const cards = byId('eventCards');
const notice = byId('eventNotice');
const dialog = byId('eventAdmin');
const form = byId('eventForm');
const feedback = byId('eventAdminNotice');
const save = byId('saveEvent');
const editFields = ['title', 'category', 'status', 'athlete', 'country', 'opponent', 'opponentCountry',
  'athleteImage', 'opponentImage', 'poster', 'watch', 'source', 'result', 'year', 'ends', 'details'];
const states = { upcoming: 'Товлогдсон', live: '● LIVE', completed: 'Дууссан' };
const dateFormat = new Intl.DateTimeFormat('mn-MN', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Ulaanbaatar'
});
let events;
let category = '';
let year = '';
let requestVersion = 0;
let revision = '';

function node(tag, classes, text) {
  const element = document.createElement(tag);
  element.className = classes;
  if (text !== undefined) element.textContent = text;
  return element;
}

const sportSelect = byId('eventSport');
sportSelect.replaceChildren(new Option('Бүх спорт', ''), ...Object.entries(categories)
  .map(([value, title]) => new Option(title, value)));
sportSelect.addEventListener('change', () => {
  category = sportSelect.value;
  render();
});
form.elements.category.replaceChildren(...Object.entries(categories)
  .map(([value, title]) => new Option(title, value)));
const includePast = byId('includePastEvents');
includePast.addEventListener('change', render);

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

function eventCard(event, featuredCard = false) {
  const article = node('article', 'event-card' + (featuredCard ? ' event-featured' : ''));
  article.dataset.eventId = event.id;
  const cover = node('div', 'event-cover');
  const artwork = eventPoster(event);
  if (artwork) {
    const photo = image(artwork.src, '', event.title);
    photo.addEventListener('error', () => photo.remove(), { once: true });
    cover.append(photo);
    if (artwork.credit) cover.append(node('span', 'event-art-credit', artwork.credit));
  }
  const badges = node('div', 'event-badges');
  const state = event.status === 'upcoming' && !remainingEvent(event, Date.now()) ? 'completed' : event.status;
  const status = node('span', '', state === 'upcoming' && !event.starts ? 'Тов хүлээгдэж байна' : states[state]);
  status.dataset.state = state;
  badges.append(node('span', '', categories[event.category]), status);
  cover.append(badges);
  const body = node('div', 'event-card-body flex flex-1 flex-col gap-3 p-4');
  if (featuredCard) body.append(node('p', 'event-next-label', 'Хамгийн ойрын тов'));
  body.append(node('h3', 'text-base font-extrabold leading-tight text-white', event.title));
  if (event.starts) {
    const datetime = event.starts.length > 10;
    const date = new Date((datetime ? event.starts + ':00' : event.starts + 'T00:00:00') + '+08:00');
    const clock = datetime ? ' · ' + event.starts.slice(11, 16) : '';
    const end = event.ends ? new Date(event.ends + 'T00:00:00+08:00') : null;
    const range = end && event.ends !== event.starts ? ' — ' + dateFormat.format(end) : '';
    const time = node('time', 'text-xs text-zinc-400', dateFormat.format(date) + clock + range);
    time.dateTime = datetime ? event.starts + ':00+08:00' : event.starts;
    body.append(time);
    if (state === 'upcoming') {
      const countdown = createCountdown(event.starts);
      if (countdown) {
        const label = event.session || (datetime ? 'Эхлэх хүртэл' : 'Эхлэх цаг зарлагдаагүй');
        body.append(node('p', 'countdown-caption', label), countdown);
      }
    }
  } else if (event.status === 'upcoming') {
    body.append(node('p', 'text-xs font-semibold text-sky-300', 'Огноо хүлээгдэж байна'));
  }
  if (event.period || event.location) body.append(node('p', 'text-xs text-sky-200', event.period || event.location));
  if (event.details) body.append(node('p', 'text-xs leading-relaxed text-zinc-400', event.details));

  const lineup = node('div', 'grid gap-2 border-t border-zinc-800 pt-3');
  if (event.participation === 'pending') {
    lineup.append(node('p', 'text-xs text-zinc-300', 'Монголын оролцоо баталгаажаагүй'));
  } else {
    lineup.append(participant(event.athlete, event.country, event.athleteImage));
  }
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

function eventYear(event) {
  return event.starts?.slice(0, 4) || event.year || '';
}

function remainingEvent(event, now) {
  if (!event) return false;
  if (event.status === 'live') return true;
  if (event.status !== 'upcoming') return false;
  if (!event.starts) return true;
  const lastDay = event.ends || event.starts;
  if (lastDay.length === 16) return Date.parse(lastDay + ':00+08:00') > now;
  return Date.parse(lastDay + 'T23:59:59+08:00') > now;
}

async function loadAthletePreview() {
  try {
    const response = await fetch('/athletes-data.json', { signal: AbortSignal.timeout(6500) });
    if (!response.ok) return;
    const athletes = await response.json();
    athleteCards.replaceChildren(...athletes.slice(0, 8).map((athlete) => {
      const card = node('a', 'focus-athlete-card');
      card.href = '/athletes.html#' + athlete.id;
      const photo = athletePortrait(athlete);
      const info = node('div', '');
      info.append(node('h3', '', athlete.name), node('p', '', athlete.sport));
      if (athlete.rank) info.append(node('strong', '', '#' + athlete.rank.position + ' · ' + (athlete.rank.authority || athlete.authority)));
      card.append(photo, info);
      return card;
    }));
    byId('athleteDirectoryLink').textContent = 'Бүх ' + athletes.length + ' тамирчны статистик →';
  } catch {
    // The directory link remains available if the preview cannot load.
  }
}

function render() {
  if (!events) return;
  const now = Date.now();
  const upcoming = events.filter((event) => event.country === 'MN' && (
    remainingEvent(event, now) || (includePast.checked &&
      (event.starts?.slice(0, 7) === '2026-12' || event.ends?.slice(0, 7) === '2026-12' ||
        eventYear(event) === '2027'))
  ));
  const options = [...new Set(upcoming.map(eventYear).filter(Boolean))].sort().reverse();
  if (yearSelect.options.length !== options.length + 1 ||
      options.some((value, i) => yearSelect.options[i]?.value !== value)) {
    yearSelect.replaceChildren(...options.map((value) => new Option(value, value)), new Option('Бүх он', ''));
    if (year && !options.includes(year)) year = '';
    yearSelect.value = year;
  }
  const visible = upcoming.filter((event) => (!category || event.category === category) && (!year || eventYear(event) === year));
  visible.sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') ||
    (a.starts || '9999').localeCompare(b.starts || '9999'));
  const first = visible.find((event) => event.starts && remainingEvent(event, now) && event.participation !== 'pending');
  featured.replaceChildren(...(first ? [eventCard(first, true)] : []));
  cards.replaceChildren(...visible.filter((event) => event !== first).map((event) => eventCard(event)));
  notice.hidden = visible.length > 0;
  notice.textContent = 'Энэ сонголтод тэмцээн бүртгэгдээгүй байна.';
  updateCountdowns(document);
}

async function refresh() {
  const version = ++requestVersion;
  try {
    const response = await fetch(api, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (version !== requestVersion) return;
    if (JSON.stringify(events) === JSON.stringify(data.events)) {
      const visibleId = featured.firstElementChild?.dataset.eventId;
      if (visibleId && !remainingEvent(events.find((event) => event.id === visibleId), Date.now())) render();
      return;
    }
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
  form.elements.date.value = selected?.starts?.slice(0, 10) ?? '';
  form.elements.time.value = selected?.starts?.slice(11) ?? '';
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
setInterval(() => updateCountdowns(document), 1000);
loadAthletePreview();
setInterval(() => { if (!document.hidden) refresh(); }, 15000);
