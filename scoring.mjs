export const points = Object.freeze({
  monster: 100,
  rock: 60,
  wall: 80,
  minigame: 50,
  miss: -10
});

export function chestPoints(stage) {
  return 200 + stage * 25;
}

export function addPoints(stageScore, totalScore, amount) {
  const change = Math.max(0, stageScore + amount) - stageScore;
  return { stageScore:stageScore + change, totalScore:totalScore + change, change };
}
