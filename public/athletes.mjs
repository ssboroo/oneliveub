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

const editorialPortraits = {
  'enkh-orgil': '/rainy/stats-enkh.webp',
  'tsendbaatar': '/rainy/stats-tsendbaatar.webp',
  'ijf-25493': '/rainy/stats-enkhriilen.webp',
  'uww-tulga': '/rainy/stats-tulga.webp'
};

function portrait(athlete, eager = false) {
  const placeholder = element('span', 'initials', athlete.name.split(' ').at(-1).slice(0, 2).toUpperCase());
  placeholder.setAttribute('aria-hidden', 'true');
  const artwork = editorialPortraits[athlete.id];
  const image = (src, alt) => {
    const img = element('img', '');
    img.loading = eager ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.alt = alt;
    img.src = src;
    return img;
  };

  function originalPhoto() {
    if (!athlete.photo) return placeholder;
    const img = image(athlete.photo, athlete.name);
    img.addEventListener('error', () => img.replaceWith(placeholder), { once: true });
    return img;
  }

  function standardPhoto() {
    const tile = athlete.portraitTile;
    if (!tile) return originalPhoto();
    const frame = element('span', 'standard-portrait');
    const picture = image('/rainy/' + tile.file, athlete.name);
    picture.style.setProperty('--portrait-x', String(tile.col * -100) + '%');
    picture.style.setProperty('--portrait-y', String(tile.row * -100) + '%');
    picture.addEventListener('error', () => frame.replaceWith(originalPhoto()), { once: true });
    frame.append(picture);
    return frame;
  }

  if (!artwork) return standardPhoto();
  const img = image(artwork, athlete.name + ' · AI хөрөг');
  img.addEventListener('error', () => img.replaceWith(standardPhoto()), { once: true });
  return img;
}

const rankAuthority = (athlete) => athlete.rank?.authority || athlete.authority;

function metric(athlete) {
  const block = element('div', 'metric');
  if (athlete.rank) {
    block.append(element('strong', '', '#' + athlete.rank.position + ' · ' + rankAuthority(athlete)),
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
  if (editorialPortraits[athlete.id]) image.append(element('span', 'portrait-credit', 'AI хөрөг'));
  const content = element('div', 'card-content');
  content.append(element('h3', '', athlete.name), element('p', 'latin', athlete.latin), metric(athlete),
    element('span', 'card-action', 'Статистик үзэх →'));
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
      rankAuthority(a).localeCompare(rankAuthority(b)) ||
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
  if (event.athleteId) return event.athleteId === athlete.id;
  return [athlete.name, athlete.latin, ...(athlete.aliases ?? [])]
    .some((name) => normalize(name) === normalize(event.athlete ?? ''));
}

function scheduledSection(athlete) {
  const section = element('section', 'detail-section');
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

function historyFor(athlete) {
  const eventResults = (calendar ?? []).filter((event) => matches(event, athlete) && event.status === 'completed')
    .map((event) => [event.starts?.slice(0, 10) ?? '', event.title, event.result, event.source]);
  return [...eventResults, ...(athlete.results ?? [])].sort((a, b) => b[0].localeCompare(a[0]));
}

function resultSection(athlete, limit) {
  const section = element('section', 'detail-section');
  section.append(element('h3', '', limit ? 'Сүүлийн үр дүн' : 'Бүртгэгдсэн үр дүн'));
  const history = historyFor(athlete);
  if (!history.length) section.append(element('p', 'detail-muted', 'Дэлгэрэнгүй үр дүнг холбооны профайлаас үзнэ үү.'));

  const list = element('ol', 'result-list');
  for (const [date, title, result, url] of history.slice(0, limit ?? history.length)) {
    const row = element('li', 'result-row');
    const details = element('div', 'result-content');
    if (date) {
      const time = element('time', 'result-date', date);
      time.dateTime = date;
      row.append(time);
    }
    details.append(element('strong', '', title), element('p', 'result-outcome', result));
    if (url) details.append(external('Эх сурвалж', url));
    row.append(details);
    list.append(row);
  }
  if (history.length) section.append(list);
  if (!limit && athlete.resultsUrl) section.append(external('Холбооны бүрэн үр дүн', athlete.resultsUrl));
  return section;
}

function recordChart(athlete) {
  const record = athlete.stats.find(([label, value]) =>
    /ялалт\s*\/\s*ялагдал/i.test(label) && /^\d+\s*[-–—]\s*\d+(?:\s*[-–—]\s*\d+)?$/.test(value));
  if (!record) return null;
  const [label, value] = record;
  const counts = value.split(/[-–—]/).map(Number);
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (!total) return null;

  const section = element('section', 'detail-section record-section');
  section.append(element('h3', '', 'Ялалт ба ялагдал'), element('p', 'detail-muted', label));
  const chart = element('div', 'record-chart');
  chart.setAttribute('aria-hidden', 'true');
  const legend = element('ul', 'record-legend');
  const captions = ['Ялалт', 'Ялагдал', 'Тэнцээ'];
  for (const [index, count] of counts.entries()) {
    const color = 'record-color-' + index;
    if (count) {
      const slice = element('span', color);
      slice.style.flexGrow = count;
      chart.append(slice);
    }
    const item = element('li', '');
    item.append(element('span', 'record-dot ' + color), element('span', '', captions[index]), element('strong', '', String(count)));
    legend.append(item);
  }
  section.append(chart, legend);
  return section;
}

function statsOverview(athlete) {
  const panel = element('div', 'profile-overview');
  const grid = element('dl', 'stat-grid');
  function addMetric(label, value, caption) {
    const box = element('div', 'stat-tile');
    box.append(element('dt', '', label), element('dd', '', value));
    if (caption) box.append(element('span', 'stat-caption', caption));
    grid.append(box);
  }

  if (athlete.rank) addMetric('Дэлхийн чансаа', '#' + athlete.rank.position,
    [rankAuthority(athlete), athlete.rank.discipline, athlete.rank.asOf].filter(Boolean).join(' · '));
  for (const [label, value] of athlete.stats) addMetric(label, value);
  panel.append(grid);

  const record = recordChart(athlete);
  if (record) panel.append(record);
  panel.append(resultSection(athlete, 3));
  return panel;
}

let activeProfileTab = 'overview';

function renderProfileTab() {
  const panel = byId('profilePanel');
  if (!selected || !panel) return;
  for (const tab of detail.querySelectorAll('[data-profile-section]')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.profileSection === activeProfileTab));
  }
  const contents = activeProfileTab === 'results' ? resultSection(selected) :
    activeProfileTab === 'schedule' ? scheduledSection(selected) : statsOverview(selected);
  panel.replaceChildren(contents);
  updateTimers();
}

function showProfile(athlete) {
  const head = element('header', 'detail-head');
  const names = element('div', 'profile-identity');
  const heading = element('h2', '', athlete.name);
  heading.id = 'detailName';
  names.append(element('p', 'profile-kicker', 'Монгол · ' + athlete.sport + ' · ' + athlete.authority),
    heading, element('p', 'detail-muted', athlete.latin));
  const sources = element('div', 'profile-sources');
  sources.append(external(athlete.authority + ' профайл', athlete.source));
  if (athlete.rankingUrl) sources.append(external('Чансааны эх сурвалж', athlete.rankingUrl));
  names.append(sources);
  const image = element('div', 'profile-photo');
  image.append(portrait(athlete, true));
  if (editorialPortraits[athlete.id]) image.append(element('span', 'portrait-credit', 'AI хөрөг'));
  head.append(names, image);

  const tabs = element('div', 'profile-tabs');
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Тамирчны мэдээлэл');
  for (const [key, label] of [['overview', 'Тойм'], ['results', 'Бүх үр дүн'], ['schedule', 'Хуваарь']]) {
    const button = element('button', '', label);
    button.type = 'button';
    button.dataset.profileSection = key;
    button.setAttribute('aria-controls', 'profilePanel');
    button.addEventListener('click', () => {
      activeProfileTab = key;
      renderProfileTab();
    });
    tabs.append(button);
  }

  const panel = element('div', 'detail-body');
  panel.id = 'profilePanel';
  detail.replaceChildren(head, tabs, panel);
  renderProfileTab();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}

function syncProfile() {
  selected = athletes.find((athlete) => '#' + athlete.id === location.hash);
  if (selected) {
    activeProfileTab = 'overview';
    showProfile(selected);
  }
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
  if (selected) renderProfileTab();
}

try {
  const [response, official] = await Promise.all([
    fetch('/athletes-data.json', { signal: AbortSignal.timeout(8000) }),
    fetch('/.netlify/functions/official', { signal: AbortSignal.timeout(4000) })
      .then((item) => item.ok ? item.json() : null).catch(() => null)
  ]);
  if (!response.ok) throw new Error();
  athletes = await response.json();
  const record = official?.record;
  const person = athletes.find((athlete) => athlete.id === record?.id);
  if (person && Number.isInteger(record.wins) && Number.isInteger(record.losses)) {
    person.stats = person.stats.map(([label, value]) => {
      if (label.includes('ялалт/ялагдал')) return [label, record.wins + '–' + record.losses];
      if (label === 'Хугацаанаас өмнө дуусгасан ялалт' && Number.isInteger(record.finishes)) {
        return [label, String(record.finishes)];
      }
      return [label, value];
    });
  }
  const sports = [...new Set(athletes.map((athlete) => athlete.sport))].sort((a, b) => a.localeCompare(b, 'mn'));
  sport.append(...sports.map((label) => new Option(label, label)));
  renderDirectory();
  syncProfile();
  loadCalendar();
  setInterval(() => { if (!document.hidden) loadCalendar(); }, 60000);
} catch {
  byId('directoryCount').textContent = 'Лавлахыг ачаалж чадсангүй. Хуудсаа шинэчлээд дахин оролдоорой.';
}
