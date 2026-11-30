export const questions = [
  { prefix:'もりの', answer:'き', alternatives:['さ','ち'], audio:'tree' },
  { prefix:'かわの', answer:'み', suffix:'ず', alternatives:['む','め'], audio:'water' },
  { prefix:'いけの', answer:'さ', suffix:'かな', alternatives:['き','ち'], audio:'fish' },
  { prefix:'そらの', answer:'く', suffix:'も', alternatives:['け','し'], audio:'cloud' },
  { prefix:'よるの', answer:'つ', suffix:'き', alternatives:['し','て'], audio:'moon' },
  { prefix:'あかい', answer:'は', suffix:'な', alternatives:['ほ','ま'], audio:'flower' },
  { prefix:'きいろい', answer:'ち', suffix:'ょう', alternatives:['し','ひ'], audio:'butterfly' },
  { prefix:'つめたい', answer:'ゆ', suffix:'き', alternatives:['よ','ふ'], audio:'snow' },
  { prefix:'たかい', answer:'や', suffix:'ま', alternatives:['な','わ'], audio:'mountain-word' },
  { prefix:'あさの', answer:'ひ', suffix:'かり', alternatives:['し','き'], audio:'morning-light' },
  { prefix:'みちを', answer:'あ', suffix:'るく', alternatives:['お','か'], audio:'walk-path' },
  { prefix:'はしを', answer:'わ', suffix:'たる', alternatives:['は','ま'], audio:'cross-bridge' },
  { prefix:'まどを あ', answer:'け', suffix:'る', alternatives:['せ','て'], audio:'open-window' },
  { prefix:'おおきな', answer:'い', suffix:'し', alternatives:['う','え'], audio:'large-stone' },
  { prefix:'かぜが', answer:'ふ', suffix:'く', alternatives:['ゆ','す'], audio:'wind-blows' },
  { prefix:'ほしが ひか', answer:'る', alternatives:['ろ','り'], audio:'stars-shine' }
];

const rockLetters = [
  { roman:'sa', question:2 }, { roman:'ki', question:0 },
  { roman:'mi', question:1 }, { roman:'ku', question:3 },
  { roman:'tsu', question:4 }, { roman:'ha', question:5 },
  { roman:'ya', question:8 }, { roman:'chi', question:6 }
];

const sizes = [5, 7, 11, 17, 23, 32];
const monsterQuestions = [[0], [1], [2, 3], [4, 5, 6], [7, 8, 9, 10], [11, 12, 13, 14, 15]];
const rockOffsets = [0, 0, 1, 2, 4, 6];
const wallQuestions = [[], [], [8, 5], [0, 7, 13], [3, 6, 11], [2, 9, 4]];

export function neighbor(cell, dy, dx, size) {
  const row = Math.floor(cell / size) + dy;
  const col = cell % size + dx;
  return row >= 0 && row < size && col >= 0 && col < size ? row * size + col : -1;
}

const directions = [[0,1],[1,0],[0,-1],[-1,0]];
const adjacent = (cell, size) => directions
  .map(([dy, dx]) => neighbor(cell, dy, dx, size)).filter(index => index >= 0);

function addScenery(cells, size, route, stage) {
  const regions = new Map();
  for (const [cell, kind] of cells.entries()) {
    if (kind === '#' || kind === 'G' || regions.has(cell)) continue;
    const pending = [cell];
    regions.set(cell, cell);
    for (const current of pending) {
      for (const next of adjacent(current, size)) {
        if (cells[next] === '#' || cells[next] === 'G' || regions.has(next)) continue;
        regions.set(next, cell);
        pending.push(next);
      }
    }
  }
  const nearRoute = [...new Set(route.flatMap(cell => adjacent(cell, size)))];
  const walls = nearRoute.filter(cell => cells[cell] === '#');
  const shortcuts = walls.filter(cell => {
    const exits = adjacent(cell, size).filter(next => cells[next] !== '#');
    return exits.length >= 2 && regions.has(exits[0]) &&
      exits.every(next => regions.get(next) === regions.get(exits[0]));
  });
  // Keep shortcuts inside one section so they cannot bypass a question.
  const breakables = shortcuts.slice(0, Math.min(3, stage));
  const terrain = {};
  const landmarks = ['river', 'mountain', 'village'];
  const remaining = walls.filter(cell => !breakables.includes(cell));
  for (const [i, cell] of remaining.entries()) {
    if (i > 9) break;
    terrain[cell] = landmarks[(Math.floor(i / 2) + stage - 1) % landmarks.length];
  }
  return {breakables, terrain};
}

function orientMaze(maze, variant) {
  const {size} = maze;
  function orient(index) {
    let y = Math.floor(index / size);
    let x = index % size;
    if (variant >= 4) x = size - 1 - x;
    for (let turn = 0; turn < variant % 4; turn++) [y,x] = [x,size - 1 - y];
    return y * size + x;
  }
  const cells = Array(maze.cells.length);
  for (const [index, tile] of maze.cells.entries()) cells[orient(index)] = tile;
  return {
    ...maze, cells, start:orient(maze.start), chest:orient(maze.chest),
    gates:maze.gates.map(gate => ({...gate, cell:orient(gate.cell)})),
    breakables:maze.breakables.map(orient),
    terrain:Object.fromEntries(Object.entries(maze.terrain).map(([index, place]) => [orient(Number(index)), place])),
  };
}

function buildMaze(size, stage, layoutSeed) {
  if (size === 5) {
    return {size, start:21, chest:3, cells:[...'##.C###.###.G###.####S###'],
      gates:[{cell:12, question:0}], breakables:[], terrain:{}, wallQuestions:[]};
  }

  const cells = Array(size ** 2).fill('#');
  const start = size + 1;
  const parent = new Map();
  let seed = layoutSeed ?? size * 3667;
  function random(max) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 2 ** 32 * max);
  }
  const stack = [start];
  cells[start] = '.';
  while (stack.length) {
    const cell = stack.at(-1);
    const options = directions.map(([dy, dx]) => ({
      wall:neighbor(cell, dy, dx, size), end:neighbor(cell, dy * 2, dx * 2, size)
    })).filter(({end}) => end >= 0 && cells[end] === '#'
      && end % size < size - 1 && Math.floor(end / size) < size - 1);
    if (!options.length) {
      stack.pop();
      continue;
    }
    const {wall, end} = options[random(options.length)];
    cells[wall] = cells[end] = '.';
    parent.set(end, cell);
    stack.push(end);
  }
  const routes = [];
  for (const end of parent.keys()) {
    const route = [end];
    while (route.at(-1) !== start) route.push(parent.get(route.at(-1)));
    routes.push(route.reverse());
  }
  const targetDepth = [0, 8, 16, 28, 42, 58][stage];
  routes.sort((a,b) => Math.abs(a.length - targetDepth) - Math.abs(b.length - targetDepth));
  const route = routes[0];
  const chest = route.at(-1);
  const gates = monsterQuestions[stage].map((question, index) => {
    const cell = route[Math.floor((index + 1) * (route.length - 1) / (stage + 1))];
    cells[cell] = 'G';
    return {cell, question, surprise:index % 2 === 0};
  });
  cells[start] = 'S';
  cells[chest] = 'C';
  const scenery = addScenery(cells, size, route, stage);
  const shortcuts = new Set(scenery.breakables);
  const candidates = route.slice(1, -1).filter(cell => {
    if (cells[cell] !== '.') return false;
    const visited = new Set([start, cell]);
    const pending = [start];
    for (const current of pending) {
      for (const next of adjacent(current, size)) {
        if (visited.has(next) || (cells[next] === '#' && !shortcuts.has(next))) continue;
        visited.add(next);
        pending.push(next);
      }
    }
    return !visited.has(chest);
  });
  const rockCount = stage >= 3 ? 2 : 1;
  for (let i = 0; i < Math.min(rockCount, candidates.length); i++) {
    const cell = candidates[Math.floor((i + 1) * candidates.length / (rockCount + 1))];
    cells[cell] = 'G';
    gates.push({cell, ...rockLetters[rockOffsets[stage] + i]});
  }
  const games = ['roulette', 'draw', 'rps', 'ladder'];
  const locations = candidates.filter(cell => cells[cell] === '.');
  const gameCount = stage === 5 ? 2 : 1;
  for (let i = 0; i < Math.min(gameCount, locations.length); i++) {
    const cell = locations[Math.floor((i + 1) * locations.length / (gameCount + 1))];
    const minigame = games[(stage - 1 + i) % games.length];
    cells[cell] = 'G';
    gates.push({cell, minigame, landmark: minigame === 'roulette' || minigame === 'rps' ? 'mountain' : 'village'});
  }
  if (stage === 2 || stage === 4) {
    const river = locations.find(cell => cells[cell] === '.');
    if (river !== undefined) {
      cells[river] = 'G';
      gates.push({cell:river, minigame:'riverCrossing', landmark:'river'});
    }
  }
  return {size, start, chest, cells, gates, ...scenery, wallQuestions:wallQuestions[stage]};
}

export const stages = sizes.map((size, stage) => buildMaze(size, stage));

function walkDistances(maze, blocked, shortcuts = new Set(maze.breakables)) {
  const distances = new Map([[maze.start, 0]]);
  const queue = [maze.start];
  for (const cell of queue) {
    for (const next of adjacent(cell, maze.size)) {
      if (next === blocked || distances.has(next) || (maze.cells[next] === '#' && !shortcuts.has(next))) continue;
      distances.set(next, distances.get(cell) + 1);
      queue.push(next);
    }
  }
  return distances;
}

function fitsStage(candidate, original) {
  if (candidate.gates.length !== original.gates.length ||
      candidate.breakables.length !== original.breakables.length) return false;
  const events = maze => maze.gates.map(gate => gate.minigame ?? gate.roman ?? 'battle').sort().join('|');
  if (events(candidate) !== events(original)) return false;
  const shortcuts = new Set(candidate.breakables);
  const distances = walkDistances(candidate, -1, shortcuts);
  if (!distances.has(candidate.chest) || candidate.breakables.some(cell => !distances.has(cell))) return false;
  const target = walkDistances(original, -1, new Set()).get(original.chest);
  const length = walkDistances(candidate, -1, new Set()).get(candidate.chest);
  if (Math.abs(length - target) > 2 || distances.get(candidate.chest) < target - 4) return false;
  return candidate.gates.every(gate => !walkDistances(candidate, gate.cell, shortcuts).has(candidate.chest));
}

const generatedStages = new Map();

export function mazeForStage(stage, adventureSeed) {
  if (!Number.isInteger(adventureSeed) || adventureSeed < 0 || adventureSeed > 0xffffffff) return stages[stage];
  const key = adventureSeed + ':' + stage;
  if (generatedStages.has(key)) return generatedStages.get(key);
  const original = stages[stage];
  let chosen = original;
  for (let attempt = 0; stage > 0 && attempt < 24; attempt++) {
    const seed = (adventureSeed ^ Math.imul(stage + 1, 0x9e3779b9) ^ Math.imul(attempt + 1, 0x85ebca6b)) >>> 0;
    const candidate = buildMaze(original.size, stage, seed);
    if (fitsStage(candidate, original)) {
      chosen = candidate;
      break;
    }
  }
  if (generatedStages.size >= 32) generatedStages.delete(generatedStages.keys().next().value);
  const oriented = orientMaze(chosen, Math.imul(adventureSeed, 0x9e3779b9) >>> 29);
  generatedStages.set(key, oriented);
  return oriented;
}
