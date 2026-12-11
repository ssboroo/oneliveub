import { eventPoster } from './event-posters.mjs';

const byId = (id) => document.getElementById(id);
const startOfToday = () => Math.floor((Date.now() + 8 * 3600000) / 86400000) * 86400000 - 8 * 3600000;
const day = new Intl.DateTimeFormat('mn-MN', { month: '2-digit', day: '2-digit', timeZone: 'Asia/Ulaanbaatar' });
const eventDate = (value) => new Date(value + (value.length === 10 ? 'T00:00:00' : ':00') + '+08:00');

function node(tag, className, label) {
  const element = document.createElement(tag);
  element.className = className;
  if (label !== undefined) element.textContent = label;
  return element;
}

async function loadSchedule() {
  const list = byId('rainySchedule');
  try {
    const response = await fetch('/.netlify/functions/events', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const { events } = await response.json();
    const today = startOfToday();
    const next = events.filter((item) => item.status === 'live' ||
      (item.status === 'upcoming' && item.starts && +eventDate(item.ends || item.starts) >= today))
      .sort((a, b) => Number(b.status === 'live') - Number(a.status === 'live') || a.starts.localeCompare(b.starts));
    const live = next.some((item) => item.status === 'live');
    byId('liveStatusText').textContent = live ? '● LIVE' : 'ДАМЖУУЛАЛТ';
    if (!next.length) {
      list.replaceChildren(node('p', 'rainy-note', 'Дараагийн тов зарлагдахыг хүлээж байна.'));
      return;
    }
    list.replaceChildren(...next.slice(0, 4).map((item) => {
      const row = node('a', 'rainy-schedule-row');
      row.href = item.status === 'live' ? '#watch' : '#events';
      const date = node('span', item.status === 'live' ? 'rainy-live' : 'rainy-date',
        item.status === 'live' ? '● LIVE' : day.format(eventDate(item.starts)));
      const label = node('span', '');
      label.append(node('strong', '', item.title), node('small', '', item.athlete));
      const time = node('span', 'rainy-time', item.starts?.length === 16 ? item.starts.slice(11) : '→');
      const artwork = eventPoster(item);
      if (artwork) {
        const thumb = node('img', 'rainy-schedule-thumb');
        thumb.src = artwork.src;
        thumb.alt = '';
        thumb.loading = 'lazy';
        row.classList.add('has-poster');
        row.append(thumb);
      }
      row.append(date, label, time);
      return row;
    }));
  } catch {
    list.replaceChildren(node('p', 'rainy-note', 'Хуваарь түр ачаалсангүй.'));
  }
}

const rankAuthority = (profile) => profile.rank?.authority || profile.authority;

async function loadRanks() {
  const tabs = byId('rainyRankTabs');
  const ranks = byId('rainyRanks');
  try {
    const response = await fetch('/athletes-data.json', { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const profiles = await response.json();
    const authorities = [...new Set(profiles.filter((profile) => profile.rank).map(rankAuthority))]
      .sort((a, b) => a.localeCompare(b));
    function render(authority) {
      for (const tab of tabs.children) tab.setAttribute('aria-pressed', String(tab.textContent === authority));
      const selected = profiles.filter((profile) => profile.rank && rankAuthority(profile) === authority)
        .sort((a, b) => a.rank.position - b.rank.position).slice(0, 5);
      ranks.replaceChildren(...selected.map((profile) => {
        const row = node('a', 'rainy-rank-row');
        row.href = '/athletes.html#' + profile.id;
        const portrait = node('img', '');
        portrait.src = profile.photo;
        portrait.alt = '';
        portrait.loading = 'lazy';
        const text = node('span', '');
        text.append(node('strong', '', profile.name), node('small', '', profile.rank.discipline));
        const points = profile.stats.find(([label]) => label.includes('чансааны оноо'))?.[1];
        row.append(node('span', 'rainy-rank-position', '#' + profile.rank.position), portrait, text,
          node('span', 'rainy-score', points ? points + ' оноо' : '→'));
        return row;
      }));
    }
    for (const authority of authorities) {
      const button = node('button', '', authority);
      button.type = 'button';
      button.addEventListener('click', () => render(authority));
      tabs.append(button);
    }
    if (authorities.length) render(authorities[0]);
    else ranks.replaceChildren(node('p', 'rainy-note', 'Баталгаажсан чансаа бүртгэгдээгүй байна.'));
  } catch {
    ranks.replaceChildren(node('p', 'rainy-note', 'Чансаа түр ачаалсангүй.'));
  }
}

loadSchedule();
loadRanks();
setInterval(() => { if (!document.hidden) loadSchedule(); }, 60000);

async function loadOfficialNews() {
  const container = byId('officialHeadlines');
  try {
    const response = await fetch('/.netlify/functions/official', { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return;
    const { news } = await response.json();
    if (!news.length) return;
    const date = new Intl.DateTimeFormat('mn-MN', { dateStyle:'medium', timeZone:'Asia/Ulaanbaatar' });
    const stories = news.slice(0, 3).map((item) => {
      const link = node('a', 'official-headline');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const label = node('span', '');
      label.append(node('strong', '', item.title),
        node('small', '', item.source + ' · ' + date.format(new Date(item.published))));
      link.append(label);
      return link;
    });
    for (const existing of container.querySelectorAll('.official-headline')) existing.remove();
    container.prepend(...stories);
  } catch {
    // The source links already shown on the page remain available.
  }
}
loadOfficialNews();
setInterval(() => { if (!document.hidden) loadOfficialNews(); }, 300000);
