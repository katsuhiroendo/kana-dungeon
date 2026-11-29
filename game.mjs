import { copy, languages } from './copy.mjs';

const $ = id => document.getElementById(id);
const key = 'kana-dungeon:v1';
const map = ['##.C#', '##.##', '#.G##', '#.###', '#S###'];
const start = 21;
const directions = [
  ['up', '↑', -1, 0], ['left', '←', 0, -1],
  ['down', '↓', 1, 0], ['right', '→', 0, 1]
];
const keyboard = {ArrowUp:'up', w:'up', ArrowLeft:'left', a:'left', ArrowDown:'down', s:'down', ArrowRight:'right', d:'right'};
const cells = map.join('');
const validLocale = locale => Object.hasOwn(copy, locale);
const language = navigator.language.split('-')[0];
const fresh = () => ({ position:start, active:false, taught:false, gate:false, open:false, attempts:0, choices:[] });
let state = fresh();
let locale = validLocale(language) ? language : 'en';
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved?.version === 1 && Number.isInteger(saved.state?.position)
      && cells[saved.state.position] && cells[saved.state.position] !== '#'
      && Array.isArray(saved.state.choices)) {
    state = { ...state, ...saved.state };
    if (validLocale(saved.locale)) locale = saved.locale;
  }
} catch {}
let panel = '';
let previousFocus;
let feedback = '';
let saveError = false;

function t(key) { return copy[locale][key]; }
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({version:1, locale, state}));
    saveError = false;
  } catch { saveError = true; }
}
function nextCell(origin, dy, dx) {
  const row = Math.floor(origin / 5) + dy;
  const col = origin % 5 + dx;
  return row >= 0 && row < 5 && col >= 0 && col < 5 ? row * 5 + col : -1;
}
function button(label, className, action) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  btn.onclick = action;
  return btn;
}
function listen() {
  const voice = $('voice');
  voice.currentTime = 0;
  void voice.play().catch(() => {
    if (panel === 'question') {
      state.attempts = Math.max(2, state.attempts);
      save();
      renderPanel();
    }
  });
}
function openPanel(name) {
  panel = name;
  if (!$('event').open) {
    previousFocus = document.activeElement;
    renderPanel();
    $('event').showModal();
  } else {
    renderPanel();
    $('event-content').querySelector('button')?.focus();
  }
}
function closePanel() {
  const voice = $('voice');
  voice.pause();
  panel = '';
  $('event').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}
function move(index, focus = false) {
  if (!state.active || !state.taught || state.open || panel || !cells[index] || cells[index] === '#'
      || !directions.some(([, , dy, dx]) => nextCell(state.position, dy, dx) === index)) return;
  if (cells[index] === 'G' && !state.gate) {
    if (!state.choices.length) {
      const wrong = ['さ','ち'];
      wrong.splice(Math.floor(Math.random() * 3), 0, 'き');
      state.choices = wrong;
      save();
    }
    feedback = '';
    openPanel('question');
    listen();
    return;
  }
  state.position = index;
  feedback = '';
  save();
  render();
  if (focus) $('maze').children[index].focus();
  if (cells[index] === 'C') openPanel('chest');
}
function choose(char) {
  if (panel !== 'question') return;
  if (char !== 'き') {
    state.attempts++;
    feedback = 'tryAgain';
    save();
    renderPanel();
    $('event-content').querySelector('button').focus();
    listen();
    return;
  }
  state.gate = true;
  feedback = 'openPath';
  save();
  closePanel();
  render();
  $('maze').children[state.position].focus();
}
function renderPanel() {
  if (!panel) return;
  const title = document.createElement('h2');
  title.id = 'event-title';
  const icon = document.createElement('div');
  icon.className = 'event-icon';
  icon.setAttribute('aria-hidden','true');
  const note = document.createElement('p');
  note.setAttribute('role','status');
  const actions = document.createElement('div');
  actions.className = 'event-actions';
  if (panel === 'learn') {
    title.textContent = t('learn');
    note.textContent = t('learnBody');
    icon.textContent = 'き';
    icon.lang = 'ja';
    actions.append(button('♫ ' + t('listen'), 'secondary', listen), button(t('begin'), 'primary', () => {
      state.taught = true;
      save();
      closePanel();
      render();
      $('maze').children[state.position].focus();
    }));
  } else if (panel === 'question') {
    title.textContent = t('question');
    icon.textContent = '✦';
    icon.classList.add('forest-spirit');
    note.textContent = feedback ? t(feedback) : t('choose');
    if (state.attempts >= 2) {
      const hint = document.createElement('strong');
      hint.textContent = ' ' + t('hint') + ' → き';
      note.append(hint);
    }
    const choices = document.createElement('div');
    choices.className = 'choices';
    state.choices.forEach((char, index) => {
      const choice = button(char, 'choice', () => choose(char));
      choice.lang = 'ja';
      choice.dataset.spirit = char;
      choice.title = String(index + 1);
      choices.append(choice);
    });
    actions.append(button('♫ ' + t('listen'), 'secondary', listen), choices,
      button(t('back'), 'quiet', () => { closePanel(); render(); }));
  } else if (panel === 'chest') {
    title.textContent = t('chest');
    icon.classList.add('treasure-icon');
    actions.append(button(t('treasure'), 'primary', () => {
      state.open = true;
      save();
      render();
      openPanel('result');
    }));
  } else {
    title.textContent = t('cleared');
    icon.textContent = 'き';
    icon.lang = 'ja';
    note.textContent = t('collection');
    actions.append(button('♫ ' + t('listen'), 'secondary', listen),
      button(t('back'), 'quiet', () => { closePanel(); render(); $('begin').focus(); }));
  }
  $('event-content').replaceChildren(icon, title, note, actions);
}
function render() {
  document.documentElement.lang = locale;
  $('language').value = locale;
  $('chapter').textContent = t('chapter');
  $('title').textContent = t('title');
  $('description').textContent = t('description');
  $('map-title').textContent = t('map');
  $('begin').textContent = t(state.open ? 'reset' : state.active ? 'resume' : 'begin') + '  →';
  $('progress').textContent = '✦  ' + (state.gate ? '1 / 1' : '0 / 1') + '   ·   ' + t('chest') + ' ' + (state.open ? '1 / 1' : '0 / 1');
  $('status').textContent = saveError ? t('cannotSave') : state.open ? t('cleared') : feedback ? t(feedback) : t(state.active ? 'move' : 'ready');
  const adjacent = directions.map(([, , dy, dx]) => nextCell(state.position, dy, dx));
  $('maze').replaceChildren(...[...cells].map((cell, index) => {
    if (cell === '#') {
      const wall = document.createElement('span');
      wall.className = 'wall';
      wall.setAttribute('aria-hidden','true');
      return wall;
    }
    const current = state.position === index;
    const tile = button(current ? '●' : cell === 'G' && !state.gate ? '✦' : cell === 'C' && state.open ? '✧' : '', 'tile', () => move(index, true));
    const label = current ? 'location' : cell === 'G' && !state.gate ? 'gate' : cell === 'C' ? 'chest' : 'empty';
    tile.setAttribute('aria-label', t(label));
    tile.dataset.kind = label;
    tile.disabled = !current && (!state.active || !state.taught || state.open || !adjacent.includes(index));
    if (current) tile.setAttribute('aria-current','location');
    return tile;
  }));
  $('arrows').replaceChildren(...directions.map(([name, glyph, dy, dx]) => {
    const target = nextCell(state.position, dy, dx);
    const control = button(glyph, 'direction', () => move(target));
    control.setAttribute('aria-label',t(name));
    control.disabled = !state.active || !state.taught || state.open || !cells[target] || cells[target] === '#';
    return control;
  }));
  renderPanel();
}

$('language').replaceChildren(...languages.map(([code, name]) => new Option(name, code)));
$('language').onchange = ({target}) => { locale = target.value; save(); render(); };
$('begin').onclick = () => {
  if (state.open) state = fresh();
  state.active = true;
  save();
  render();
  if (!state.taught) openPanel('learn');
  else if (cells[state.position] === 'C') openPanel('chest');
  else $('maze').children[state.position].focus();
};
$('event').addEventListener('cancel', event => { event.preventDefault(); closePanel(); render(); });
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.tagName === 'SELECT') return;
  if (panel === 'question' && /^[1-3]$/.test(event.key)) {
    event.preventDefault();
    choose(state.choices[Number(event.key) - 1]);
    return;
  }
  if (panel) return;
  const direction = directions.find(([name]) => name === keyboard[event.key] || name === keyboard[event.key.toLowerCase()]);
  if (!direction || !state.active) return;
  event.preventDefault();
  if (!event.repeat) move(nextCell(state.position, direction[2], direction[3]), true);
});
render();
