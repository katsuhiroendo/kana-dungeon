import { copy, languages } from './copy.mjs?v=ranking-popup';
import { addPoints, chestPoints, chestRange, minigamePoints, minigameRange, monsterPoints, monsterRange, points } from './scoring.mjs?v=battle-win';
import { mazeForStage, neighbor, stages } from './stages.mjs?v=random-maze';
import { battleQuestionOrder, courseQuestion, courses } from './courses.mjs?v=random-maze';
import { duckMusic, effect, pauseGameAudio, setBattleMode, setCinematicMode, setVolume, startMusic, stopEffect, volume } from './audio.mjs?v=courses';
import { ladderDestination, makeLadder, resolveRound, symbols } from './minigames.mjs';

const $ = id => document.getElementById(id);
const key = 'kana-dungeon:v2';

const JLS_API_ORIGIN = location.hostname === 'localhost' || location.hostname === '127.0.0.1'
  ? 'http://localhost:8787'
  : 'https://jls-prod.xendouk.workers.dev';
const SHARED_SECRET = 'jls-kana-dungeon-sso-secret-202611';

let session = null;
let studioTop3 = [];
let studioMyBest = null;
const localRankingKey = 'kana-dungeon:ranking:v1';

function parseBase64Url(str) {
  try {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function verifyTicket(ticket, secret) {
  try {
    if (!ticket || typeof ticket !== 'string') return null;
    const parts = ticket.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const sigBytes = parseBase64Url(sigB64);
    if (!sigBytes) return null;

    const enc = new TextEncoder();
    const keyObj = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const isValid = await crypto.subtle.verify('HMAC', keyObj, sigBytes, enc.encode(payloadB64));
    if (!isValid) return null;

    const payloadBytes = parseBase64Url(payloadB64);
    if (!payloadBytes) return null;
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now - 60) return null;
    if (payload.aud !== 'kana-dungeon') return null;
    if (!payload.uid) return null;

    return payload;
  } catch {
    return null;
  }
}

async function initSession() {
  const urlParams = new URLSearchParams(window.location.search);
  const ticketParam = urlParams.get('ticket');

  if (ticketParam) {
    session = await verifyTicket(ticketParam, SHARED_SECRET);
    if (session) {
      session.ticket = ticketParam;
      try {
        sessionStorage.setItem('kana-dungeon-jls-session', JSON.stringify(session));
        localStorage.setItem('kana-dungeon-sso-ticket', ticketParam);
      } catch {}
      urlParams.delete('ticket');
      const newQuery = urlParams.toString();
      const newUrl = window.location.pathname + (newQuery ? '?' + newQuery : '') + window.location.hash;
      window.history.replaceState({}, document.title, newUrl);
    }
  }

  if (!session) {
    try {
      const stored = sessionStorage.getItem('kana-dungeon-jls-session');
      if (stored) session = JSON.parse(stored);
    } catch {}
  }

  if (session && !session.ticket) {
    try {
      const savedTicket = localStorage.getItem('kana-dungeon-sso-ticket');
      if (savedTicket) session.ticket = savedTicket;
    } catch {}
  }
}

const DEFAULT_ADVENTURERS = {
  hiragana: [
    { name: 'Taro (Hero)', nameJa: '勇者タロウ', course: 'hiragana', stage: 4, score: 2450 },
    { name: 'Hana (Mage)', nameJa: '魔法使いハナ', course: 'hiragana', stage: 3, score: 1820 },
    { name: 'Ken (Fighter)', nameJa: '剣士ケン', course: 'hiragana', stage: 2, score: 1250 },
  ],
  katakana: [
    { name: 'Leon (Knight)', nameJa: '騎士レオン', course: 'katakana', stage: 4, score: 2600 },
    { name: 'Sara (Archer)', nameJa: '射手サラ', course: 'katakana', stage: 3, score: 1950 },
    { name: 'Locke (Rogue)', nameJa: '盗賊ロック', course: 'katakana', stage: 2, score: 1300 },
  ],
  n5: [
    { name: 'Ryu (Samurai)', nameJa: '侍リュウ', course: 'n5', stage: 4, score: 2800 },
    { name: 'Kage (Ninja)', nameJa: '忍者カゲ', course: 'n5', stage: 3, score: 2100 },
    { name: 'Ren (Monk)', nameJa: '修験者レン', course: 'n5', stage: 2, score: 1400 },
  ],
  n4: [
    { name: 'Masamune (General)', nameJa: '将軍マサムネ', course: 'n4', stage: 4, score: 3200 },
    { name: 'Komei (Tactician)', nameJa: '軍師コウメイ', course: 'n4', stage: 3, score: 2500 },
    { name: 'Musashi (Master)', nameJa: '剣豪ムサシ', course: 'n4', stage: 2, score: 1600 },
  ],
};

function getDisplayTop3(rawTop3 = [], targetCourse = course) {
  const fallbackList = DEFAULT_ADVENTURERS[targetCourse] || DEFAULT_ADVENTURERS.hiragana;
  const isJa = locale === 'ja';

  const realEntries = (Array.isArray(rawTop3) ? rawTop3 : []).map(item => ({
    name: item.name || 'Adventurer',
    course: item.course || targetCourse,
    stage: typeof item.stage === 'number' ? item.stage : 0,
    score: Number(item.score) || 0,
    isMe: !!item.isMe,
    isDefault: false
  }));

  const defaultEntries = fallbackList.map(item => ({
    name: isJa ? item.nameJa : item.name,
    course: item.course,
    stage: item.stage,
    score: item.score,
    isMe: false,
    isDefault: true
  }));

  const combined = [...realEntries, ...defaultEntries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.isDefault ? 1 : -1;
  });

  return combined.slice(0, 3).map((item, idx) => ({
    ...item,
    rank: idx + 1
  }));
}

function readLocalRanking() {
  try {
    const data = JSON.parse(localStorage.getItem(localRankingKey));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveLocalRanking(entry) {
  try {
    const list = readLocalRanking();
    const existing = list.findIndex(r => r.name === entry.name && r.course === entry.course);
    if (existing >= 0) {
      if (entry.score > list[existing].score) list[existing] = entry;
    } else {
      list.push(entry);
    }
    list.sort((a, b) => b.score - a.score);
    localStorage.setItem(localRankingKey, JSON.stringify(list.slice(0, 10)));
  } catch {}
}

async function fetchTop3(targetCourse = course) {
  const ticket = session?.ticket || localStorage.getItem('kana-dungeon-sso-ticket') || '';
  try {
    const url = `${JLS_API_ORIGIN}/api/v1/kana-dungeon/top3?course=${targetCourse}${ticket ? `&ticket=${ticket}` : ''}`;
    const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.top3)) {
        studioTop3 = data.top3;
        studioMyBest = data.myBest || null;
        return data;
      }
    }
  } catch {}

  const localList = readLocalRanking().filter(r => r.course === targetCourse || targetCourse === 'all');
  studioTop3 = localList.slice(0, 3).map((r, i) => ({
    rank: i + 1,
    name: r.name,
    course: r.course,
    stage: r.stage,
    score: r.score,
    isMe: session?.uid ? r.uid === session.uid : false
  }));

  if (!studioMyBest && localList.length > 0) {
    const myBestLocal = localList.find(r => session?.uid ? r.uid === session.uid : true);
    if (myBestLocal) {
      studioMyBest = {
        score: myBestLocal.score,
        stage: myBestLocal.stage,
        course: myBestLocal.course
      };
    }
  }

  return { top3: studioTop3, myBest: studioMyBest };
}

async function submitScore(targetCourse = course, stage = state.stage, score = state.totalScore) {
  const playerName = session?.name || 'Adventurer';
  saveLocalRanking({
    uid: session?.uid || 'local',
    name: playerName,
    course: targetCourse,
    stage,
    score
  });

  const ticket = session?.ticket || localStorage.getItem('kana-dungeon-sso-ticket');
  if (!ticket) return await fetchTop3(targetCourse);

  try {
    const url = `${JLS_API_ORIGIN}/api/v1/kana-dungeon/scores`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        ticket,
        course: targetCourse,
        stage,
        score
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.top3)) {
        studioTop3 = data.top3;
        studioMyBest = data.myBest || null;
        return data;
      }
    }
  } catch {}
  return await fetchTop3(targetCourse);
}

async function showRankingDialog(targetCourse = course, onContinue = null, isEnding = false) {
  const dialog = $('ranking-dialog');
  if (!dialog) return;

  $('ranking-title').textContent = t('top3Title');
  $('ranking-sub').textContent = t('top3Sub') + ' · ' + t(targetCourse);
  $('ranking-close').textContent = isEnding ? t('closeBtn') : t('rankingClose');

  const rowsContainer = $('ranking-rows');
  const myBestContainer = $('ranking-mybest');
  rowsContainer.textContent = '';
  myBestContainer.hidden = true;

  await fetchTop3(targetCourse);

  const format = new Intl.NumberFormat(locale);
  const medals = ['🥇', '🥈', '🥉'];
  const displayList = getDisplayTop3(studioTop3, targetCourse);

  displayList.forEach(item => {
    const row = document.createElement('div');
    row.className = `ranking-row rank-${item.rank}` + (item.isMe ? ' is-me' : '');

    const badge = document.createElement('span');
    badge.className = 'rank-badge';
    badge.textContent = `${medals[item.rank - 1] || ''} ${item.rank}`;

    const player = document.createElement('div');
    player.className = 'rank-player';
    const name = document.createElement('strong');
    name.className = 'rank-name';
    name.textContent = item.name || 'Adventurer';

    const detail = document.createElement('span');
    detail.className = 'rank-detail';
    const tag = document.createElement('span');
    tag.className = 'rank-tag';
    tag.textContent = t(item.course || targetCourse);
    detail.append(tag, document.createTextNode(` ${t('stageWord')} ${item.stage + 1}`));

    player.append(name, detail);

    const scoreEl = document.createElement('strong');
    scoreEl.className = 'rank-score';
    scoreEl.textContent = format.format(item.score);

    row.append(badge, player, scoreEl);
    rowsContainer.append(row);
  });

  if (studioMyBest) {
    myBestContainer.hidden = false;
    myBestContainer.replaceChildren();
    const label = document.createElement('span');
    label.className = 'mybest-label';
    label.textContent = t('myBestLabel');

    const score = document.createElement('strong');
    score.className = 'mybest-score';
    score.textContent = `#${studioMyBest.rank} · ${format.format(studioMyBest.score)} pts`;

    myBestContainer.append(label, score);
  }

  $('ranking-close').onclick = () => {
    dialog.close();
    if (typeof onContinue === 'function') onContinue();
  };

  if (!dialog.open) {
    dialog.showModal();
    $('ranking-close').focus();
  }
}
const directions = [
  ['up', '↑', -1, 0], ['left', '←', 0, -1],
  ['down', '↓', 1, 0], ['right', '→', 0, 1]
];
const keyboard = {ArrowUp:'up', w:'up', ArrowLeft:'left', a:'left', ArrowDown:'down', s:'down', ArrowRight:'right', d:'right'};
const validLocale = locale => Object.hasOwn(copy, locale);
const language = navigator.language.split('-')[0];
const fresh = (stage = 0, mazeSeed) => ({
  stage, mazeSeed, position:mazeForStage(stage, mazeSeed).start, active:false, taught:stage !== 0,
  stageScore:0, totalScore:0, opened:[], broken:[], open:false, encounter:null, attempts:0, choices:[]
});
const requestedCourse = new URLSearchParams(location.search).get('course');
let course = Object.hasOwn(courses, requestedCourse) ? requestedCourse : 'hiragana';
const progressKey = id => id === 'hiragana' ? key : key + ':' + id;
let locale = validLocale(language) ? language : 'en';
function loadProgress(id, restoreLocale = false) {
  const initial = fresh();
  const originalOrder = courses[id].map((_, index) => index);
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey(id)));
    const stageIndex = saved?.state?.stage;
    const stage = stages[stageIndex] && mazeForStage(stageIndex, saved.state.mazeSeed);
    if (restoreLocale) {
      const savedLocale = localStorage.getItem('kana-dungeon:language') ?? saved?.locale;
      if (validLocale(savedLocale)) locale = savedLocale;
    }
    if (saved?.version === 2 && stage && Number.isInteger(saved.state.position)
        && stage.cells[saved.state.position]
        && (stage.cells[saved.state.position] !== '#' || (stage.breakables.includes(saved.state.position)
          && Array.isArray(saved.state.broken) && saved.state.broken.includes(saved.state.position)))
        && Array.isArray(saved.state.opened) && Array.isArray(saved.state.choices)) {
      const progress = {...initial, ...saved.state};
      if (progress.active && (!Array.isArray(progress.battleOrder) ||
          progress.battleOrder.length !== originalOrder.length ||
          !originalOrder.every(index => progress.battleOrder.includes(index)))) {
        progress.battleOrder = originalOrder;
      }
      if (!Number.isSafeInteger(progress.stageScore)) progress.stageScore = 0;
      if (!Number.isSafeInteger(progress.totalScore)) progress.totalScore = progress.stageScore;
      return progress;
    }
    if (!saved && id === 'hiragana') {
      const old = JSON.parse(localStorage.getItem('kana-dungeon:v1'));
      const previous = old?.state;
      if (old?.version === 1 && Number.isInteger(previous?.position)
          && stages[0].cells[previous.position] && stages[0].cells[previous.position] !== '#') {
        if (restoreLocale && validLocale(old.locale)) locale = old.locale;
        return {...initial, position:previous.position, active:previous.active,
          taught:previous.taught, battleOrder:originalOrder, opened:previous.gate ? [12] : [], open:previous.open};
      }
    }
  } catch {}
  return initial;
}
let state = loadProgress(course, true);
const kanjiCourse = () => course === 'n5' || course === 'n4';
const rockClue = gate => course === 'hiragana' ? gate.roman : courseQuestion(course, state.stage, gate, maze()).clue;
const maze = () => mazeForStage(state.stage, state.mazeSeed);
function encounter() {
  const wall = maze().breakables.indexOf(state.encounter);
  if (wall >= 0) return { cell:state.encounter, wall:true, question:maze().wallQuestions[wall] };
  return maze().gates.find(gate => gate.cell === state.encounter);
}
function questionFor(gate) {
  if (!gate || isMonster(gate)) {
    const slot = gate?.question ?? 0;
    return courses[course][state.battleOrder?.[slot] ?? slot];
  }
  return courseQuestion(course, state.stage, gate, maze());
}
const question = () => questionFor(encounter());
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
    localStorage.setItem(progressKey(course), JSON.stringify({version:2, locale, state}));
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
  $('score-guide').textContent = t('scoreGuide').replace('{chest}', number.formatRange(...chestRange(state.stage)))
    .replace('{minigame}', number.formatRange(...minigameRange))
    .replace('{monster}', number.formatRange(...monsterRange));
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
    if (panel === 'question') {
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
  const cardCount = state.choices.length;
  let cycle = 0;
  let order = [];
  function nextChoice(previous) {
    if (!order.length) {
      order = Array.from({length: cardCount}, (_, index) => index);
      const firstChoices = order.filter(index => index !== previous);
      const first = firstChoices[Math.floor(Math.random() * firstChoices.length)] ?? 0;
      order.splice(first, 1);
      for (let index = order.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [order[index], order[other]] = [order[other], order[index]];
      }
      return first;
    }
    return order.shift();
  }
  litChoice = nextChoice(-1);
  function tick() {
    const cards = $('event-content').querySelectorAll('.battle-choices .choice');
    if (!cards.length) return;
    if (!document.hidden) {
      if (!order.length) cycle++;
      litChoice = nextChoice(litChoice);
      cards.forEach((card, index) => { card.dataset.lit = String(index === litChoice); });
    }
    schedule();
  }
  function schedule() {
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
  $('event').classList.toggle('ending-dialog', name === 'ending');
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
  if (!state.active || state.paused || !state.taught || state.open || panel || !cells[index]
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
  const sameEncounter = state.encounter === index;
  state.encounter = index;
  const item = question();
  const expected = [item.answer, ...item.alternatives];
  if (!sameEncounter || state.choices.length !== expected.length ||
      !expected.every(character => state.choices.includes(character))) {
    state.attempts = 0;
    state.choices = [...item.alternatives];
    state.choices.splice(Math.floor(Math.random() * 3), 0, item.answer);
    save();
  }
  feedback = '';
  openPanel('question');
  focusChoice(0);
  if (!encounter()?.roman) listen(question(), isMonster() || kanjiCourse());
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
    if (!encounter()?.roman) listen(item, kanjiCourse());
    return;
  }
  lastEncounter = encounter();
  if (lastEncounter?.wall) state.broken.push(state.encounter);
  else state.opened.push(state.encounter);
  score(lastEncounter?.wall ? points.wall : lastEncounter?.roman ? points.rock : monsterPoints());
  state.encounter = null;
  state.choices = [];
  state.attempts = 0;
  lastAnswer = item;
  effect(answerUsesPhrase() ? 'correct' : 'break');
  save();
  openPanel('answer');
  render();
  $('event-content').querySelector('.primary')?.focus();
  listen(item, answerUsesPhrase() || kanjiCourse());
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
  const battleOrder = next === 0 ? battleQuestionOrder(course) : state.battleOrder;
  const mazeSeed = next === 0 ? newMazeSeed() : state.mazeSeed;
  state = {...fresh(next, mazeSeed), active:true, totalScore:carry, battleOrder};
  scoreChange = 0;
  feedback = '';
  save();
  render();
  if (!state.taught) openPanel('learn');
  else focusCell(state.position);
}
const ladderTraceMs = 1400;
const rouletteSpinMs = 1400;
function playRound(game, choice) {
  if (round) return;
  round = {choice, ...resolveRound(game, choice, Math.random, ladderBoard)};
  if (round.win) {
    state.opened.push(state.encounter);
    score(minigamePoints());
    save();
  } else if (!round.tie) {
    score(points.miss, true);
    save();
  }
  startMusic();
  if (['ladder','roulette'].includes(game) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    round.tracing = true;
    renderPanel();
    retryTimer = setTimeout(() => {
      round.tracing = false;
      revealRound(game);
    }, game === 'roulette' ? rouletteSpinMs : ladderTraceMs);
  } else revealRound(game);
}
function revealRound(game) {
  effect(round.win ? 'correct' : 'retry');
  scoreDisplay();
  renderPanel();
  $('event-content').querySelector(round.win ? '.primary' : '.quiet')?.focus();
  if (!round.win) {
    retryTimer = setTimeout(() => {
      round = null;
      scoreChange = 0;
      scoreDisplay();
      ladderBoard = makeLadder();
      renderPanel();
      focusChoice(0);
    }, game === 'ladder' ? 2600 : 1450);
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
  const route = [];
  let column = result?.choice;
  let lastY = 3;
  const x = index => 15 + index * 35;
  for (const [row, left] of ladderBoard.entries()) {
    const y = 20 + row * 19;
    const bridge = document.createElement('span');
    bridge.className = 'ladder-bridge';
    bridge.style.left = x(left) + '%';
    bridge.style.top = y + '%';
    ladder.append(bridge);
    if (!result) continue;
    const next = ladderDestination([left], column);
    if (next === column) continue;
    route.push([x(column), lastY, x(column), y], [x(column), y, x(next), y]);
    column = next;
    lastY = y;
  }
  if (result) route.push([x(column), lastY, x(column), 97]);
  route.forEach(([x1, y1, x2, y2], index) => {
    const line = document.createElement('span');
    line.className = 'ladder-trace';
    line.style.left = Math.min(x1, x2) + '%';
    line.style.top = y1 + '%';
    line.style.width = x1 === x2 ? '4px' : Math.abs(x2 - x1) + '%';
    line.style.height = y1 === y2 ? '4px' : (y2 - y1) + '%';
    if (result.tracing) {
      const duration = ladderTraceMs / route.length;
      line.animate(
        [{transform: x1 === x2 ? 'scaleY(0)' : 'scaleX(0)'}, {transform:'scale(1)'}],
        {duration, delay:index * duration, fill:'both'},
      );
      line.style.transformOrigin = x1 > x2 ? 'right top' : 'left top';
    }
    ladder.append(line);
  });
  const goals = document.createElement('div');
  goals.className = 'ladder-goals';
  for (let index = 0; index < 3; index++) {
    const goal = document.createElement('span');
    goal.style.left = x(index) + '%';
    const revealed = result && !result.tracing;
    goal.textContent = (index + 1) + ' ' + (revealed ? (index === result.prize ? '★' : '×') : '?');
    if (revealed) {
      if (index === result.destination) goal.dataset.arrived = 'true';
      if (index === result.prize) goal.dataset.prize = 'true';
    }
    goals.append(goal);
  }
  ladder.append(goals);
  return ladder;
}
function renderMinigame(title, icon, note, actions) {
  const {minigame:game, landmark} = encounter();
  title.textContent = t(game);
  icon.classList.add('minigame-icon');
  icon.dataset.landmark = landmark;
  note.textContent = t(!round || round.tracing ? game + 'Help' : round.win ? 'gameWin' : round.tie ? 'gameTie' : 'gameLose');
  if (game === 'rps' && round) {
    const verdict = note.textContent;
    note.classList.add('rps-reveal');
    note.dataset.outcome = round.win ? 'win' : round.tie ? 'tie' : 'lose';
    const matchup = document.createElement('span');
    matchup.className = 'rps-matchup';
    for (const index of [round.choice, round.opponent]) {
      if (matchup.childElementCount) {
        const versus = document.createElement('span');
        versus.className = 'rps-versus';
        versus.textContent = 'VS';
        matchup.append(versus);
      }
      const hand = document.createElement('span');
      hand.className = 'rps-hand';
      hand.textContent = hands[index];
      hand.setAttribute('role', 'img');
      hand.setAttribute('aria-label', t(handKeys[index]));
      matchup.append(hand);
    }
    const result = document.createElement('strong');
    result.textContent = verdict;
    note.replaceChildren(matchup, result);
  }
  if (game === 'roulette') {
    const wheel = document.createElement('div');
    wheel.className = 'roulette';
    wheel.setAttribute('aria-hidden','true');
    const disk = document.createElement('div');
    disk.className = 'roulette-disk';
    symbols.forEach((symbol, index) => {
      const mark = document.createElement('span');
      mark.textContent = symbol;
      if (round && !round.tracing && round.prize === index) mark.dataset.prize = 'true';
      disk.append(mark);
    });
    if (round) {
      if (round.tracing) {
        disk.classList.add('spinning');
        disk.style.setProperty('--spin-time', rouletteSpinMs + 'ms');
      } else {
        wheel.dataset.outcome = round.win ? 'win' : 'lose';
      }
      disk.style.setProperty('--turn', (1080 - round.prize * 120) + 'deg');
    }
    const table = document.createElement('div');
    table.className = 'roulette-table';
    wheel.append(disk);
    table.append(wheel);
    actions.append(table);
  }
  const choices = document.createElement('div');
  choices.className = 'choices minigame-choices';
  const river = game === 'riverCrossing';
  if (river) choices.classList.add('river-stones');
  if (game === 'draw') choices.classList.add('lottery-tickets');
  if (game === 'roulette') choices.classList.add('roulette-bets');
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
    if (game === 'draw') {
      const paper = document.createElement('span');
      paper.className = 'lottery-paper';
      const label = document.createElement('span');
      label.className = 'lottery-label';
      label.lang = 'ja';
      const opened = round?.choice === index;
      label.textContent = opened ? (round.win ? 'あたり' : 'はずれ') : '福';
      if (opened) {
        option.dataset.lotteryResult = round.win ? 'win' : 'lose';
        option.setAttribute('aria-label', name + ' · ' + t(round.win ? 'gameWin' : 'gameLose'));
      }
      const fold = document.createElement('span');
      fold.className = 'lottery-fold';
      fold.setAttribute('aria-hidden', 'true');
      paper.append(label, fold);
      option.replaceChildren(paper);
    }
    if (round && river) {
      if (index === round.prize) option.classList.add('safe-stone');
      else if (index === round.choice) option.classList.add('broken-stone');
    }
    choices.append(option);
  });
  if (game === 'ladder') choices.classList.add('ladder-entrances');
  actions.append(choices);
  if (game === 'ladder') actions.append(ladderView(round));
  if (round?.tracing) return;
  if (round) {
    if (!['draw','rps','roulette'].includes(game)) {
      const result = document.createElement('p');
      result.className = 'minigame-result';
      const detail = game === 'ladder'
        ? (round.choice + 1) + ' → ' + (round.destination + 1) + ' / ★ ' + (round.prize + 1)
        : '★ ' + (round.prize + 1);
      result.textContent = t('gameResult') + ' · ' + detail;
      actions.append(result);
    }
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
function celebrateChest(content, chest) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'chest-celebration';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  if (!context) return;
  content.append(canvas);

  const random = (min, max) => min + Math.random() * (max - min);
  const palette = ['#f6c850', '#fff2a4', '#ff7183', '#67debc', '#84c4ff', '#d4a3f4'];
  const pieces = Array.from({length: 116}, (_, index) => ({
    delay: random(0, index < 82 ? .18 : .65),
    x: random(-.08, .08),
    vx: random(-.72, .72),
    vy: random(-430, -180),
    gravity: random(145, 225),
    phase: random(0, Math.PI * 2),
    spin: random(-4, 4),
    flutter: random(4, 9),
    width: random(4, 10),
    height: random(8, 17),
    color: palette[index % palette.length],
  }));

  const start = performance.now();
  function draw(now) {
    if (!canvas.isConnected) return;
    const elapsed = (now - start) / 1000;
    if (elapsed >= 4.8 || !$('event').open) {
      canvas.remove();
      return;
    }
    const bounds = canvas.getBoundingClientRect();
    const origin = chest.getBoundingClientRect();
    const resolution = Math.min(devicePixelRatio, 2);
    const width = Math.round(bounds.width * resolution);
    const height = Math.round(bounds.height * resolution);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(resolution, 0, 0, resolution, 0, 0);
    context.clearRect(0, 0, bounds.width, bounds.height);
    const opening = origin.top - bounds.top + origin.height * .52;
    const center = origin.left - bounds.left + origin.width / 2;
    for (const piece of pieces) {
      const time = elapsed - piece.delay;
      if (time < 0) continue;
      const drift = (1 - Math.exp(-time * 1.45)) / 1.45;
      const flutter = time * piece.flutter + piece.phase;
      const x = center + bounds.width * (piece.x + piece.vx * drift)
        + (Math.sin(flutter) - Math.sin(piece.phase)) * 9;
      const y = opening + piece.vy * drift + piece.gravity * time ** 2 / 2;
      const flip = Math.cos(flutter);
      context.save();
      context.translate(x, y);
      context.rotate(piece.phase + piece.spin * time + Math.sin(flutter) * .28);
      context.globalAlpha = Math.min(1, (4.8 - elapsed) * 2) * (flip < 0 ? .72 : 1);
      context.fillStyle = piece.color;
      const paperWidth = piece.width * Math.max(.12, Math.abs(flip));
      context.fillRect(-paperWidth / 2, -piece.height / 2, paperWidth, piece.height);
      context.restore();
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
function finishEnding() {
  if (panel !== 'ending') return;
  $('ending-video')?.pause();
  setCinematicMode(false);
  effect('applause');
  openPanel('result');
  void submitScore(course, state.stage, state.totalScore).then(() => {
    setTimeout(() => {
      showRankingDialog(course, null, true);
    }, 1200);
  });
}
function renderEnding() {
  const title = document.createElement('h2');
  title.id = 'event-title';
  title.textContent = t('ending');
  const video = document.createElement('video');
  video.id = 'ending-video';
  video.playsInline = true;
  video.src = course === 'hiragana' ? 'assets/ending.mp4' : 'assets/ending-' + course + '.mp4';
  video.volume = volume('music') / 100;
  video.muted = volume('music') === 0;
  video.addEventListener('ended', finishEnding, {once:true});
  video.addEventListener('error', finishEnding, {once:true});
  const skip = button(t('skipEnding'), 'quiet', finishEnding);
  $('event-content').replaceChildren(title, video, skip);
}
function renderPanel() {
  if (!panel) return;
  if (panel === 'ending') {
    if (!$('ending-video')) renderEnding();
    return;
  }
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
    title.textContent = t(course === 'hiragana' ? 'learn' : 'courseLearn');
    note.textContent = t('learnBody');
    icon.textContent = question().answer;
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
    title.textContent = t(roman ? (course === 'hiragana' ? 'kanaRock' : 'courseRockTitle')
      : gate?.wall ? 'crackedWall' : gate?.surprise ? 'surprise' : 'question');
    if (roman) {
      icon.classList.add('kana-rock-icon');
      icon.textContent = rockClue(gate);
      icon.lang = kanjiCourse() ? 'ja' : 'en';
      icon.removeAttribute('aria-hidden');
    } else if (gate?.wall) {
      icon.classList.add('cracked-wall-icon');
    } else {
      icon.classList.add('forest-spirit','battle-monster');
      if (gate?.surprise) icon.classList.add('spirit-surprise');
    }
    const original = course === 'hiragana';
    note.textContent = feedback ? t(roman ? (original ? 'rockRetry' : 'courseRetry') : feedback)
      : t(roman ? (original ? 'rockChoose' : 'courseRock') : gate?.wall ? (original ? 'wallListen' : 'courseWall')
        : original ? 'choose' : 'courseChoose');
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
      if (gate?.wall || roman) choice.dataset.hammer = String(index);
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
    if (kanjiCourse() || (!roman && !gate?.wall)) actions.append(phraseLine(question(), false));
    if (!roman && !monster) actions.append(button('♫ ' + t('listen'), 'secondary', () => listen(question(), kanjiCourse())));
    const footer = document.createElement('div');
    footer.className = 'question-footer';
    footer.append(button(t('back'), 'quiet', () => { closePanel(); render(); }),
      button(t('saveExit'), 'quiet', saveAndExit));
    actions.append(choices, controls, footer);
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
    }
    if (answerUsesPhrase() || kanjiCourse()) actions.append(phraseLine(lastAnswer, true));
    actions.append(button('♫ ' + t('listen'), 'secondary', () => listen(lastAnswer, answerUsesPhrase() || kanjiCourse())),
      button(t('back'), 'primary', continueGame));
  } else if (panel === 'chest') {
    title.textContent = t('chest');
    icon.classList.add('treasure-icon');
    actions.append(button(t('treasure'), 'primary', () => {
      if (state.open) return;
      effect('chest');
      state.open = true;
      score(chestPoints(state.stage));
      save();
      render();
      if (state.stage === stages.length - 1) {
        setCinematicMode(true);
        openPanel('ending');
        const video = $('ending-video');
        void video?.play().catch(() => {
          if (panel !== 'ending') return;
          video.muted = true;
          void video.play().catch(finishEnding);
        });
      } else {
        effect('applause');
        openPanel('result');
      }
    }));
  } else {
    title.textContent = t('cleared');
    icon.classList.add('treasure-icon','treasure-open');
    note.textContent = t('collection');
    const clearScores = document.createElement('div');
    clearScores.className = 'clear-scores';
    const number = new Intl.NumberFormat(locale);
    if (scoreChange > 0) {
      const reward = document.createElement('output');
      reward.className = 'chest-reward';
      reward.textContent = '+' + number.format(scoreChange);
      icon.removeAttribute('aria-hidden');
      icon.append(reward);
    }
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
      const item = questionFor(gate);
      const label = gate.roman ? item.answer : item.prefix + item.answer + (item.suffix ?? '');
      const replay = button(label + ' ♫', 'secondary', () => listen(item, !gate.roman || kanjiCourse()));
      replay.lang = 'ja';
      review.append(replay);
    }
    actions.append(review);
    const clearedCourse = state.stage === stages.length - 1;
    const nextCourse = clearedCourse ? {katakana:'n5', n5:'n4'}[course] : undefined;
    if (nextCourse) {
      const next = button(t(nextCourse) + ' →', 'primary', () => {
        closePanel();
        selectCourse(nextCourse);
        $('begin').focus();
      });
      actions.append(next);
    }
    actions.append(button(t(clearedCourse ? 'reset' : 'next'), nextCourse ? 'secondary' : 'primary', nextStage),
      button(t('back'), 'quiet', () => { closePanel(); render(); $('begin').focus(); }));
  }
  const battleMiss = panel === 'question' && isMonster() && feedback === 'battleMiss' && scoreChange < 0;
  const battleWin = panel === 'answer' && isMonster(lastEncounter) && scoreChange > 0;
  if (scoreChange && ((panel === 'answer' && !battleWin) || (panel === 'question' && !battleMiss))) {
    const delta = document.createElement('output');
    delta.className = 'event-score';
    delta.dataset.negative = String(scoreChange < 0);
    delta.textContent = $('score-change').textContent;
    actions.append(delta);
  }
  $('event-content').replaceChildren(icon, title, note, actions);
  if (battleWin || battleMiss || (panel === 'minigame' && round && !round.tracing && scoreChange)) {
    const reward = document.createElement('div');
    reward.className = 'event-score-pop';
    reward.dataset.negative = String(scoreChange < 0);
    if (battleWin) {
      reward.classList.add('battle-win-pop');
      const rays = document.createElement('span');
      rays.className = 'battle-reward-rays';
      rays.setAttribute('aria-hidden', 'true');
      reward.append(rays);
    } else if (panel === 'minigame' && round.win) reward.classList.add('minigame-win-pop');
    if (scoreChange > 0) {
      const mark = document.createElement('span');
      mark.className = 'event-score-mark';
      mark.textContent = '✦';
      mark.setAttribute('aria-hidden', 'true');
      reward.append(mark);
    }
    const amount = document.createElement('output');
    amount.textContent = $('score-change').textContent;
    reward.append(amount);
    $('event-content').append(reward);
  }
  if (panel === 'result') celebrateChest($('event-content'), icon);
}
function render() {
  document.documentElement.lang = locale;
  document.body.dataset.course = course;
  $('courses').setAttribute('aria-label', t('course'));
  for (const option of $('courses').children) {
    option.textContent = t(option.dataset.course);
    option.setAttribute('aria-pressed', String(option.dataset.course === course));
  }
  $('save-exit').textContent = t('saveExit');
  $('save-exit').hidden = !state.active || Boolean(state.paused) || state.open;
  $('show-ranking').textContent = '🏆 ' + t('rankingBtn');
  $('show-ranking').hidden = state.active && !state.paused && !state.open;
  $('language').setAttribute('aria-label', t('language'));
  $('language-label').textContent = t('language');
  for (const flag of $('language').querySelectorAll('button')) {
    flag.setAttribute('aria-pressed', String(flag.dataset.locale === locale));
  }
  $('audio-label').textContent = '♫ ' + t('audio');
  for (const channel of ['music','effects','voice']) $(channel + '-label').textContent = t(channel);
  $('chapter').textContent = course === 'hiragana' ? t('chapter') : t(course);
  $('title').textContent = t('title');
  scoreDisplay();
  $('description').textContent = t(course === 'hiragana' ? 'description' : 'courseChoose');
  const {cells, size, gates, chest, terrain, breakables} = maze();
  $('map-title').textContent = t('map') + ' · ' + (state.stage + 1) + ' / ' + stages.length + ' · ' + size + '×' + size;
  $('begin').textContent = t(state.open ? (state.stage === stages.length - 1 ? 'reset' : 'next') : state.active ? 'resume' : 'begin') + '  →';
  $('progress').textContent = '✦  ' + state.opened.length + ' / ' + gates.length + '   ·   ' + t('chest') + ' ' + (state.open ? '1 / 1' : '0 / 1');
  $('status').textContent = saveError ? t('cannotSave') : state.paused ? t('savedExit') : state.open ? t('cleared') : feedback ? t(feedback) :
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
        wall.disabled = !state.active || state.paused || state.open || !adjacent.includes(index);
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
      if (current && index === chest && !state.open && !state.paused) openPanel('chest');
      else move(index, true);
    });
    const gate = cell === 'G' && !state.opened.includes(index) ? gates.find(entry => entry.cell === index) : null;
    const label = gate?.minigame ? gate.landmark : gate?.roman ? 'kanaRock' : gate && !gate.surprise ? 'gate' : cell === 'C' ? 'chest' : 'empty';
    if (gate?.roman) {
      tile.textContent = rockClue(gate);
      tile.lang = kanjiCourse() ? 'ja' : 'en';
    }
    tile.setAttribute('aria-label', current ? t('location') : t(label === 'kanaRock' && course !== 'hiragana' ? 'courseRockTitle' : label) + (gate?.roman ? ' · ' + rockClue(gate) : gate?.minigame ? ' · ' + t(gate.minigame) : ''));
    tile.dataset.kind = label;
    tile.dataset.cell = index;
    tile.disabled = !current && (!state.active || state.paused || !state.taught || state.open || !adjacent.includes(index));
    if (current) tile.setAttribute('aria-current','location');
    if (state.open && label === 'chest') tile.classList.add('treasure-open');
    return tile;
  }));
  $('arrows').replaceChildren(...directions.map(([name, glyph, dy, dx]) => {
    const target = nextCell(state.position, dy, dx);
    const control = button(glyph, 'direction', () => move(target));
    control.setAttribute('aria-label',t(name));
    control.disabled = !state.active || state.paused || !state.taught || state.open || !cells[target] || (cells[target] === '#' && !state.broken.includes(target) && !breakables.includes(target));
    return control;
  }));
  renderPanel();
}

const flagIcons = ['🇬🇧','🇻🇳','🇹🇭','🇲🇾','🇮🇩','🇪🇸','🇯🇵'];
$('language').replaceChildren(...languages.map(([code, name], index) => {
  const flag = button(flagIcons[index], 'language-flag', () => {
    locale = code;
    try { localStorage.setItem('kana-dungeon:language', locale); } catch {}
    save();
    render();
  });
  flag.dataset.locale = code;
  flag.title = name;
  flag.setAttribute('aria-label', name);
  return flag;
}));
function selectCourse(id) {
  if (course === id) return;
  pauseGameAudio();
  course = id;
  state = loadProgress(id);
  feedback = '';
  scoreChange = 0;
  saveError = false;
  const url = new URL(location.href);
  url.searchParams.set('course', id);
  history.replaceState(null, '', url);
  render();
}
$('courses').replaceChildren(...Object.keys(courses).map(id => {
  const option = button('', 'course-button', () => selectCourse(id));
  option.dataset.course = id;
  return option;
}));
async function saveAndExit() {
  state.paused = true;
  save();
  if (saveError) state.paused = false;
  else {
    if (panel) closePanel();
    pauseGameAudio();
    await submitScore(course, state.stage, state.totalScore);
    showRankingDialog(course, () => {
      $('begin').focus({preventScroll:true});
    }, true);
  }
  render();
  if (!saveError && !$('ranking-dialog')?.open) $('begin').focus({preventScroll:true});
}
$('save-exit').onclick = saveAndExit;
$('show-ranking').onclick = () => showRankingDialog(course);
function newMazeSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}
$('begin').onclick = () => {
  startMusic();
  if (state.open) { nextStage(); return; }
  if (!state.active) state = fresh(0, newMazeSeed());
  state.battleOrder ??= battleQuestionOrder(course);
  state.active = true;
  state.paused = false;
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
    if (state.active && !state.paused) startMusic();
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
$('event').addEventListener('cancel', event => {
  event.preventDefault();
  if (panel === 'ending') finishEnding();
  else { closePanel(); render(); }
});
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
  if (!direction || !state.active || state.paused) return;
  event.preventDefault();
  if (!event.repeat) move(nextCell(state.position, direction[2], direction[3]), true);
});
await initSession();
render();
if (!state.active || state.paused) {
  setTimeout(() => {
    showRankingDialog(course);
  }, 450);
}
