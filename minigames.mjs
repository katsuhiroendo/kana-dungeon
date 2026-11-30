export const symbols = ['★', '●', '◆'];

export function ladderDestination(bridges, start) {
  return bridges.reduce((column, left) =>
    column === left ? column + 1 : column === left + 1 ? column - 1 : column, start);
}

export function makeLadder(random = Math.random) {
  return Array.from({length:4}, () => Math.floor(random() * 2));
}

export function resolveRound(game, choice, random = Math.random, board) {
  const pick = count => Math.floor(random() * count);
  if (game === 'rps') {
    const opponent = pick(3);
    const distance = (choice - opponent + 3) % 3;
    return {opponent, win:distance === 1, tie:distance === 0};
  }
  if (game === 'ladder') {
    const bridges = board ?? makeLadder(random);
    const prize = pick(3);
    const destination = ladderDestination(bridges, choice);
    return {bridges, prize, destination, win:destination === prize};
  }
  const prize = pick(3);
  return {prize, win:choice === prize};
}
