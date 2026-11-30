import { copy, languages } from './copy.mjs';
import { addPoints, chestPoints, points } from './scoring.mjs';
import { neighbor, questions, stages } from './stages.mjs';
import { duckMusic, effect, setBattleMode, setVolume, startMusic, stopEffect, volume } from './audio.mjs';
import { makeLadder, resolveRound, symbols } from './minigames.mjs';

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
  stageScore:0, totalScore:0, opened:[], broken:[], open:false, encounter:null, attempts:0, choices:[]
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
    if (!Number.isSafeInteger(state.stageScore)) state.stageScore = 0;
    if (!Number.isSafeInteger(state.totalScore)) state.totalScore = state.stageScore;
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
function encounter() {
  const wall = maze().breakables.indexOf(state.encounter);
  if (wall >= 0) return { wall:true, question:wall % questions.length };
  return maze().gates.find(gate => gate.cell === state.encounter);
}
const question = () => questions[encounter()?.question ?? 0];
let lastAnswer;
let lastEncounter;
let round;
let retryTimer;
let ladderBoard;
const hands = ['✊','✋','✌'];
const handKeys = ['rockHand','paperHand','scissorsHand'];
let audioRequest = 0;
let selectedChoice = 0;
let battleScanTimer;
let litChoice = 0;
let panel = '';
let previousFocus;
let feedback = '';
let saveError = false;
let scoreChange = 0;

function t(key) { return copy[locale][key]; }
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({version:2, locale, state}));
    saveError = false;
  } catch { saveError = true; }
}
function score(amount, allowDebt = false) {
  const result = addPoints(state.stageScore, state.totalScore, amount, allowDebt);
  state.stageScore = result.stageScore;
  state.totalScore = result.totalScore;
  scoreChange = result.change;
}
function scoreDisplay() {
  const number = new Intl.NumberFormat(locale);
  for (const [id, key] of [['stage-score','stageScore'],['total-score','totalScore']]) {
    $(id + '-label').textContent = t(key);
    $(id).textContent = number.format(state[key]);
  }
  $('score-change').textContent = scoreChange ? (scoreChange > 0 ? '+' : '−') + number.format(Math.abs(scoreChange)) : '';
  $('score-change').dataset.negative = String(scoreChange < 0);
  $('score-guide-label').textContent = t('scoreRules');
  $('score-guide').textContent = t('scoreGuide').replace('{chest}', number.format(chestPoints(state.stage)));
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
  startMusic();
  const request = ++audioRequest;
  voice.volume = volume('voice') / 100;
  const source = 'assets/' + item.audio + (phrase ? '-phrase' : '-kana') + '.mp3';
  voice.pause();
  if (voice.getAttribute('src') !== source) voice.src = source;
  else voice.currentTime = 0;
  const showAudioHint = () => {
    if (request !== audioRequest) return;
    duckMusic(false);
    if (panel === 'question' && !phrase) {
      state.attempts = Math.max(2, state.attempts);
      save();
      renderPanel();
      focusChoice(selectedChoice);
    }
  };
  if (voice.volume === 0) showAudioHint();
  else void voice.play().catch(showAudioHint);
}
function isMonster(gate = encounter()) {
  return Boolean(gate && !gate.wall && !gate.roman && !gate.minigame);
}
function stopBattleScan() {
  clearTimeout(battleScanTimer);
  battleScanTimer = undefined;
}
function startBattleScan() {
  stopBattleScan();
  litChoice = 0;
  let turns = 0;
  function tick() {
    const cards = $('event-content').querySelectorAll('.battle-choices .choice');
    if (!cards.length) return;
    if (!document.hidden) {
      litChoice = (litChoice + 1) % cards.length;
      cards.forEach((card, index) => { card.dataset.lit = String(index === litChoice); });
      turns++;
    }
    schedule();
  }
  function schedule() {
    const cycle = Math.floor(turns / 3);
    battleScanTimer = setTimeout(tick, Math.max(420, 1050 - state.stage * 50 - cycle * 75));
  }
  schedule();
}
function openPanel(name) {
  stopBattleScan();
  panel = name;
  const monsterQuestion = name === 'question' && isMonster();
  if (monsterQuestion) startBattleScan();
  setBattleMode(monsterQuestion);
  $('event').classList.toggle('battle-dialog', monsterQuestion);
  if (!$('event').open) {
    previousFocus = document.activeElement;
    renderPanel();
    $('event').showModal();
  } else {
    renderPanel();
    $('event-content').querySelector('button')?.focus();
  }
  if (name === 'result') $('event-content').querySelector('.primary')?.focus();
}
function closePanel() {
  stopBattleScan();
  if (panel === 'result') stopEffect('applause');
  clearTimeout(retryTimer);
  ++audioRequest;
  $('voice').pause();
  duckMusic(false);
  setBattleMode(false);
  panel = '';
  $('event').close();
  if (previousFocus?.isConnected) previousFocus.focus();
}
function focusChoice(index) {
  selectedChoice = index;
  $('event-content').querySelectorAll('.choice').forEach((choice, i) => {
    choice.dataset.selected = String(i === selectedChoice);
    if (i === selectedChoice) choice.focus({preventScroll:true});
  });
}
function moveDialogFocus(dy, dx) {
  const buttons = [...$('event-content').querySelectorAll('button:not(:disabled)')];
  const current = document.activeElement;
  if (!buttons.includes(current)) {
    (buttons.find(button => button.matches('.primary')) ?? buttons[0])?.focus();
    return;
  }

  const origin = current.getBoundingClientRect();
  const x = origin.left + origin.width / 2;
  const y = origin.top + origin.height / 2;
  let nearest;
  let best = Infinity;
  for (const button of buttons) {
    const rect = button.getBoundingClientRect();
    const offsetX = rect.left + rect.width / 2 - x;
    const offsetY = rect.top + rect.height / 2 - y;
    const forward = offsetX * dx + offsetY * dy;
    const sideways = Math.abs(dx ? offsetY : offsetX);
    if (forward <= 2) continue;
    const distance = forward + sideways * (dx ? 5 : 1.5);
    if (distance < best) {
      best = distance;
      nearest = button;
    }
  }
  nearest?.focus();
}
function move(index, focus = false) {
  const {cells, breakables} = maze();
  if (!state.active || !state.taught || state.open || panel || !cells[index]
      || !directions.some(([, , dy, dx]) => nextCell(state.position, dy, dx) === index)) return;
  const closedWall = cells[index] === '#' && !state.broken.includes(index);
  if (closedWall && !breakables.includes(index)) return;
  if (closedWall || (cells[index] === 'G' && !state.opened.includes(index))) {
    showQuestion(index);
    return;
  }
  state.position = index;
  scoreChange = 0;
  startMusic();
  effect('step');
  feedback = '';
  save();
  render();
  if (focus) focusCell(index);
  if (cells[index] === 'C') openPanel('chest');
}
function showQuestion(index) {
  scoreChange = 0;
  scoreDisplay();
  if (maze().gates.some(gate => gate.cell === index && gate.minigame)) {
    state.encounter = index;
    state.choices = [];
    round = null;
    ladderBoard = makeLadder();
    save();
    openPanel('minigame');
    focusChoice(0);
    return;
  }
  if (state.encounter !== index || state.choices.length !== 3) {
    state.encounter = index;
    state.attempts = 0;
    const item = question();
    state.choices = [...item.alternatives];
    state.choices.splice(Math.floor(Math.random() * 3), 0, item.answer);
    save();
  }
  feedback = '';
  openPanel('question');
  focusChoice(0);
  if (!encounter()?.roman) listen();
}
function answerUsesPhrase() {
  return !lastEncounter?.roman && !lastEncounter?.wall;
}
function choose(char) {
  if (panel !== 'question') return;
  const item = question();
  if (char !== item.answer) {
    state.attempts++;
    const monster = isMonster();
    score(points.miss, monster);
    scoreDisplay();
    feedback = monster ? 'battleMiss' : 'tryAgain';
    effect('retry');
    save();
    renderPanel();
    focusChoice(selectedChoice);
    if (!encounter()?.roman) listen();
    return;
  }
  lastEncounter = encounter();
  if (lastEncounter?.wall) state.broken.push(state.encounter);
  else state.opened.push(state.encounter);
  score(lastEncounter?.wall ? points.wall : lastEncounter?.roman ? points.rock : points.monster);
  state.encounter = null;
  state.choices = [];
  state.attempts = 0;
  lastAnswer = item;
  effect(answerUsesPhrase() ? 'correct' : 'break');
  save();
  openPanel('answer');
  render();
  $('event-content').querySelector('.primary')?.focus();
  listen(item, answerUsesPhrase());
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
  feedback = lastEncounter?.wall ? 'wallOpened' : lastEncounter?.roman ? 'rockOpened' : 'openPath';
  render();
  focusCell(state.position);
}
function nextStage() {
  closePanel();
  const next = (state.stage + 1) % stages.length;
  const carry = next === 0 ? 0 : state.totalScore;
  state = { ...fresh(next), active:true, totalScore:carry };
  scoreChange = 0;
  feedback = '';
  save();
  render();
  if (!state.taught) openPanel('learn');
  else focusCell(state.position);
}
function playRound(game, choice) {
  if (round) return;
  round = {choice, ...resolveRound(game, choice, Math.random, ladderBoard)};
  startMusic();
  effect(round.win ? 'correct' : 'retry');
  if (round.win) {
    state.opened.push(state.encounter);
    score(points.minigame);
    scoreDisplay();
    save();
  }
  renderPanel();
  $('event-content').querySelector(round.win ? '.primary' : '.quiet')?.focus();
  if (!round.win) {
    retryTimer = setTimeout(() => {
      round = null;
      ladderBoard = makeLadder();
      renderPanel();
      focusChoice(0);
    }, 1450);
  }
}
function ladderView(result) {
  const ladder = document.createElement('div');
  ladder.className = 'ladder';
  ladder.setAttribute('aria-hidden','true');
  for (let column = 0; column < 3; column++) {
    const rail = document.createElement('span');
    rail.className = 'ladder-rail';
    rail.style.left = (15 + column * 35) + '%';
    ladder.append(rail);
  }
  let column = result?.choice;
  for (const [row, left] of ladderBoard.entries()) {
    const bridge = document.createElement('span');
    const crossed = column === left || column === left + 1;
    bridge.className = crossed ? 'ladder-bridge crossed' : 'ladder-bridge';
    bridge.style.left = (15 + left * 35) + '%';
    bridge.style.top = (20 + row * 19) + '%';
    ladder.append(bridge);
    if (crossed) column = column === left ? left + 1 : left;
  }
  return ladder;
}
function renderMinigame(title, icon, note, actions) {
  const {minigame:game, landmark} = encounter();
  title.textContent = t(game);
  icon.classList.add('minigame-icon');
  icon.dataset.landmark = landmark;
  note.textContent = t(!round ? game + 'Help' : round.win ? 'gameWin' : round.tie ? 'gameTie' : 'gameLose');
  if (game === 'roulette') {
    const wheel = document.createElement('div');
    wheel.className = 'roulette';
    wheel.setAttribute('aria-hidden','true');
    const disk = document.createElement('div');
    disk.className = 'roulette-disk';
    symbols.forEach(symbol => {
      const mark = document.createElement('span');
      mark.textContent = symbol;
      disk.append(mark);
    });
    if (round) {
      disk.classList.add('spinning');
      disk.style.setProperty('--turn', (1080 - round.prize * 120) + 'deg');
    }
    wheel.append(disk);
    actions.append(wheel);
  } else if (game === 'ladder') {
    actions.append(ladderView(round));
  }
  const choices = document.createElement('div');
  choices.className = 'choices minigame-choices';
  const river = game === 'riverCrossing';
  if (river) choices.classList.add('river-stones');
  const names = game === 'roulette' ? symbols : game === 'rps' ? hands : ['1','2','3'];
  names.forEach((name,index) => {
    const option = button(name,'choice',() => playRound(game,index));
    option.setAttribute('aria-label', game === 'rps' ? t(handKeys[index]) : name);
    option.dataset.selected = String(index === selectedChoice);
    option.onfocus = () => {
      selectedChoice = index;
      Array.from(choices.children).forEach((entry,i) => { entry.dataset.selected = String(i === index); });
    };
    option.disabled = Boolean(round);
    if (round && index === round.choice) option.classList.add('round-pick');
    if (round && game === 'draw') option.textContent = index === round.prize ? '★' : '–';
    if (round && game === 'ladder') option.textContent = index === round.prize ? '★' : String(index + 1);
    if (round && river) {
      if (index === round.prize) option.classList.add('safe-stone');
      else if (index === round.choice) option.classList.add('sinking-stone');
    }
    choices.append(option);
  });
  actions.append(choices);
  if (round) {
    const result = document.createElement('p');
    result.className = 'minigame-result';
    const detail = game === 'rps' ? hands[round.choice] + ' × ' + hands[round.opponent]
      : game === 'roulette' ? symbols[round.choice] + ' → ' + symbols[round.prize]
      : game === 'ladder' ? (round.choice + 1) + ' → ' + (round.destination + 1) + ' / ★ ' + (round.prize + 1)
      : '★ ' + (round.prize + 1);
    result.textContent = t('gameResult') + ' · ' + detail;
    actions.append(result);
    if (round.win) actions.append(button(t('back'), 'primary', () => {
      state.encounter = null;
      save();
      closePanel();
      feedback = 'gameWin';
      render();
      focusCell(state.position);
    }));
  } else {
    const controls = document.createElement('small');
    controls.className = 'keyboard-hint';
    controls.textContent = t('choiceKeys');
    actions.append(controls);
  }
  if (!round?.win) actions.append(button(t('back'), 'quiet', () => {
    closePanel();
    render();
    focusCell(state.position);
  }));
}
function chestCelebration() {
  const burst = document.createElement('div');
  burst.className = 'chest-celebration';
  burst.setAttribute('aria-hidden','true');
  for (let index = 0; index < 36; index++) {
    const piece = document.createElement('i');
    const side = index < 18 ? 1 : -1;
    const lane = index % 18;
    piece.style.setProperty('--side', side);
    piece.style.setProperty('--spread', (32 + (lane * 23) % 134) + 'px');
    piece.style.setProperty('--lift', (28 + (lane * 17) % 94) + 'px');
    piece.style.setProperty('--delay', ((lane * 21) % 170) + 'ms');
    piece.style.setProperty('--left', side === 1 ? '7%' : '93%');
    burst.append(piece);
  }
  return burst;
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
  } else if (panel === 'minigame') {
    renderMinigame(title, icon, note, actions);
  } else if (panel === 'question') {
    const gate = encounter();
    const roman = gate?.roman;
    const monster = isMonster(gate);
    title.textContent = t(roman ? 'kanaRock' : gate?.wall ? 'crackedWall' : gate?.surprise ? 'surprise' : 'question');
    if (roman) {
      icon.classList.add('kana-rock-icon');
      icon.textContent = roman;
      icon.lang = 'en';
      icon.removeAttribute('aria-hidden');
    } else if (gate?.wall) {
      icon.classList.add('cracked-wall-icon');
    } else {
      icon.classList.add('forest-spirit','battle-monster');
      if (gate?.surprise) icon.classList.add('spirit-surprise');
    }
    note.textContent = feedback ? t(roman ? 'rockRetry' : feedback) : t(roman ? 'rockChoose' : gate?.wall ? 'wallListen' : 'choose');
    if (state.attempts >= 2) {
      const hint = document.createElement('strong');
      hint.textContent = ' ' + t('hint') + ' → ' + question().answer;
      note.append(hint);
    }
    const choices = document.createElement('div');
    choices.className = monster ? 'choices battle-choices' : 'choices';
    state.choices.forEach((char, index) => {
      const choice = button(char, 'choice', () => choose(char));
      choice.lang = 'ja';
      if (gate?.wall) choice.dataset.hammer = String(index);
      else if (monster) {
        choice.dataset.weapon = String(index);
        choice.dataset.lit = String(index === litChoice);
      } else choice.dataset.spirit = String(index);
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
    controls.textContent = t(monster ? 'battleKeys' : 'choiceKeys');
    if (!roman && !gate?.wall) actions.append(phraseLine(question(), false));
    if (!roman && !monster) actions.append(button('♫ ' + t('listen'), 'secondary', () => listen()));
    actions.append(choices, controls,
      button(t('back'), 'quiet', () => { closePanel(); render(); }));
  } else if (panel === 'answer') {
    title.textContent = t('correct');
    if (!answerUsesPhrase()) {
      icon.classList.add('kana-rock-icon','rock-shattered');
      if (lastEncounter?.wall) icon.classList.add('wall-shattered');
      icon.textContent = lastAnswer.answer;
      icon.removeAttribute('aria-hidden');
      icon.lang = 'ja';
      note.textContent = t(lastEncounter?.wall ? 'wallOpened' : 'rockOpened');
    } else {
      icon.classList.add('forest-spirit','spirit-cleared');
      note.textContent = t('openPath');
      actions.append(phraseLine(lastAnswer, true));
    }
    actions.append(button('♫ ' + t('listen'), 'secondary', () => listen(lastAnswer, answerUsesPhrase())),
      button(t('back'), 'primary', continueGame));
  } else if (panel === 'chest') {
    title.textContent = t('chest');
    icon.classList.add('treasure-icon');
    actions.append(button(t('treasure'), 'primary', () => {
      effect('chest');
      effect('applause');
      state.open = true;
      score(chestPoints(state.stage));
      save();
      render();
      openPanel('result');
    }));
  } else {
    title.textContent = t('cleared');
    icon.classList.add('treasure-icon','treasure-open');
    note.textContent = t('collection');
    const clearScores = document.createElement('div');
    clearScores.className = 'clear-scores';
    const number = new Intl.NumberFormat(locale);
    for (const stat of ['stageScore','totalScore']) {
      const statLine = document.createElement('span');
      const amount = document.createElement('strong');
      amount.textContent = number.format(state[stat]);
      statLine.append(t(stat), amount);
      clearScores.append(statLine);
    }
    actions.append(clearScores);
    const review = document.createElement('div');
    review.className = 'review';
    for (const gate of maze().gates) {
      if (gate.minigame) continue;
      const item = questions[gate.question];
      const label = gate.roman ? item.answer : item.prefix + item.answer + (item.suffix ?? '');
      const replay = button(label + ' ♫', 'secondary', () => listen(item, !gate.roman));
      replay.lang = 'ja';
      review.append(replay);
    }
    actions.append(review, button(t(state.stage === stages.length - 1 ? 'reset' : 'next'), 'primary', nextStage),
      button(t('back'), 'quiet', () => { closePanel(); render(); $('begin').focus(); }));
  }
  if ((panel === 'question' && isMonster()) || (scoreChange && ['question','answer','minigame','result'].includes(panel))) {
    const delta = document.createElement('output');
    delta.className = 'event-score';
    delta.dataset.negative = String(scoreChange < 0);
    delta.textContent = $('score-change').textContent;
    actions.append(delta);
  }
  $('event-content').replaceChildren(icon, title, note, actions);
  if (panel === 'result') $('event-content').append(chestCelebration());
}
function render() {
  document.documentElement.lang = locale;
  $('language').setAttribute('aria-label', t('language'));
  $('language-label').textContent = t('language');
  for (const flag of $('language').querySelectorAll('button')) {
    flag.setAttribute('aria-pressed', String(flag.dataset.locale === locale));
  }
  $('audio-label').textContent = '♫ ' + t('audio');
  for (const channel of ['music','effects','voice']) $(channel + '-label').textContent = t(channel);
  $('chapter').textContent = t('chapter');
  $('title').textContent = t('title');
  scoreDisplay();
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
    const gate = cell === 'G' && !state.opened.includes(index) ? gates.find(entry => entry.cell === index) : null;
    const label = gate?.minigame ? gate.landmark : gate?.roman ? 'kanaRock' : gate && !gate.surprise ? 'gate' : cell === 'C' ? 'chest' : 'empty';
    if (gate?.roman) {
      tile.textContent = gate.roman;
      tile.lang = 'en';
    }
    tile.setAttribute('aria-label', current ? t('location') : t(label) + (gate?.roman ? ' · ' + gate.roman : gate?.minigame ? ' · ' + t(gate.minigame) : ''));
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

const flagIcons = ['🇬🇧','🇻🇳','🇹🇭','🇲🇾','🇮🇩','🇪🇸','🇯🇵'];
$('language').replaceChildren(...languages.map(([code, name], index) => {
  const flag = button(flagIcons[index], 'language-flag', () => {
    locale = code;
    save();
    render();
  });
  flag.dataset.locale = code;
  flag.title = name;
  flag.setAttribute('aria-label', name);
  return flag;
}));
$('begin').onclick = () => {
  startMusic();
  if (state.open) { nextStage(); return; }
  state.active = true;
  save();
  render();
  if (!state.taught) openPanel('learn');
  else if (state.position === maze().chest) openPanel('chest');
  else if (state.encounter !== null && !state.opened.includes(state.encounter) && directions.some(([, , dy, dx]) => nextCell(state.position, dy, dx) === state.encounter)) {
    showQuestion(state.encounter);
  } else focusCell(state.position);
};
for (const channel of ['music','effects','voice']) {
  const slider = $(channel + '-volume');
  slider.value = volume(channel);
  slider.oninput = () => {
    setVolume(channel, Number(slider.value));
    if (channel === 'voice') {
      $('voice').volume = volume(channel) / 100;
      if (!$('voice').volume) $('voice').pause();
    }
    if (state.active) startMusic();
  };
}
$('voice').addEventListener('playing', () => duckMusic(true));
for (const event of ['pause','ended','error']) {
  $('voice').addEventListener(event, () => duckMusic(false));
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    ++audioRequest;
    $('voice').pause();
    duckMusic(false);
  }
});
$('event').addEventListener('cancel', event => { event.preventDefault(); closePanel(); render(); });
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.tagName === 'SELECT') return;
  if (panel) {
    const arrow = event.key.startsWith('Arrow') && directions.find(([name]) => name === keyboard[event.key]);
    if (arrow) {
      event.preventDefault();
      moveDialogFocus(arrow[2], arrow[3]);
    } else if (event.code === 'Space' || event.key === ' ') {
      const selected = document.activeElement;
      if (!selected.matches('#event-content button:not(:disabled)')) return;
      event.preventDefault();
      if (!event.repeat) {
        const lit = selected.matches('.battle-choices .choice') &&
          $('event-content').querySelector('.battle-choices [data-lit=true]');
        (lit || selected).click();
      }
    } else if ((panel === 'question' || (panel === 'minigame' && !round)) && /^[1-3]$/.test(event.key)) {
      event.preventDefault();
      if (!event.repeat) $('event-content').querySelectorAll('.choice')[Number(event.key) - 1]?.click();
    }
    return;
  }
  const direction = directions.find(([name]) => name === keyboard[event.key] || name === keyboard[event.key.toLowerCase()]);
  if (!direction || !state.active) return;
  event.preventDefault();
  if (!event.repeat) move(nextCell(state.position, direction[2], direction[3]), true);
});
render();
