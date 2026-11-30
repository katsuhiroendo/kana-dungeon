export const points = Object.freeze({
  rock: 60,
  wall: 80,
  miss: -10
});

export const monsterRange = Object.freeze([80, 120]);

export function monsterPoints(random = Math.random) {
  return randomPoints(monsterRange, 10, random);
}

function randomPoints([minimum, maximum], step, random) {
  const choices = (maximum - minimum) / step + 1;
  return minimum + Math.floor(random() * choices) * step;
}

export const minigameRange = Object.freeze([30, 70]);

export function minigamePoints(random = Math.random) {
  return randomPoints(minigameRange, 10, random);
}

const chestStep = 25;

export function chestRange(stage) {
  const minimum = 150 + stage * chestStep;
  return [minimum, minimum + 4 * chestStep];
}

export function chestPoints(stage, random = Math.random) {
  return randomPoints(chestRange(stage), chestStep, random);
}

export function addPoints(stageScore, totalScore, amount, allowDebt = false) {
  const change = !allowDebt && amount < 0 ? Math.max(-Math.max(0, stageScore), amount) + 0 : amount;
  return { stageScore:stageScore + change, totalScore:totalScore + change, change };
}
