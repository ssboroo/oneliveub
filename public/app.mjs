import { defaultConfig, parseSource } from './source.mjs';

function toggleCornerDonate(showFull) {
  const fullBox = document.getElementById('cornerDonateBox');
  const miniPill = document.getElementById('cornerDonateMini');
  if (showFull) {
    fullBox.classList.remove('hidden');
    miniPill.classList.add('hidden');
    miniPill.classList.remove('flex');
  } else {
    fullBox.classList.add('hidden');
    miniPill.classList.remove('hidden');
    miniPill.classList.add('flex');
  }
}

function copyText(text, btnId) {
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    const orig = btn.textContent;
    btn.textContent = 'Хуулагдлаа!';
    setTimeout(() => btn.textContent = orig, 1800);
  });
}

function openDonateModal() { document.getElementById('donateModal').classList.remove('hidden'); }
function closeDonateModal() { document.getElementById('donateModal').classList.add('hidden'); }


const byId = (id) => document.getElementById(id);
const api = '/.netlify/functions/stream';
const iframe = byId('iframePlayer');
const video = byId('videoPlayer');
const message = byId('playerMessage');
const badge = byId('syncStatusBadge');
let config = defaultConfig;
let activeUrl;
let hls;
let pendingSave = false;
let saveGeneration = 0;

function showMessage(text) {
  message.textContent = text;
  message.classList.toggle('hidden', !text);
}

function apply(next) {
  config = next;
  byId('eventTitleDisplay').textContent = next.title;
  if (activeUrl === next.streamUrl) return;
  activeUrl = next.streamUrl;
  hls?.destroy();
  hls = null;
  iframe.classList.add('hidden');
  iframe.removeAttribute('src');
  video.classList.add('hidden');
  video.pause();
  video.removeAttribute('src');
  video.load();

  const link = byId('sourceLink');
  link.href = next.streamUrl;
  link.classList.remove('hidden');
  const source = parseSource(next.streamUrl, location.hostname);
  showMessage('');

  if (source.type === 'external') {
    showMessage('Дамжуулалтыг эх холбоосоор нээнэ үү.');
  } else if (source.type === 'frame') {
    if (source.trusted) iframe.removeAttribute('sandbox');
    else iframe.setAttribute('sandbox', 'allow-scripts allow-presentation');
    iframe.src = source.src;
    iframe.classList.remove('hidden');
  } else {
    video.classList.remove('hidden');
    if (source.type === 'hls' && !video.canPlayType('application/vnd.apple.mpegurl')) {
      const Hls = window.Hls;
      if (!Hls?.isSupported()) {
        showMessage('Энэ хөтөч HLS дамжуулалтыг тоглуулах боломжгүй.');
        return;
      }
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) showMessage('Дамжуулалт ачаалсангүй. Эх холбоосоор нээнэ үү.');
      });
      hls.loadSource(source.src);
      hls.attachMedia(video);
    } else {
      video.src = source.src;
    }
  }
}

video.addEventListener('error', () => {
  if (video.getAttribute('src')) showMessage('Дамжуулалт ачаалсангүй. Эх холбоосоор нээнэ үү.');
});

async function sync() {
  const generation = saveGeneration;
  try {
    const response = await fetch(api, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error();
    const next = await response.json();
    if (!pendingSave && generation === saveGeneration) apply(next);
    badge.textContent = '● Автомат шинэчлэлт идэвхтэй';
  } catch {
    if (!activeUrl) apply(defaultConfig);
    badge.textContent = 'Холболтыг дахин шалгаж байна…';
  } finally {
    setTimeout(sync, 5000);
  }
}

function openAdminModal() {
  byId('adminTitleInput').value = config.title;
  byId('adminUrlInput').value = config.streamUrl;
  byId('saveFeedbackMsg').textContent = '';
  byId('adminModal').classList.remove('hidden');
  byId('adminPassInput').focus();
}

function closeAdminModal() {
  byId('adminModal').classList.add('hidden');
  byId('adminPassInput').value = '';
}

byId('adminForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (pendingSave) return;
  const button = byId('saveBroadcastBtn');
  const feedback = byId('saveFeedbackMsg');
  const title = byId('adminTitleInput').value.trim();
  const streamUrl = byId('adminUrlInput').value.trim();
  const password = byId('adminPassInput');
  button.disabled = true;
  pendingSave = true;
  saveGeneration += 1;
  feedback.textContent = 'Хадгалж байна…';
  try {
    const response = await fetch(api, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + password.value },
      body: JSON.stringify({ title, streamUrl }),
      signal: AbortSignal.timeout(10000)
    });
    const result = await response.json();
    if (!response.ok) {
      feedback.textContent = result.error;
      return;
    }
    apply(result);
    password.value = '';
    feedback.textContent = 'Хадгаллаа. Үзэгчдийн дэлгэц дараагийн шалгалтаар шинэчлэгдэнэ.';
  } catch {
    feedback.textContent = 'Хадгалалтыг баталгаажуулж чадсангүй. Дахин оролдоно уу.';
  } finally {
    pendingSave = false;
    button.disabled = false;
  }
});

Object.assign(window, {
  openAdminModal, closeAdminModal, openDonateModal, closeDonateModal, toggleCornerDonate, copyText
});

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ulaanbaatar', hour: '2-digit', minute: '2-digit', second: '2-digit'
});
function updateClock() {
  byId('ubClock').textContent = clock.format();
}
updateClock();
setInterval(updateClock, 1000);
sync();
