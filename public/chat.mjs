const api = '/.netlify/functions/chat';
const form = document.getElementById('chatForm');
const nameInput = document.getElementById('chatName');
const messageInput = document.getElementById('chatMessage');
const list = document.getElementById('chatMessages');
const empty = document.getElementById('chatEmpty');
const connection = document.getElementById('chatConnection');
const status = document.getElementById('chatFeedback');
const button = document.getElementById('chatSend');
const clock = new Intl.DateTimeFormat('mn-MN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ulaanbaatar' });
const entries = new Map();
let generation = 0;
let refreshing = false;

try {
  nameInput.value = localStorage.getItem('one-live-chat-name') ?? '';
} catch {
  // Chat also works when local storage is unavailable.
}

function render(messages) {
  const nearBottom = list.scrollHeight - list.clientHeight - list.scrollTop < 48;
  const visible = new Set(messages.map(({ id }) => id));
  for (const [id, entry] of entries) {
    if (!visible.has(id)) {
      entry.remove();
      entries.delete(id);
    }
  }

  for (const message of messages) {
    if (entries.has(message.id)) continue;
    const item = document.createElement('li');
    item.className = 'border-b border-zinc-800/70 px-4 py-2.5 last:border-0';
    const name = document.createElement('strong');
    name.className = 'text-xs font-bold text-amber-300 [overflow-wrap:anywhere]';
    name.textContent = message.name;
    const time = document.createElement('time');
    time.className = 'ml-2 text-[11px] text-zinc-500';
    time.dateTime = new Date(message.sentAt).toISOString();
    time.textContent = clock.format(message.sentAt);
    const body = document.createElement('p');
    body.className = 'mt-1 whitespace-pre-wrap text-sm text-zinc-100 [overflow-wrap:anywhere]';
    body.textContent = message.text;
    item.append(name, time, body);
    entries.set(message.id, item);
    list.append(item);
  }

  // A local submission may arrive before older messages from another viewer.
  for (const [index, { id }] of messages.entries()) {
    const entry = entries.get(id);
    if (list.children[index] !== entry) list.insertBefore(entry, list.children[index] ?? null);
  }
  empty.hidden = messages.length > 0;
  if (nearBottom) list.scrollTop = list.scrollHeight;
}

let messages = [];
async function refresh() {
  if (document.hidden || button.disabled || refreshing) return;
  refreshing = true;
  const started = generation;
  try {
    const response = await fetch(api, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error();
    const data = await response.json();
    if (started !== generation) return;
    messages = data.messages;
    render(messages);
    connection.textContent = 'Холбогдсон';
  } catch {
    connection.textContent = 'Дахин холбогдож байна…';
  } finally {
    refreshing = false;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  const name = nameInput.value.trim();
  const text = messageInput.value.trim();
  if (!name || !text) {
    status.textContent = 'Нэр болон зурвасаа бичнэ үү.';
    return;
  }

  button.disabled = true;
  generation += 1;
  status.textContent = 'Илгээж байна…';
  try {
    const response = await fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, text }),
      signal: AbortSignal.timeout(10000)
    });
    const data = await response.json();
    if (!response.ok) {
      status.textContent = data.error;
      return;
    }

    if (messageInput.value.trim() === text) messageInput.value = '';
    status.textContent = '';
    messages = [...messages.slice(-59), data.message];
    render(messages);
    list.scrollTop = list.scrollHeight;
    try {
      localStorage.setItem('one-live-chat-name', name);
    } catch {
      // Storage is optional.
    }
  } catch {
    status.textContent = 'Илгээлтийг баталгаажуулж чадсангүй.';
  } finally {
    button.disabled = false;
  }
});

refresh();
setInterval(refresh, 5000);
document.addEventListener('visibilitychange', refresh);
