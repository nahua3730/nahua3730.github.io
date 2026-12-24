import { beep } from './kit.js';

const list = [
  { id: 'cardfolio', text: 'Get through the ticket gate', tip: 'The screen beside it wants a card', memory: 'Cardfolio. I’m still building that one.' },
  { id: 'talking-fingers', text: 'Talk to the quiet car', tip: 'Learn a sign from the screen up front', memory: 'Talking Fingers. We made an app that can read signs.' },
  { id: 'jotdown', text: 'Sort out the mail car', tip: 'Write one more note', memory: 'JotDown. We made notes that file themselves.' },
  { id: 'jobfinder', text: 'Get the chicken across', tip: 'It’s waiting at the crossing', memory: 'Job Finder. I led that team, and the class ranked it first.' },
  { id: 'patternlift', text: 'Start the broken train', tip: 'The cab needs one line of code', memory: 'PatternLift. I built it to coach people through interviews.' },
  { id: 'resume', text: 'Find out where I’ve been', tip: 'There’s a timetable at the last stop', memory: 'Review Tailor, Empathy Bytes, the iOS Club.' },
  { id: 'me', text: 'Remember my name', tip: 'Someone is waiting at the last stop', memory: 'I’m Na Hua.' }
];

export function createQuests(open) {
  const $ = id => document.getElementById(id);
  let done = new Set(), closing = 0;
  try { done = new Set(JSON.parse(localStorage.getItem('memories') || '[]').filter(id => list.some(quest => quest.id === id))); } catch { done = new Set(); }
  const save = () => { try { localStorage.setItem('memories', JSON.stringify([...done])); } catch { return; } };
  const next = () => list.find(quest => !done.has(quest.id));
  function draw(fresh) {
    const current = next();
    $('quests').querySelector('ol').replaceChildren(...list.map(quest => {
      const item = document.createElement('li'), button = document.createElement('button'), small = document.createElement('small'), old = done.has(quest.id);
      button.type = 'button';
      button.textContent = quest.text;
      if (old) { item.className = quest.id === fresh ? 'done fresh' : 'done'; button.setAttribute('aria-label', `${quest.text}, done`); }
      if (quest === current) item.className = 'now';
      button.addEventListener('click', () => { $('quests').open = false; open(quest.id); });
      item.append(button);
      if (old || quest === current) { small.textContent = old ? quest.memory : quest.tip; item.append(small); }
      return item;
    }));
    $('quest-count').textContent = `${done.size} of ${list.length}`;
    $('quest-now').textContent = current ? current.text : 'I remember';
    $('quests').classList.toggle('finished', !current);
  }
  $('quests').querySelector('summary').addEventListener('click', () => { clearTimeout(closing); closing = 0; });
  $('quest-reset').addEventListener('click', () => { done.clear(); save(); location.href = location.pathname; });
  draw();
  return {
    has: id => done.has(id),
    finish(id) {
      if (done.has(id) || !list.some(quest => quest.id === id)) return;
      done.add(id);
      save();
      draw(id);
      beep(784, 0.1, 'sine', 0.08);
      setTimeout(() => beep(1175, 0.18, 'sine', 0.08), 110);
      $('live').textContent = next() ? `Done. Next: ${next().text}` : 'Everything is back';
      if ($('quests').open || innerWidth < 900 || innerHeight < 600) return;
      $('quests').open = true;
      closing = setTimeout(() => { $('quests').open = false; closing = 0; }, 4200);
    }
  };
}
