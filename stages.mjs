export const questions = [
  { prefix:'もりの', answer:'き', alternatives:['さ','ち'], audio:'tree' },
  { prefix:'かわの', answer:'み', suffix:'ず', alternatives:['む','め'], audio:'water' },
  { prefix:'いけの', answer:'さ', suffix:'かな', alternatives:['き','ち'], audio:'fish' },
  { prefix:'そらの', answer:'く', suffix:'も', alternatives:['け','し'], audio:'cloud' },
  { prefix:'よるの', answer:'つ', suffix:'き', alternatives:['し','て'], audio:'moon' },
  { prefix:'あかい', answer:'は', suffix:'な', alternatives:['ほ','ま'], audio:'flower' }
];

const sizes = [5, 7, 11, 17, 23, 32];

export function neighbor(cell, dy, dx, size) {
  const row = Math.floor(cell / size) + dy;
  const col = cell % size + dx;
  return row >= 0 && row < size && col >= 0 && col < size ? row * size + col : -1;
}

function buildMaze(size, stage) {
  if (size === 5) {
    return { size, start:21, chest:3, cells:[...'##.C###.###.G###.####S###'], gates:[{cell:12, question:0}] };
  }

  const directions = [[0,1],[1,0],[0,-1],[-1,0]];
  const cells = Array(size ** 2).fill('#');
  const start = size + 1;
  const parent = new Map();
  let seed = size * 3667;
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
  const gates = Array.from({length:stage}, (_, index) => {
    const cell = route[Math.floor((index + 1) * (route.length - 1) / (stage + 1))];
    cells[cell] = 'G';
    return {cell, question:(stage + index) % questions.length};
  });
  cells[start] = 'S';
  cells[chest] = 'C';
  return {size, start, chest, cells, gates};
}

export const stages = sizes.map(buildMaze);
