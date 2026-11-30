import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { mazeForStage, neighbor, questions, stages } from './stages.mjs';

function reachable(stage, blocked) {
  const found = new Set([stage.start]);
  const pending = [stage.start];
  for (const cell of pending) {
    for (const [dy, dx] of [[0,1], [1,0], [0,-1], [-1,0]]) {
      const index = neighbor(cell, dy, dx, stage.size);
      if (index < 0 || found.has(index) || index === blocked) continue;
      if (stage.cells[index] === '#' && !stage.breakables.includes(index)) continue;
      found.add(index);
      pending.push(index);
    }
  }
  return found;
}

test('breakable walls never bypass a required encounter', () => {
  assert.ok(stages.some(stage => stage.breakables.length));
  for (const stage of stages) {
    const found = reachable(stage);
    assert.ok(found.has(stage.chest));
    for (const wall of stage.breakables) assert.ok(found.has(wall));
    for (const gate of stage.gates) assert.ok(!reachable(stage, gate.cell).has(stage.chest));
  }
});

test('battle phrases and rock prompts are unique with distinct choices and matching audio', () => {
  const phrases = new Set();
  const rocks = new Set();
  for (const stage of stages) {
    assert.equal(stage.wallQuestions.length, stage.breakables.length);
    const answers = [];
    for (const gate of stage.gates) {
      if (gate.minigame) continue;
      const item = questions[gate.question];
      answers.push(item.answer);
      if (gate.roman) {
        assert.ok(!rocks.has(gate.roman), gate.roman);
        rocks.add(gate.roman);
      } else {
        const phrase = (item.prefix + item.answer + (item.suffix ?? '')).replaceAll(' ', '');
        assert.ok(!phrases.has(phrase), phrase);
        phrases.add(phrase);
      }
    }
    answers.push(...stage.wallQuestions.map(index => questions[index].answer));
    assert.equal(new Set(answers).size, answers.length, 'stages should vary the sound being tested');
  }
  for (const item of questions) {
    assert.equal(new Set([item.answer, ...item.alternatives]).size, 3);
    for (const kind of ['kana','phrase']) {
      assert.ok(existsSync(new URL(`./assets/${item.audio}-${kind}.mp3`, import.meta.url)));
    }
  }
  assert.equal(phrases.size, questions.length);
});

test('all alternate courses cover every encounter with unique choices and audio', async () => {
  const {courses} = await import('./courses.mjs');
  for (const [name, glyph] of [['katakana', /\p{Script=Katakana}/u], ['n5', /\p{Script=Han}/u], ['n4', /\p{Script=Han}/u]]) {
    const bank = courses[name];
    assert.equal(bank.length, questions.length);
    assert.equal(new Set(bank.map(item => item.answer)).size, bank.length);
    for (const item of bank) {
      assert.equal(new Set([item.answer, ...item.alternatives]).size, 3);
      assert.ok([item.answer, ...item.alternatives].every(character => glyph.test(character)));
      for (const kind of ['kana','phrase']) {
        assert.ok(existsSync(new URL(`./assets/${item.audio}-${kind}.mp3`, import.meta.url)));
      }
    }
  }
});

test('kanji answers do not repeat across battles, rocks, walls or levels', async () => {
  const {courseQuestion} = await import('./courses.mjs');
  const targets = new Set();
  for (const course of ['n5', 'n4']) {
    for (const [index, stage] of stages.entries()) {
      const walls = stage.breakables.map(cell => ({cell, wall:true}));
      for (const gate of [...stage.gates.filter(gate => !gate.minigame), ...walls]) {
        const item = courseQuestion(course, index, gate);
        assert.ok(item && !targets.has(item.answer), course + ' ' + item?.answer);
        targets.add(item.answer);
        assert.equal(new Set([item.answer, ...item.alternatives]).size, 3);
        for (const kind of ['kana','phrase']) {
          assert.ok(existsSync(new URL(`./assets/${item.audio}-${kind}.mp3`, import.meta.url)));
        }
      }
    }
  }
  assert.equal(targets.size, 70);
});

test('each course shuffles battle questions within difficulty groups without repeats', async () => {
  const {battleQuestionOrder, courses} = await import('./courses.mjs');
  for (const [course, bank] of Object.entries(courses)) {
    const original = bank.map((_, index) => index);
    const shuffled = battleQuestionOrder(course, () => 0);
    assert.notDeepEqual(shuffled, original);
    assert.deepEqual(shuffled.slice(0, 6).sort((a,b) => a-b), original.slice(0, 6));
    assert.deepEqual(shuffled.slice(6).sort((a,b) => a-b), original.slice(6));
  }
});

test('seeded layouts vary and retain the stage route, required encounters, and kanji questions', async () => {
  const {courseQuestion} = await import('./courses.mjs');
  for (const [index, original] of stages.entries()) {
    const layouts = new Set();
    for (let seed = 0; seed < 24; seed++) {
      const maze = mazeForStage(index, seed);
      layouts.add(maze.cells.join(''));
      assert.equal(maze.size, original.size);
      assert.equal(maze.gates.length, original.gates.length);
      assert.equal(maze.breakables.length, original.breakables.length);
      assert.ok(reachable(maze).has(maze.chest));
      for (const gate of maze.gates) assert.ok(!reachable(maze, gate.cell).has(maze.chest));
      for (const [i, cell] of maze.breakables.entries()) {
        assert.equal(courseQuestion('n4', index, {cell, wall:true}, maze),
          courseQuestion('n4', index, {cell:original.breakables[i], wall:true}));
      }
    }
    assert.ok(layouts.size >= 4);
    // Churn the cache so reproducibility is checked after a rebuild.
    const first = mazeForStage(index, 0);
    for (let seed = 25; seed < 59; seed++) mazeForStage(index, seed);
    assert.deepEqual(mazeForStage(index, 0), first);
  }
});
