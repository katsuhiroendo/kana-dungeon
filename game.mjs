import { copy, languages } from './copy.mjs';
import { neighbor, questions, stages } from './stages.mjs';

const $ = id => document.getElementById(id);
const key = 'kana-dungeon:v2';
const directions = [
  ['up', '↑', -1, 0], ['left', '←', 0, -1],
  ['down', '↓', 1, 0], ['right', '→', 0, 1]
];
const keyboard = {ArrowUp:'up', w:'up', ArrowLeft:'left', a:'left', ArrowDown:'down', s:'down', ArrowRight:'right', d:'right'};
const validLocale = locale => Object.hasOwn(copy, locale);
const language = navigator.language.split('-')[0];
const fresh = (stage = 0) => ({
  stage, position:stages[stage].start, active:false, taught:stage !== 0,
  opened:[], broken:[], open:false, encounter:null, attempts:0, choices:[]
});
let state = fresh();
let locale = validLocale(language) ? language : 'en';
try {
  const saved = JSON.parse(localStorage.getItem(key));
  const stage = stages[saved?.state?.stage];
  if (saved?.version === 2 && stage && Number.isInteger(saved.state.position)
      && stage.cells[saved.state.position]
      && (stage.cells[saved.state.position] !== '#' || (stage.breakables.includes(saved.state.position)
        && Array.isArray(saved.state.broken) && saved.state.broken.includes(saved.state.position)))
      && Array.isArray(saved.state.opened) && Array.isArray(saved.state.choices)) {
    state = { ...state, ...saved.state };
    if (validLocale(saved.locale)) locale = saved.locale;
  } else if (!saved) {
    const old = JSON.parse(localStorage.getItem('kana-dungeon:v1'));
    const previous = old?.state;
    if (old?.version === 1 && previous && stages[0].cells[previous.position] !== '#'
        && Number.isInteger(previous.position) && stages[0].cells[previous.position]) {
      state = { ...state, position:previous.position, active:previous.active,
        taught:previous.taught, opened:previous.gate ? [12] : [], open:previous.open };
      if (validLocale(old.locale)) locale = old.locale;
    }
  }
} catch {}
const maze = () => stages[state.stage];
const question = () => questions[maze().gates.find(gate => gate.cell === state.encounter)?.question ?? 0];
let lastAnswer;
let audioRequest = 0;
let selectedChoice = 0;
let wallToBreak;
let panel = '';
let previousFocus;
let feedback = '';
let saveError = false;

function t(key) { return copy[locale][key]; }
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({version:2, locale, state}));
    saveError = false;
  } catch { saveError = true; }
}
function nextCell(origin, dy, dx) {
  return neighbor(origin, dy, dx, maze().size);
}
function focusCell(index) {
  $('maze').querySelector(`[data-cell="${index}"]`)?.focus({preventScroll:true});
}
function button(label, className, action) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.textContent = label;
  btn.onclick = action;
  return btn;
}
function listen(item = question(), phrase = false) {
  const voice = $('voice');
  const request = ++audioRequest;
  const source = 'assets/' + item.audio + (phrase ? '-phrase' : '-kana') + '.mp3';
  voice.pause();
  if (voice.getAttribute('src') !== source) voice.src = source;
  else voice.currentTime = 0;
  void voice.play().catch(() => {
    if (request === audioRequest && panel === 'question' && !phrase) {
      state.attempts = Math.max(2, state.attempts);
      save();
      renderPanel();
      focusChoice(selectedChoice);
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
  ++audioRequest;
  $('voice').pause();
  panel = '';
  $('event').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}
function focusChoice(index) {
  selectedChoice = index;
  $('event-content').querySelectorAll('.choice').forEach((choice, i) => {
    choice.dataset.selected = String(i === selectedChoice);
    if (i === selectedChoice) choice.focus();
  });
}
function breakWall() {
  if (panel !== 'wall' || !maze().breakables.includes(wallToBreak)) return;
  state.broken.push(wallToBreak);
  state.position = wallToBreak;
  wallToBreak = undefined;
  save();
  closePanel();
  feedback = 'wallOpened';
  render();
  focusCell(state.position);
}
function move(index, focus = false) {
  const {cells} = maze();
  if (!state.active || !state.taught || state.open || panel || !cells[index]
      || !directions.some(([, , dy, dx]) => nextCell(state.position, dy, dx) === index)) return;
  if (cells[index] === '#' && !state.broken.includes(index)) {
    if (maze().breakables.includes(index)) {
      wallToBreak = index;
      openPanel('wall');
    }
    return;
  }
  if (cells[index] === 'G' && !state.opened.includes(index)) {
    if (state.encounter !== index) {
      state.encounter = index;
      state.attempts = 0;
      state.choices = [...question().alternatives];
      state.choices.splice(Math.floor(Math.random() * 3), 0, question().answer);
      save();
    }
    feedback = '';
    openPanel('question');
    focusChoice(0);
    listen();
    return;
  }
  state.position = index;
  feedback = '';
  save();
  render();
  if (focus) focusCell(index);
  if (cells[index] === 'C') openPanel('chest');
}
function choose(char) {
  if (panel !== 'question') return;
  const item = question();
  if (char !== item.answer) {
    state.attempts++;
    feedback = 'tryAgain';
    save();
    renderPanel();
    focusChoice(selectedChoice);
    listen();
    return;
  }
  state.opened.push(state.encounter);
  state.encounter = null;
  state.choices = [];
  state.attempts = 0;
  lastAnswer = item;
  save();
  openPanel('answer');
  render();
  $('event-content').querySelector('button')?.focus();
  listen(item, true);
}

function phraseLine(item, answer) {
  const phrase = document.createElement('p');
  phrase.className = 'phrase';
  phrase.lang = 'ja';
  const missing = document.createElement('strong');
  missing.className = 'phrase-letter';
  missing.textContent = answer ? item.answer : '　';
  phrase.append(item.prefix, missing, item.suffix ?? '');
  return phrase;
}
function continueGame() {
  closePanel();
  feedback = 'openPath';
  render();
  focusCell(state.position);
}
function nextStage() {
  closePanel();
  state = { ...fresh((state.stage + 1) % stages.length), active:true };
  feedback = '';
  save();
  render();
  if (!state.taught) openPanel('learn');
  else focusCell(state.position);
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
    actions.append(button('♫ ' + t('listen'), 'secondary', () => listen()), button(t('begin'), 'primary', () => {
      state.taught = true;
      save();
      closePanel();
      render();
      focusCell(state.position);
    }));
  } else if (panel === 'question') {
    const surprise = maze().gates.some(gate => gate.cell === state.encounter && gate.surprise);
    title.textContent = t(surprise ? 'surprise' : 'question');
    icon.classList.add('forest-spirit');
    if (surprise) icon.classList.add('spirit-surprise');
    note.textContent = feedback ? t(feedback) : t('choose');
    if (state.attempts >= 2) {
      const hint = document.createElement('strong');
      hint.textContent = ' ' + t('hint') + ' → ' + question().answer;
      note.append(hint);
    }
    const choices = document.createElement('div');
    choices.className = 'choices';
    state.choices.forEach((char, index) => {
      const choice = button(char, 'choice', () => choose(char));
      choice.lang = 'ja';
      choice.dataset.spirit = String(index);
      choice.title = String(index + 1);
      choice.dataset.selected = String(index === selectedChoice);
      choice.onfocus = () => {
        selectedChoice = index;
        Array.from(choices.children).forEach((option, i) => { option.dataset.selected = String(i === index); });
      };
      choices.append(choice);
    });
    const controls = document.createElement('small');
    controls.className = 'keyboard-hint';
    controls.textContent = t('choiceKeys');
    actions.append(phraseLine(question(), false), button('♫ ' + t('listen'), 'secondary', () => listen()), choices, controls,
      button(t('back'), 'quiet', () => { closePanel(); render(); }));
  } else if (panel === 'wall') {
    title.textContent = t('crackedWall');
    icon.classList.add('cracked-wall-icon');
    note.textContent = t('wallQuestion');
    actions.append(button(t('breakWall'), 'primary', breakWall),
      button(t('back'), 'quiet', () => { closePanel(); render(); focusCell(state.position); }));
  } else if (panel === 'answer') {
    title.textContent = t('correct');
    icon.classList.add('forest-spirit','spirit-cleared');
    note.textContent = t('openPath');
    actions.append(phraseLine(lastAnswer, true),
      button('♫ ' + t('listen'), 'secondary', () => listen(lastAnswer, true)),
      button(t('back'), 'primary', continueGame));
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
    icon.classList.add('treasure-icon','treasure-open');
    note.textContent = t('collection');
    const review = document.createElement('div');
    review.className = 'review';
    for (const gate of maze().gates) {
      const item = questions[gate.question];
      const replay = button(item.prefix + item.answer + (item.suffix ?? '') + ' ♫', 'secondary', () => listen(item, true));
      replay.lang = 'ja';
      review.append(replay);
    }
    actions.append(review, button(t(state.stage === stages.length - 1 ? 'reset' : 'next'), 'primary', nextStage),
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
  const {cells, size, gates, chest, terrain, breakables} = maze();
  $('map-title').textContent = t('map') + ' · ' + (state.stage + 1) + ' / ' + stages.length + ' · ' + size + '×' + size;
  $('begin').textContent = t(state.open ? (state.stage === stages.length - 1 ? 'reset' : 'next') : state.active ? 'resume' : 'begin') + '  →';
  $('progress').textContent = '✦  ' + state.opened.length + ' / ' + gates.length + '   ·   ' + t('chest') + ' ' + (state.open ? '1 / 1' : '0 / 1');
  $('status').textContent = saveError ? t('cannotSave') : state.open ? t('cleared') : feedback ? t(feedback) :
    state.position === chest ? t('treasure') : t(state.active ? 'move' : 'ready');
  const adjacent = directions.map(([, , dy, dx]) => nextCell(state.position, dy, dx));
  const visible = Math.min(9, size);
  const row = Math.max(0, Math.min(size - visible, Math.floor(state.position / size) - 4));
  const col = Math.max(0, Math.min(size - visible, state.position % size - 4));
  $('maze').style.setProperty('--columns', visible);
  $('map-position').textContent = size > visible ? (state.position % size + 1) + ' / ' + size + ' · ' + (Math.floor(state.position / size) + 1) + ' / ' + size : '';
  const indices = Array.from({length:visible ** 2}, (_, i) => (row + Math.floor(i / visible)) * size + col + i % visible);
  $('maze').replaceChildren(...indices.map(index => {
    const cell = cells[index];
    if (cell === '#' && !state.broken.includes(index)) {
      if (breakables.includes(index)) {
        const wall = button('', 'wall breakable', () => move(index, true));
        wall.dataset.cell = index;
        wall.disabled = !state.active || state.open || !adjacent.includes(index);
        wall.setAttribute('aria-label', t('crackedWall'));
        return wall;
      }
      const wall = document.createElement('span');
      wall.className = 'wall';
      if (terrain[index]) {
        wall.dataset.terrain = terrain[index];
        wall.setAttribute('role','img');
        wall.setAttribute('aria-label', t(terrain[index]));
        wall.title = t(terrain[index]);
      } else wall.setAttribute('aria-hidden','true');
      return wall;
    }
    const current = state.position === index;
    const tile = button('', 'tile', () => {
      if (current && index === chest && !state.open) openPanel('chest');
      else move(index, true);
    });
    const label = cell === 'G' && !state.opened.includes(index) && !gates.find(gate => gate.cell === index)?.surprise ? 'gate' : cell === 'C' ? 'chest' : 'empty';
    tile.setAttribute('aria-label', t(current ? 'location' : label));
    tile.dataset.kind = label;
    tile.dataset.cell = index;
    tile.disabled = !current && (!state.active || !state.taught || state.open || !adjacent.includes(index));
    if (current) tile.setAttribute('aria-current','location');
    if (state.open && label === 'chest') tile.classList.add('treasure-open');
    return tile;
  }));
  $('arrows').replaceChildren(...directions.map(([name, glyph, dy, dx]) => {
    const target = nextCell(state.position, dy, dx);
    const control = button(glyph, 'direction', () => move(target));
    control.setAttribute('aria-label',t(name));
    control.disabled = !state.active || !state.taught || state.open || !cells[target] || (cells[target] === '#' && !state.broken.includes(target) && !breakables.includes(target));
    return control;
  }));
  renderPanel();
}

$('language').replaceChildren(...languages.map(([code, name]) => new Option(name, code)));
$('language').onchange = ({target}) => { locale = target.value; save(); render(); };
$('begin').onclick = () => {
  if (state.open) { nextStage(); return; }
  state.active = true;
  save();
  render();
  if (!state.taught) openPanel('learn');
  else if (state.position === maze().chest) openPanel('chest');
  else if (state.encounter !== null && directions.some(([, , dy, dx]) => nextCell(state.position, dy, dx) === state.encounter)) {
    openPanel('question');
    focusChoice(0);
    listen();
  } else focusCell(state.position);
};
$('event').addEventListener('cancel', event => { event.preventDefault(); closePanel(); render(); });
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.tagName === 'SELECT') return;
  if (panel === 'question') {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const delta = ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1;
      focusChoice((selectedChoice + delta + state.choices.length) % state.choices.length);
    } else if (/^[1-3]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) choose(state.choices[Number(event.key) - 1]);
    } else if (event.code === 'Space' && event.target.matches('.choice')) {
      event.preventDefault();
      if (!event.repeat) choose(state.choices[selectedChoice]);
    }
    return;
  }
  if (panel) return;
  const direction = directions.find(([name]) => name === keyboard[event.key] || name === keyboard[event.key.toLowerCase()]);
  if (!direction || !state.active) return;
  event.preventDefault();
  if (!event.repeat) move(nextCell(state.position, direction[2], direction[3]), true);
});
render();
