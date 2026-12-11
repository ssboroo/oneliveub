const byId = (id) => document.getElementById(id);
const search = byId('athleteSearch');
const sport = byId('athleteSport');
const sort = byId('athleteSort');
const cards = byId('directoryCards');
const dialog = byId('athleteDetail');
const detail = byId('detailBody');
const localDate = new Intl.DateTimeFormat('mn-MN', {
  timeZone: 'Asia/Ulaanbaatar', month: 'long', day: 'numeric', year: 'numeric'
});
const normalize = (value) => value.toLocaleLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const query = new URLSearchParams(location.search);
search.value = query.get('q') || '';
if (query.get('sort') === 'rank') sort.value = 'rank';
let athletes = [];
let calendar;
let calendarFailed = false;
let selected;

function element(tag, className, label) {
  const result = document.createElement(tag);
  result.className = className;
  if (label !== undefined) result.textContent = label;
  return result;
}

function portrait(athlete, decorative = false) {
  const placeholder = element('span', 'initials', athlete.name.split(' ').at(-1).slice(0, 2).toUpperCase());
  placeholder.setAttribute('aria-hidden', 'true');
  if (!athlete.photo) return placeholder;
  const img = element('img', '');
  img.src = athlete.photo;
  img.alt = decorative ? '' : athlete.name;
  img.loading = decorative ? 'eager' : 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.addEventListener('error', () => img.replaceWith(placeholder), { once: true });
  return img;
}

function metric(athlete) {
  const block = element('div', 'metric');
  if (athlete.rank) {
    block.append(element('strong', '', '#' + athlete.rank.position + ' · ' + athlete.authority),
      element('small', '', athlete.rank.discipline));
  } else {
    const [label, value] = athlete.stats[0] ?? ['Дэлгэрэнгүй', athlete.authority];
    block.append(element('strong', '', value), element('small', '', label));
  }
  return block;
}

function createCard(athlete) {
  const card = element('a', 'card');
  card.href = '#' + athlete.id;
  const image = element('div', 'card-photo');
  image.append(portrait(athlete), element('span', 'tag', athlete.sport));
  const content = element('div', 'card-content');
  content.append(element('h3', '', athlete.name), element('p', 'latin', athlete.latin), metric(athlete),
    element('span', 'card-action', 'Профайл үзэх ↗'));
  card.append(image, content);
  return card;
}

function renderDirectory() {
  const words = normalize(search.value).split(' ').filter(Boolean);
  const visible = athletes.filter((athlete) => {
    const searchable = normalize([athlete.name, athlete.latin, athlete.sport, athlete.authority].join(' '));
    return (!sport.value || athlete.sport === sport.value) && words.every((word) => searchable.includes(word));
  });
  if (sort.value === 'name') visible.sort((a, b) => a.name.localeCompare(b.name, 'mn'));
  if (sort.value === 'rank') {
    visible.sort((a, b) => a.sport.localeCompare(b.sport, 'mn') ||
      a.authority.localeCompare(b.authority) ||
      (a.rank?.position ?? Infinity) - (b.rank?.position ?? Infinity));
  }
  byId('directoryCount').textContent = visible.length + ' / ' + athletes.length + ' тамирчин';
  byId('directoryEmpty').hidden = visible.length !== 0;
  cards.replaceChildren(...visible.map(createCard));
}

function external(label, url) {
  const link = element('a', 'text-link', label + ' ↗');
  link.href = url;
  link.rel = 'noopener noreferrer';
  link.target = '_blank';
  return link;
}

function dateFor(value) {
  return new Date((value.length === 10 ? value + 'T00:00:00' : value + ':00') + '+08:00');
}

function eventDate(event) {
  if (!event.starts) return 'Огноо хүлээгдэж байна';
  return localDate.format(dateFor(event.starts)) + (event.starts.length > 10 ? ' · ' + event.starts.slice(11, 16) : '');
}

function updateTimers() {
  for (const label of detail.querySelectorAll('[data-countdown]')) {
    const value = label.dataset.countdown;
    const start = +dateFor(value);
    const now = Date.now();
    let output = 'Товлосон цаг болсон';
    if (value.length === 10) {
      const ubDay = (ms) => Math.floor((ms + 8 * 3600000) / 86400000);
      const days = ubDay(start) - ubDay(now);
      output = days > 0 ? days + ' өдөр үлдлээ' : days === 0 ? 'Өнөөдөр' : 'Товлосон өдөр өнгөрсөн';
    } else if (start > now) {
      const seconds = Math.ceil((start - now) / 1000);
      const days = Math.floor(seconds / 86400);
      const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
        .map((part) => String(part).padStart(2, '0')).join(':');
      output = (days ? days + ' өдөр · ' : '') + clock;
    }
    if (label.textContent !== output) label.textContent = output;
  }
}

function matches(event, athlete) {
  if (event.country !== 'MN') return false;
  return [athlete.name, athlete.latin, ...(athlete.aliases ?? [])]
    .some((name) => normalize(name) === normalize(event.athlete ?? ''));
}

function scheduledSection(athlete) {
  const section = element('section', '');
  section.append(element('h3', '', 'Дараагийн тэмцээн'));
  const dayStart = Date.now() - ((Date.now() + 8 * 3600000) % 86400000);
  const next = (calendar ?? []).filter((event) => {
    if (!matches(event, athlete) || event.status === 'completed') return false;
    if (!event.starts || event.status === 'live') return true;
    return event.starts.length === 10 ? +dateFor(event.ends || event.starts) >= dayStart :
      +dateFor(event.starts) > Date.now();
  }).sort((a, b) => (a.starts || '9999').localeCompare(b.starts || '9999'));
  if (!next.length) {
    section.append(element('p', 'detail-muted', calendarFailed ? 'Хуваарь ачаалж чадсангүй.' :
      calendar ? 'Энэ тамирчны дараагийн тэмцээн бүртгэгдээгүй байна.' : 'Хуваарь ачаалж байна…'));
  } else {
    const list = element('ul', '');
    for (const event of next) {
      const row = element('li', '');
      row.append(element('strong', '', event.title + (event.opponent ? ' · ' + event.opponent : '')),
        element('small', '', eventDate(event)));
      if (event.status === 'live') row.append(element('small', '', '● LIVE'));
      if (event.status === 'upcoming' && event.starts) {
        const timer = element('small', '');
        timer.dataset.countdown = event.starts;
        timer.setAttribute('role', 'timer');
        row.append(timer);
      }
      if (event.watch) row.append(external('Дамжуулалт үзэх', event.watch));
      list.append(row);
    }
    section.append(list);
  }
  const schedule = element('a', 'text-link', 'Монголын баг, тамирчдын нэгдсэн хуваарь ↗');
  schedule.href = '/#events';
  section.append(schedule);
  return section;
}

function resultSection(athlete) {
  const section = element('section', '');
  section.append(element('h3', '', 'Бүртгэгдсэн үр дүн'));
  const eventResults = (calendar ?? []).filter((event) => matches(event, athlete) && event.status === 'completed')
    .map((event) => [event.starts?.slice(0, 10) ?? '', event.title, event.result, event.source]);
  const history = [...eventResults, ...(athlete.results ?? [])]
    .sort((a, b) => b[0].localeCompare(a[0]));
  if (!history.length) section.append(element('p', 'detail-muted', 'Дэлгэрэнгүй үр дүнг холбооны профайлаас үзнэ үү.'));
  const list = element('ul', '');
  for (const [date, title, result, url] of history) {
    const row = element('li', '');
    row.append(element('strong', '', title), element('small', '', [date, result].filter(Boolean).join(' · ')));
    if (url) row.append(external('Үр дүнгийн эх сурвалж', url));
    list.append(row);
  }
  if (history.length) section.append(list);
  if (athlete.resultsUrl) section.append(external('Холбооны бүрэн үр дүн', athlete.resultsUrl));
  return section;
}

function showProfile(athlete) {
  const head = element('header', 'detail-head');
  const names = element('div', '');
  const heading = element('h2', '', athlete.name);
  heading.id = 'detailName';
  names.append(element('p', 'detail-muted', 'Монгол · ' + athlete.sport),
    heading, element('p', 'detail-muted', athlete.latin));
  head.append(portrait(athlete), names);

  const body = element('div', 'detail-body');
  const stats = element('section', '');
  stats.append(element('h3', '', 'Чансаа ба үзүүлэлт'));
  if (athlete.rank) {
    stats.append(element('p', '', '#' + athlete.rank.position + ' · ' + athlete.authority + ' · ' + athlete.rank.discipline));
    if (athlete.rank.asOf) stats.append(element('p', 'detail-muted', 'Чансааны огноо · ' + athlete.rank.asOf));
  } else {
    stats.append(element('p', 'detail-muted', 'Чансааны баталгаатай тоо хараахан бүртгэгдээгүй.'));
  }
  const summary = element('ul', '');
  for (const [label, value] of athlete.stats) {
    summary.append(element('li', '', label + ' · ' + value));
  }
  stats.append(summary, external(athlete.authority + ' албан ёсны профайл', athlete.source));
  if (athlete.rankingUrl) stats.append(document.createElement('br'), external('Дэлхийн чансааны бүртгэл', athlete.rankingUrl));

  body.append(stats, scheduledSection(athlete), resultSection(athlete));
  detail.replaceChildren(head, body);
  updateTimers();
  if (!dialog.open) dialog.showModal();
}

function syncProfile() {
  selected = athletes.find((athlete) => '#' + athlete.id === location.hash);
  if (selected) showProfile(selected);
  else if (dialog.open) dialog.close();
}

byId('closeAthlete').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  if (selected && location.hash === '#' + selected.id) history.replaceState(null, '', location.pathname + location.search);
  selected = undefined;
});
window.addEventListener('hashchange', syncProfile);
search.addEventListener('input', renderDirectory);
sport.addEventListener('change', renderDirectory);
sort.addEventListener('change', renderDirectory);
setInterval(() => { if (dialog.open) updateTimers(); }, 1000);

async function loadCalendar() {
  try {
    const response = await fetch('/.netlify/functions/events', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    calendar = (await response.json()).events;
    calendarFailed = false;
  } catch {
    calendarFailed = !calendar;
  }
  if (selected) {
    const active = detail.querySelector('.detail-body section:nth-child(2)');
    if (active) active.replaceWith(scheduledSection(selected));
    const results = detail.querySelector('.detail-body section:nth-child(3)');
    if (results) results.replaceWith(resultSection(selected));
    updateTimers();
  }
}

try {
  const response = await fetch('/athletes-data.json', { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error();
  athletes = await response.json();
  const sports = [...new Set(athletes.map((athlete) => athlete.sport))].sort((a, b) => a.localeCompare(b, 'mn'));
  sport.append(...sports.map((label) => new Option(label, label)));
  byId('heroPhotos').replaceChildren(...['enkh-orgil', 'ijf-25493', 'uww-tulga']
    .map((id) => athletes.find((athlete) => athlete.id === id)).filter(Boolean).map((athlete) => portrait(athlete, true)));
  renderDirectory();
  syncProfile();
  loadCalendar();
  setInterval(() => { if (!document.hidden) loadCalendar(); }, 60000);
} catch {
  byId('directoryCount').textContent = 'Лавлахыг ачаалж чадсангүй. Хуудсаа шинэчлээд дахин оролдоорой.';
}
