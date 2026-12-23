(() => {
  let timer, note;
  const say = () => {
    if (!note) {
      note = document.createElement('p');
      note.setAttribute('role', 'status');
      note.style.cssText = 'position:fixed;left:50%;bottom:18px;translate:-50% 0;margin:0;padding:10px 18px;background:#1b1b1b;color:#fff;font:600 14px system-ui,sans-serif;z-index:999999;transition:opacity .2s;pointer-events:none;white-space:nowrap';
      document.body.append(note);
    }
    note.textContent = 'This needs the server, so it’s off here';
    note.style.opacity = 1;
    clearTimeout(timer);
    timer = setTimeout(() => { note.style.opacity = 0; }, 1800);
  };
  const load = window.fetch.bind(window);
  window.fetch = (url, options) => (options?.method || 'GET').toUpperCase() === 'GET' ? load(url, options) : new Promise(done => setTimeout(() => done(new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } })), 420));
  HTMLFormElement.prototype.submit = say;
  addEventListener('submit', e => { e.preventDefault(); say(); }, true);
  addEventListener('click', e => { if (e.target.closest?.('[data-off]')) { e.preventDefault(); say(); } }, true);
})();
