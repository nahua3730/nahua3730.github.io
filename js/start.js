import { apps } from './apps.js';

const $ = id => document.getElementById(id);
export function openDialog(id) {
  const box = $(id);
  if (!box.open) box.showModal();
  box.scrollTop = 0;
  dispatchEvent(new CustomEvent('opened', { detail: id }));
}
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { const from = b.closest('dialog'); if (from) { from.dataset.next = 'yes'; from.close(); } openDialog(b.dataset.open); }));
document.querySelectorAll('dialog').forEach(box => box.addEventListener('click', e => { if (e.target === box) box.close(); }));
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { b.textContent = b.dataset.copy; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1600);
}));
function flat() {
  document.body.classList.add('flat', 'awake');
  document.body.classList.remove('story', 'signing');
  if (!document.body.classList.contains('title')) document.body.classList.add('title');
  $('lids')?.remove();
  $('start').hidden = $('sound').hidden = true;
  document.querySelectorAll('#bar [data-app]').forEach(link => { const app = apps.find(item => item.id === link.dataset.app), page = app.screens.find(screen => screen.page || screen.clip); link.href = page.page || page.clip; });
}
const probe = document.createElement('canvas').getContext('webgl2');
if (probe) { probe.getExtension('WEBGL_lose_context')?.loseContext(); import('./ride.js').catch(error => { console.error(error); flat(); }); }
else flat();
