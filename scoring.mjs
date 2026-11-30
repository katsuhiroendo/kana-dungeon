export const points = Object.freeze({
  monster: 100,
  rock: 60,
  wall: 80,
  minigame: 50,
  miss: -10
});

const chestStep = 25;

export function chestRange(stage) {
  const minimum = 150 + stage * chestStep;
  return [minimum, minimum + 4 * chestStep];
}

export function chestPoints(stage, random = Math.random) {
  const [minimum, maximum] = chestRange(stage);
  const choices = (maximum - minimum) / chestStep + 1;
  return minimum + Math.floor(random() * choices) * chestStep;
}

export function addPoints(stageScore, totalScore, amount, allowDebt = false) {
  const change = !allowDebt && amount < 0 ? Math.max(-Math.max(0, stageScore), amount) + 0 : amount;
  return { stageScore:stageScore + change, totalScore:totalScore + change, change };
}
