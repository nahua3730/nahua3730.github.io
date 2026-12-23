const DAY = 86400000;
const samples = [
  ['Pack shoes with grip for Lisbon, the hills by the river are steep and windy', 'Travel', 0.06],
  ['Toast the sesame before adding it to the noodles', 'Food', 0.2],
  ['Ask the professor if the lab moves to Thursday', 'School', 0.4],
  ['Bring sunscreen and a light jacket, evenings by the beach are cold', 'Travel', 1.1],
  ['Handle the small bug in the version history first', 'Projects', 1.3],
  ['Mia is allergic to peanuts, use butter instead', 'Food', 1.6],
  ['Keep room in the bag for tiles on the return trip', 'Travel', 2.2],
  ['Portfolio critique on Friday, print the photos', 'School', 2.6],
  ['Twenty minutes of stretching after the library', 'Health', 3.1]
];
const words = {
  Travel: 'lisbon trip flight fly train travel pack packing passport hotel airport map beach suitcase luggage visit ticket jacket sunscreen vacation bag tram adapter hills',
  Food: 'cook eat dinner lunch breakfast noodles recipe tomato tomatoes coffee tea bake cake tarts custard restaurant butter sesame soup rice snack cheese pizza allergic grocery milk eggs food toast ice cream',
  School: 'class exam professor homework lecture study library campus lab essay project thesis final midterm notes grade school teacher critique',
  Health: 'run running gym sleep stretch stretching doctor dentist vitamins water walk yoga medicine workout health',
  Projects: 'app code bug build design deploy portfolio website prototype feature release version idea ideas interview resume job api fix'
};
export const categories = [...Object.keys(words), 'Other'];
const tokens = text => (text.toLowerCase().match(/[a-z]{3,}/g) || []).filter(w => !'the and for with what should have that this from are was you your about before after into instead does when where how can use'.split(' ').includes(w));

let notes = null;
try { notes = JSON.parse(localStorage.getItem('jotdown')); } catch { notes = null; }
if (!Array.isArray(notes)) notes = samples.map(([text, category, age]) => ({ text, category, time: Date.now() - age * DAY }));
const save = () => { try { localStorage.setItem('jotdown', JSON.stringify(notes.slice(0, 60))); } catch { return; } };

export const all = () => notes;
export function file(text) {
  const found = tokens(text), scores = Object.entries(words).map(([name, list]) => [name, found.filter(w => list.split(' ').includes(w)).length]);
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] ? scores[0][0] : 'Other';
}
export function add(text) {
  const note = { text: text.trim().slice(0, 250), category: file(text), time: Date.now() };
  notes = [note, ...notes];
  save();
  return note;
}
export function find(question) {
  const asked = tokens(question), topic = file(question);
  return notes.map(note => {
    const own = tokens(note.text), hits = asked.filter(w => own.some(o => o.startsWith(w.slice(0, 5)))).length;
    return { note, score: hits * 2 + (hits || asked.length > 1 ? note.category === topic && topic !== 'Other' ? 1 : 0 : 0) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map(r => r.note);
}
export const cloud = () => [...new Set(notes.flatMap(note => tokens(note.text)))].filter(w => w.length > 3).slice(0, 26);
export const time = note => new Date(note.time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export function make(tag, text, props = {}) { const e = document.createElement(tag); if (text) e.textContent = text; Object.assign(e, props); return e; }
