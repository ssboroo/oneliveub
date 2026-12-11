const button = document.getElementById('enableReminders');
const feedback = document.getElementById('reminderFeedback');
const api = '/.netlify/functions/reminders';
const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let subscription;

function updateLabel() {
  button.textContent = subscription ? 'Мэдэгдэл унтраах' : 'Тэмцээний мэдэгдэл авах';
}

async function saveSubscription(method) {
  const response = await fetch(api, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(subscription)
  });
  if (!response.ok) throw new Error();
}

function decodeKey(value) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  return Uint8Array.from(atob(padded), (part) => part.charCodeAt(0));
}

feedback.textContent = supported ? '' : 'Энэ хөтөч вэб мэдэгдэл дэмжихгүй байна.';
button.disabled = !supported;

if (supported) {
  navigator.serviceWorker.getRegistration('/').then(async (registration) => {
    if (registration) subscription = await registration.pushManager.getSubscription();
    updateLabel();
  }).catch(() => {});
}

button.addEventListener('click', async () => {
  button.disabled = true;
  feedback.textContent = '';
  try {
    if (subscription) {
      await saveSubscription('DELETE');
      await subscription.unsubscribe();
      subscription = undefined;
      feedback.textContent = 'Мэдэгдлийг унтраалаа.';
    } else {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        feedback.textContent = 'Мэдэгдэл авах зөвшөөрөл олгогдоогүй байна.';
        return;
      }
      const registration = await navigator.serviceWorker.register('/rainy-sw.js');
      await navigator.serviceWorker.ready;
      const response = await fetch(api);
      if (!response.ok) throw new Error();
      const { publicKey } = await response.json();
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: decodeKey(publicKey)
      });
      try {
        await saveSubscription('POST');
      } catch (error) {
        await subscription.unsubscribe();
        subscription = undefined;
        throw error;
      }
      feedback.textContent = 'Мэдэгдэл идэвхжлээ.';
    }
  } catch {
    feedback.textContent = 'Мэдэгдлийн тохиргоог хадгалж чадсангүй. Дахин оролдоно уу.';
  } finally {
    updateLabel();
    button.disabled = false;
  }
});
