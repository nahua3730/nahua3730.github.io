(() => {
  let timer;
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.style.cssText = 'position:fixed;left:50%;bottom:18px;translate:-50% 0;margin:0;padding:10px 18px;border-radius:99px;background:#1b1b1b;color:#fff;font:600 14px system-ui,sans-serif;z-index:99999;opacity:0;transition:opacity .2s;pointer-events:none;white-space:nowrap';
  document.body.append(note);
  const say = () => { note.textContent = 'This button is off in the sample copy'; note.style.opacity = 1; clearTimeout(timer); timer = setTimeout(() => { note.style.opacity = 0; }, 1800); };
  addEventListener('submit', e => { e.preventDefault(); say(); }, true);
  addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link?.hasAttribute('data-off')) { e.preventDefault(); return say(); }
    if (!link && e.target.closest('button') && !e.target.closest('summary,[data-live]') && !e.target.closest('[popovertarget]')) say();
  });
})();
