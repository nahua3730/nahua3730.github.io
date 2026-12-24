import { reduced, tween, beep, thud, typeOut } from './kit.js';
import { createPaper } from './paper.js';

const upright = matchMedia('(pointer:coarse) and (orientation:portrait) and (max-width:899px)');

export function createWake(ctx, scene) {
  const { $, player, small, pause, hands } = ctx, paper = createPaper(scene), body = document.body;
  let tucking = null, picking = null;
  const bed = () => small() ? { x: 0.8, z: 15.5, y: 1.1, yaw: 0.05, pitch: 0.24, roll: 0.5 } : { x: 2.6, z: 14.6, y: 0.95, yaw: 0.22, pitch: 0.24, roll: 0.58 };
  const lids = () => $('lids')?.remove();
  function turnHint() {
    const hint = $('turn'), hide = () => { hint.hidden = true; };
    if (!upright.matches) return;
    hint.hidden = false;
    hint.addEventListener('click', hide);
    upright.addEventListener('change', hide, { once: true });
    typeOut(hint, 'It’s better if you turn your phone sideways.').then(() => setTimeout(hide, 7000));
  }
  async function eyes() {
    await pause(reduced ? 0 : 700);
    body.classList.add('waking');
    setTimeout(lids, reduced ? 0 : 2900);
    const lines = [...document.querySelectorAll('#home .who, #home .plot')].map(e => [e, e.textContent]);
    await pause(reduced ? 0 : 2500);
    body.classList.add('awake');
    if (!body.classList.contains('title')) return;
    turnHint();
    if (reduced) return;
    lines.slice(1).forEach(([e]) => { e.style.visibility = 'hidden'; });
    for (const [e, text] of lines) { e.style.visibility = ''; await typeOut(e, text); }
  }
  function up() {
    lids();
    body.classList.add('awake');
    body.classList.remove('title');
    $('home').inert = true;
    $('turn').hidden = true;
    Object.assign(player, { y: 5.6, roll: 0 });
  }
  const move = (to, seconds) => { const from = { ...player }; return tween(seconds, t => { for (const k in to) player[k] = from[k] + (to[k] - from[k]) * t; }); };
  async function rise() {
    lids();
    body.classList.add('awake', 'story');
    body.classList.remove('title');
    $('home').inert = true;
    $('turn').hidden = true;
    thud();
    hands.shown = true;
    await move({ y: 2.5, roll: 0.16, pitch: -0.45, yaw: 0.16 }, 1);
    await Promise.all([move({ y: 3.1, roll: 0, pitch: -0.3 }, 1.3), tween(0.9, t => { hands.up = t; })]);
    await pause(reduced ? 0 : 700);
    await tween(0.6, t => { hands.up = 1 - t; });
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    paper.position.set(player.x - s * 4.4, 0.04, player.z - c * 4.4);
    paper.rotation.set(-Math.PI / 2, 0, 0.3);
    paper.visible = true;
    await move({ y: 3.3, pitch: -0.62 }, 0.8);
    $('line').classList.add('in');
    $('story').hidden = $('take').hidden = false;
    $('take').focus({ preventScroll: true });
    typeOut($('line'), 'There’s a note on the ground.');
    await new Promise(done => { picking = done; });
    picking = null;
    $('line').classList.remove('in');
    $('story').hidden = $('take').hidden = true;
    const from = paper.position.clone();
    await tween(0.6, t => { hands.right = t; paper.position.set(from.x + (player.x - s * 1.6 - from.x) * t, from.y + 2.2 * t, from.z + (player.z - c * 1.6 - from.z) * t); paper.rotation.x = -Math.PI / 2 + t * 0.9; });
    paper.visible = false;
    tween(0.4, t => { hands.right = 1 - t; });
    const note = $('quests');
    note.open = true;
    note.classList.add('big');
    beep(300, 0.12, 'sawtooth', 0.015);
    $('tuck').focus({ preventScroll: true });
    await new Promise(done => { tucking = done; });
    tucking = null;
    note.classList.remove('big');
    note.open = false;
    await move({ x: 0, z: 14.5, y: 5.6, yaw: 0, pitch: 0.02, roll: 0 }, 1.2);
    body.classList.remove('story');
  }
  $('take').addEventListener('click', () => picking?.());
  $('quests').addEventListener('click', e => { if (tucking) { e.preventDefault(); e.stopPropagation(); tucking(); } }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape') { tucking?.(); picking?.(); } });
  return { eyes, up, rise, lie(time) { Object.assign(player, bed()); if (!reduced) { player.y += Math.sin(time * 1.1) * 0.035; player.roll += Math.sin(time * 0.55) * 0.012; } } };
}
