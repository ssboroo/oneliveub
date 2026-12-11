const byId = (id) => document.getElementById(id);
const dialog = byId('donationDialog');
const accountField = byId('donationAccount');
const details = byId('donationDetails');
const feedback = byId('donationStatus');
const copy = byId('copyDonation');
let request;

async function loadDonation() {
  try {
    const response = await fetch('/.netlify/functions/donation', { signal: AbortSignal.timeout(7000) });
    if (!response.ok) throw new Error();
    const { account } = await response.json();
    if (!account) {
      feedback.textContent = 'Хандивын дансны мэдээлэл шинэчлэгдэж байна.';
      return;
    }
    accountField.value = account;
    details.hidden = false;
    feedback.textContent = '';
  } catch {
    feedback.textContent = 'Дансны мэдээллийг ачаалж чадсангүй. Дахин нээгээд оролдоно уу.';
  }
}

byId('openDonation').addEventListener('click', () => {
  if (!dialog.open) dialog.showModal();
  if (accountField.value) return;
  feedback.textContent = 'Дансны мэдээллийг ачаалж байна…';
  request ??= loadDonation().finally(() => { request = undefined; });
});

byId('closeDonation').addEventListener('click', () => dialog.close());
copy.addEventListener('click', async () => {
  if (!accountField.value) return;
  try {
    await navigator.clipboard.writeText(accountField.value);
    feedback.textContent = 'Дансны дугаар хуулагдлаа.';
  } catch {
    accountField.focus();
    accountField.select();
    feedback.textContent = 'Сонгосон дансны дугаарыг хуулна уу.';
  }
});
