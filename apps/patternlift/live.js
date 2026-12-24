const $ = s => document.querySelector(s);
const easy = location.hash === '#hello', hello = 'print("Hello, world!")';
const start = easy ? '' : 'function twoSum(nums, target) {\n  \n}';
const answer = easy ? hello : 'function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n}';
const cases = [[[[2, 7, 11, 15], 9], [0, 1]], [[[3, 2, 4], 6], [1, 2]], [[[3, 3], 6], [0, 1]]];
const frame = $('.ide-editor-frame'), old = frame.querySelector('section');
if (easy) {
  $('.session-command-bar h2').textContent = 'Hello, world';
  $('.session-pattern-label').textContent = 'Warm-up';
  $('.ide-function-chip').textContent = 'print';
  $('.ide-file-tab').textContent = 'hello.py';
} else {
  $('.ide-editor-title').textContent = 'JavaScript · solution';
  $('.ide-file-tab').textContent = 'solution.js';
  $('.session-language-select select').value = 'javascript';
}
const size = innerHeight < 560 ? 170 : 300, box = document.createElement('div');
box.style.cssText = `position:relative;height:${size}px;display:flex;background:#fffaf5`;
const lines = document.createElement('pre'), code = document.createElement('textarea'), help = document.createElement('button');
const type = 'font:500 15px/26px ui-monospace,Menlo,monospace;margin:0;padding:14px 0;';
lines.style.cssText = `${type}width:46px;text-align:right;color:#7a7067;flex:none;user-select:none`;
lines.setAttribute('aria-hidden', 'true');
code.style.cssText = `${type}padding-left:18px;flex:1;border:0;outline-offset:-2px;resize:none;background:none;color:#1c2333;white-space:pre;overflow:auto;tab-size:2`;
code.spellcheck = false;
code.setAttribute('autocapitalize', 'off');
code.setAttribute('aria-label', 'Your solution');
code.value = start;
help.type = 'button';
help.textContent = easy ? 'Type it for me' : 'Let my paws type it';
if (easy) code.placeholder = 'Press any keys';
help.dataset.live = '';
help.style.cssText = 'position:absolute;right:16px;bottom:14px;padding:10px 18px;border-radius:99px;background:#4f46e5;color:#fff;font-weight:600;font-size:15px';
box.append(lines, code, help);
old.replaceWith(box);
const number = () => { lines.textContent = code.value.split('\n').map((_, i) => i + 1).join('\n'); };
$('.session-action-bar').style.cssText = 'position:relative;z-index:5';
const status = $('.session-action-status'), hint = $('.session-action-hint');
const say = (head, text, good) => { status.textContent = head; status.style.color = good === undefined ? '' : good ? '#15803d' : '#b42318'; hint.textContent = text; };
status.setAttribute('role', 'status');
let typing = 0;
code.addEventListener('input', () => { clearInterval(typing); number(); });
code.addEventListener('scroll', () => { lines.style.translate = `0 ${-code.scrollTop}px`; });
box.style.overflow = 'hidden';
help.addEventListener('click', () => {
  clearInterval(typing);
  let i = 0;
  say('Typing', easy ? 'One line.' : 'Hash map from value to index, one pass.');
  typing = setInterval(() => {
    code.value = answer.slice(0, i += easy ? 1 : 2);
    number();
    if (i % 6 === 0) dispatchEvent(new Event('paw'));
    if (i >= answer.length) { clearInterval(typing); say('Ready', easy ? 'Now press Run.' : 'Now run the tests.'); runners[0].focus(); }
  }, 28);
});
function run() {
  clearInterval(typing);
  if (easy) {
    const out = [];
    for (const line of code.value.split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      const found = line.trim().match(/^print\(\s*(?:"([^"]*)"|'([^']*)'|(-?[\d.]+))?\s*\)$/);
      if (!found) return say('Not quite', 'This warm-up only understands print("something"). The live app runs all of Python.', false);
      out.push(found[1] ?? found[2] ?? found[3] ?? '');
    }
    if (!out.length) return say('Nothing to run', 'Press any keys in the editor first.', false);
    result.textContent = out.join('\n');
    result.hidden = false;
    dispatchEvent(new CustomEvent('ran', { detail: out.join(' ') }));
    return say('It runs', 'That’s the warm-up.', true);
  }
  say('Running', 'Trying three cases.');
  const source = `onmessage=({data})=>{try{const twoSum=new Function(data.code+'\\n;return twoSum')();postMessage({out:data.cases.map(([args])=>JSON.stringify(twoSum(...structuredClone(args)))??'undefined')})}catch(e){postMessage({error:String(e)})}}`;
  const link = URL.createObjectURL(new Blob([source], { type: 'text/javascript' })), worker = new Worker(link);
  const stop = () => { clearTimeout(limit); worker.terminate(); URL.revokeObjectURL(link); };
  const limit = setTimeout(() => { stop(); say('Too slow', 'It ran for two seconds without finishing. Look for a loop that never ends.', false); }, 2000);
  worker.onerror = e => { stop(); say('Error', e.message, false); };
  worker.onmessage = ({ data }) => {
    stop();
    if (data.error) return say('Error', data.error, false);
    const sorted = text => { try { return JSON.stringify(JSON.parse(text).sort((a, b) => a - b)); } catch { return text; } };
    const miss = cases.findIndex(([, want], i) => sorted(data.out[i]) !== JSON.stringify(want)), passed = cases.filter(([, want], i) => sorted(data.out[i]) === JSON.stringify(want)).length;
    if (miss < 0) dispatchEvent(new Event('solved'));
    if (miss < 0) return say('All 3 tests passed', 'You spotted it: a hash map turns two loops into one.', true);
    say(`${passed} of 3 passed`, `twoSum(${cases[miss][0].map(v => JSON.stringify(v)).join(', ')}) gave ${data.out[miss]}, expected ${JSON.stringify(cases[miss][1])}.`, false);
  };
  worker.postMessage({ code: code.value, cases });
}
const runners = [...document.querySelectorAll('button')].filter(b => ['Run', 'Run tests', 'Submit attempt'].includes(b.textContent.replace('▶', '').trim())).sort((a, b) => (b.textContent.trim() === 'Run tests') - (a.textContent.trim() === 'Run tests'));
const result = document.createElement('output');
result.style.cssText = 'position:absolute;left:64px;top:76px;font:600 22px/1.4 ui-monospace,Menlo,monospace;color:#15803d;white-space:pre-wrap';
result.hidden = true;
box.append(result);
const reset = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Reset');
runners.forEach(b => { b.dataset.live = ''; b.addEventListener('click', run); });
if (reset) { reset.dataset.live = ''; reset.addEventListener('click', () => { clearInterval(typing); code.value = start; number(); result.hidden = true; say('Not run yet', easy ? 'Press any keys to type, then press Run.' : 'Write twoSum, then run the tests.'); }); }
code.addEventListener('keydown', e => {
  if (easy && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey && hello.startsWith(code.value) && code.value !== hello) {
    e.preventDefault();
    clearInterval(typing);
    code.value = hello.slice(0, code.value.length + 3);
    number();
    if (code.value === hello) say('Ready', 'Now press Run.');
    return;
  }
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); }
});
number();
say('Not run yet', easy ? 'Press any keys to type, then press Run.' : 'Write twoSum, then run the tests.');
const spot = Math.max(0, start.length - 2);
code.setSelectionRange(spot, spot);
