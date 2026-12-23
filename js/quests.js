import * as THREE from 'three';
import { reduced, beep } from './kit.js';

const list = [
  { id: 'jotdown', memory: 'JotDown. We made notes that file themselves.', text: 'Pick up JotDown', at: [-0.1, 8.2, 2] , tip: 'Take the phone from the machine' },
  { id: 'jotdown-watch', memory: 'It worked from my wrist, too.', text: 'Put on the watch', at: [0.85, 8.2, 2], tip: 'It’s beside the phone' },
  { id: 'jobfinder', memory: 'Job Finder. I led that team, and the class ranked it first.', text: 'Play Job Finder', at: [17.6, 9, 0.6], tip: 'The arcade is past the phone booth' },
  { id: 'cardfolio', memory: 'Cardfolio. I’m still building that one.', text: 'Tap in with Cardfolio', at: [0, 9, 21.4], tip: 'The gate is behind you, by the waiting room' },
  { id: 'patternlift', memory: 'PatternLift. I built it to coach people through interviews.', text: 'Sit down with PatternLift', at: [-15.8, 5, 2.4], tip: 'The bench is on the left, facing the sea' },
  { id: 'talking-fingers', memory: 'Talking Fingers. We made an app that can read signs.', text: 'Sign with Talking Fingers', at: [-22.2, 8.9, -0.2], tip: 'The big screen is at the left end' },
  { id: 'resume', memory: 'Review Tailor, Empathy Bytes, the iOS Club. That’s where I’ve worked.', text: 'Read my résumé', at: [6.7, 7.4, -0.4], tip: 'Tap the timetable by the machine' }
];

export function createQuests(scene, actions) {
  const $ = id => document.getElementById(id);
  let done = new Set();
  try { done = new Set(JSON.parse(localStorage.getItem('quests') || '[]')); } catch { done = new Set(); }
  const gem = new THREE.OctahedronGeometry(0.26);
  const markers = list.map(quest => {
    const group = new THREE.Group();
    group.position.set(...quest.at);
    const body = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true }));
    body.scale.y = 1.35;
    group.add(body);
    group.userData = { press: () => actions(quest.id), hint: quest.text };
    scene.add(group);
    return { group, body, quest };
  });
  const pad = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48), new THREE.MeshBasicMaterial({ color: '#ffc46b', transparent: true, depthWrite: false }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.03;
  scene.add(pad);
  let fresh = null;
  const recall = () => { const memory = fresh; fresh = null; if (memory) { draw(list.find(quest => quest.memory === memory).id); peek(); } return memory; };
  const save = () => { try { localStorage.setItem('quests', JSON.stringify([...done])); } catch { return; } };
  const next = () => list.find(quest => !done.has(quest.id));

  let closing = 0;
  function peek() {
    const box = $('quests');
    if (box.open && !closing) return;
    clearTimeout(closing);
    box.open = true;
    closing = setTimeout(() => { box.open = false; closing = 0; }, 3200);
  }
  function draw(fresh) {
    const current = next();
    $('quests').querySelector('ol').replaceChildren(...list.map(quest => {
      const item = document.createElement('li'), button = document.createElement('button');
      button.type = 'button';
      button.textContent = quest.text;
      if (done.has(quest.id)) { item.className = quest.id === fresh ? 'done fresh' : 'done'; button.setAttribute('aria-label', `${quest.text}, done`); }
      if (quest === current) item.className = 'now';
      button.addEventListener('click', () => actions(quest.id));
      item.append(button);
      if (done.has(quest.id)) { const memory = document.createElement('small'); memory.textContent = quest.memory; item.append(memory); }
      if (quest === current) { const tip = document.createElement('small'); tip.textContent = quest.tip; item.append(tip); }
      return item;
    }));
    $('quest-count').textContent = `${done.size} of ${list.length}`;
    $('quest-now').textContent = current ? current.text : 'I remember';
    $('quests').classList.toggle('finished', !current);
  }
  function finish(id) {
    const found = list.find(quest => quest.id === id);
    if (done.has(id) || !found) return;
    fresh = found.memory;
    done.add(id);
    draw(id);
    beep(784, 0.1, 'sine', 0.08);
    setTimeout(() => beep(1175, 0.18, 'sine', 0.08), 110);
    $('live').textContent = next() ? `Done. Next: ${next().text}` : 'You’ve seen everything';
    save();
  }
  $('quest-reset').addEventListener('click', () => {
    done.clear();
    draw();
    save();
  });
  draw();

  const update = (time, hidden) => {
    const current = next();
    markers.forEach(({ group, body, quest }, i) => {
      const now = quest === current;
      group.visible = !hidden && !done.has(quest.id);
      group.position.y = quest.at[1] + (reduced ? 0 : Math.sin(time * 2.2 + i) * 0.14);
      body.rotation.y = reduced ? 0.5 : time * (now ? 1.8 : 0.7) + i;
      body.material.color.set(now ? '#ffb73d' : '#e9dcc0').multiplyScalar(now ? 1.5 : 0.8);
      group.scale.setScalar(now ? 1.35 : 0.72);
    });
    pad.visible = !hidden && !!current;
    if (current) {
      const [x, , z] = current.at, spots = { 'jotdown': 5.4, 'jotdown-watch': 5.4, cardfolio: 16.8, patternlift: 5.6 };
      pad.position.set(x, 0.03, spots[current.id] ?? z + 4.6);
      const pulse = reduced ? 0.5 : (time * 0.7) % 1;
      pad.scale.setScalar(0.75 + pulse * 0.55);
      pad.material.opacity = 0.9 * (1 - pulse);
    }
  };
  return { update, recall, finish, complete: () => !next(), hits: markers.map(m => m.group) };
}
