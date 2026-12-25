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
const works = [['cardfolio', 'cardfolio-home'], ['patternlift', 'patternlift-hello'], ['talking-fingers', 'talking-fingers-clip'], ['jotdown', 'jotdown-clip'], ['jobfinder', 'jobfinder-board']];
const make = (tag, props, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const out = (text, href) => make('a', { textContent: text, href, target: '_blank', rel: 'noopener' });
$('works').append(...works.map(([id, still]) => {
  const app = apps.find(item => item.id === id), clip = app.screens.find(s => s.clip), page = app.screens.find(s => s.page), picture = `shelf/${still}.jpg`;
  const view = clip ? make('video', { src: clip.clip, poster: picture, preload: 'none', controls: true, muted: true, loop: true, playsInline: true }) : make('img', { src: picture, alt: `${app.name}`, loading: 'lazy' });
  view.setAttribute('aria-label', `${app.name}`);
  const ride = make('button', { type: 'button', className: 'aboard', textContent: 'Play it on the train' });
  ride.addEventListener('click', () => { $('work').close(); document.querySelector(`#bar [data-app="${id}"]`).click(); });
  const item = make('li', { id: `work-${id}`, className: app.device }, view, make('div', {}, make('h4', { textContent: app.name }), make('p', { textContent: `${app.line} ${app.body}` }), make('p', { className: 'stack', textContent: app.stack.join(', ') }), make('p', { className: 'links' }, ride, ...(page ? [out('Open in a tab', page.page)] : []), ...app.links.map(([text, href]) => out(text, href)))));
  return item;
}));
$('work').addEventListener('close', () => document.querySelectorAll('#work video').forEach(v => v.pause()));
$('bar').addEventListener('click', e => {
  const link = e.target.closest('[data-app]');
  if (!link || document.body.classList.contains('running')) return;
  e.preventDefault();
  e.stopPropagation();
  openDialog('work');
  $(`work-${link.dataset.app}`).scrollIntoView();
}, true);
function flat() {
  document.body.classList.add('flat', 'awake');
  document.body.classList.remove('story', 'signing');
  if (!document.body.classList.contains('title')) document.body.classList.add('title');
  $('lids')?.remove();
  $('start').hidden = $('sound').hidden = true;
}
const probe = document.createElement('canvas').getContext('webgl2');
if (probe) { probe.getExtension('WEBGL_lose_context')?.loseContext(); import('./ride.js').catch(error => { console.error(error); flat(); }); }
else flat();
