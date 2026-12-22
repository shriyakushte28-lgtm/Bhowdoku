const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const gameSource = fs.readFileSync(path.join(__dirname, '..', 'script.js'), 'utf8');
const storageSource = fs.readFileSync(path.join(__dirname, '..', 'storage.js'), 'utf8');

class FakeElement {
  constructor(tag = 'div') {
    this.tag = tag;
    this.children = [];
    this.attributes = {};
    this.dataset = {};
    this.style = { width: '', setProperty(name, value) { this[name] = value; } };
    this.listeners = {};
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.innerHTML = '';
    this.className = '';
    this.classes = new Set();
    this.classList = {
      toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name),
      add: name => this.classes.add(name),
      contains: name => this.classes.has(name),
    };
  }

  append(...nodes) { this.children.push(...nodes); }
  replaceChildren() { this.children = []; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, handler) { this.listeners[name] = handler; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  querySelectorAll(selector) { return selector === 'button' ? this.children.filter(child => child.tag === 'button') : []; }
  querySelector(selector) {
    const match = selector.match(/data-row="(\d+)".*data-column="(\d+)"/);
    return match ? this.children.find(child => Number(child.dataset.row) === Number(match[1]) && Number(child.dataset.column) === Number(match[2])) || null : null;
  }
}

async function launchGame(saved = {}, options = {}) {
  const ids = [
    'board', 'animal-buttons', 'animal-picker-legend', 'game-status', 'completion', 'completion-message',
    'level-indicator', 'progress-text', 'progress-fill', 'unlock-notice', 'streak-pill', 'lives-display',
    'challenge-panel', 'challenge-icon', 'challenge-title', 'challenge-description', 'challenge-progress',
    'collection-count', 'streak-stats', 'save-mode-note', 'animal-collection', 'badge-collection', 'game-over', 'game-over-message',
    'retry-button', 'hint-button', 'hints-left', 'restart-button', 'next-level-button',
  ];
  const elements = Object.fromEntries(ids.map(id => [id, new FakeElement(id.includes('button') ? 'button' : 'div')]));
  elements['.progress-track'] = new FakeElement();
  const values = new Map();
  if (Object.keys(saved).length) values.set('bhowdoku-player-v3', JSON.stringify(saved));
  if (options.legacy) values.set('bhowdoku-progress-v2', JSON.stringify(options.legacy));
  const localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
  };
  const window = { location: { hostname: options.hostname || 'localhost' }, localStorage, console: { warn() {} } };
  const document = {
    head: new FakeElement(),
    visibilityState: 'visible',
    addEventListener() {},
    querySelector(selector) { return selector.startsWith('#') ? elements[selector.slice(1)] : elements[selector]; },
    createElement(tag) { return new FakeElement(tag); },
  };
  const timers = new Map();
  let timerId = 0;
  const context = {
    window, document, console: window.console, Date, Math, JSON, Set, Map, Array, Object, Number, String, Boolean, Error, Promise,
    setTimeout(callback) { const id = ++timerId; timers.set(id, callback); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  vm.createContext(context);
  vm.runInContext(storageSource, context);
  vm.runInContext(`${gameSource}
    globalThis.gameTest = {
      get progress() { return progress; }, get puzzle() { return puzzle; }, get grid() { return grid; },
      get level() { return activeLevel; }, get lives() { return lives; }, get hints() { return hintsLeft; },
      get animals() { return puzzle.animalIds; },
      get challenge() { return challenge; }, get challengeState() { return challengeState; },
      get gameOver() { return gameOver; }, get gameWon() { return gameWon; }, get selectedCell() { return selectedCell; },
      get storageMode() { return storage.mode; }, get storageWarning() { return storage.warning; },
      get schedule() { return { level: progress.nextChallengeLevel, type: progress.nextChallengeType }; },
      get signature() { return puzzleSignature(puzzle); }, get makePuzzle() { return createPuzzle; },
      get verifyPuzzle() { return verifyPuzzle; }, get countSolutions() { return countSolutions; },
      get hasConflict() { return hasConflict; }, get dateDifference() { return daysBetween; },
      get updateStreak() { return updateNormalStreak; }, get markPlayed() { return markPlayedToday; },
    };`, context);
  await window.bhowdokuReady;
  return { context, window, document, elements, values, timers, game: context.gameTest };
}

function cellAt(app, row, column) {
  return app.elements.board.children.find(cell => Number(cell.dataset.row) === row && Number(cell.dataset.column) === column);
}

function place(app, row, column, value) {
  cellAt(app, row, column).click();
  app.elements['animal-buttons'].children[value - 1].click();
}

function completePuzzle(app) {
  const { puzzle, grid, challenge } = app.game;
  const blanks = [];
  for (let row = 0; row < puzzle.size; row += 1) {
    for (let column = 0; column < puzzle.size; column += 1) {
      if (!puzzle.clues[row][column]) blanks.push({ row, column });
    }
  }
  if (challenge?.type === 'paw-trail') {
    for (const cell of challenge.trailCells) {
      if (grid[cell.row][cell.column] === 0) place(app, cell.row, cell.column, puzzle.solution[cell.row][cell.column]);
    }
  }
  for (const cell of blanks) {
    if (grid[cell.row][cell.column] === 0) place(app, cell.row, cell.column, puzzle.solution[cell.row][cell.column]);
  }
}

test('level unlocks preserve valid board sizes and use an animal subset when needed', async () => {
  for (const [level, unlocked, size, rows, columns] of [
    [1, 4, 4, 2, 2], [11, 5, 4, 2, 2], [21, 6, 6, 2, 3],
    [31, 7, 6, 2, 3], [41, 8, 6, 2, 3], [51, 9, 9, 3, 3], [61, 10, 9, 3, 3],
  ]) {
    const app = await launchGame({ currentLevel: level, highestLevelReached: level, nextChallengeLevel: 999, nextChallengeType: 'pawprint' });
    assert.equal(app.game.progress.unlockedAnimals.length, unlocked);
    assert.equal(app.game.puzzle.size, size);
    assert.equal(app.game.puzzle.boxRows, rows);
    assert.equal(app.game.puzzle.boxColumns, columns);
    assert.equal(app.game.puzzle.animalIds.length, size);
    assert.ok(app.game.verifyPuzzle(app.game.puzzle));
    assert.deepEqual({ ...app.game.countSolutions(app.game.puzzle, 2) }, { count: 1, complete: true });
  }
});

test('generated puzzles are unique and adjacent levels differ', async () => {
  const app = await launchGame();
  let previous = app.game.signature;
  for (let level = 2; level <= 80; level += 1) {
    const candidate = app.game.makePuzzle(level, previous);
    assert.notEqual(`${candidate.size}:${candidate.animalIds.join(',')}:${candidate.clues.map(row => row.join('')).join('/')}`, previous);
    assert.ok(app.game.verifyPuzzle(candidate));
    assert.equal(app.game.countSolutions(candidate, 2).count, 1);
    previous = `${candidate.size}:${candidate.animalIds.join(',')}:${candidate.clues.map(row => row.join('')).join('/')}`;
  }
});

test('row, column, and region validation works on every board size', async () => {
  for (const level of [1, 21, 51]) {
    const app = await launchGame({ currentLevel: level, highestLevelReached: level, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
    const { puzzle, grid, hasConflict } = app.game;
    for (let row = 0; row < puzzle.size; row += 1) grid[row] = [...puzzle.solution[row]];
    grid[0][0] = 0;
    assert.equal(hasConflict(0, 0, grid[0][1]), true);
    assert.equal(hasConflict(0, 0, grid[1][0]), true);
    assert.equal(hasConflict(0, 0, grid[1][1]), true);
  }
});

test('wrong placements cost one life, repeated input is guarded, and retry restores three lives', async () => {
  const app = await launchGame({ currentLevel: 2, highestLevelReached: 2, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
  app.elements['animal-buttons'].children[0].click();
  assert.equal(app.game.lives, 3, 'Choosing without selecting a cell should not cost a life');
  const cell = app.game.puzzle.clues.flatMap((row, r) => row.map((value, c) => value === 0 ? { row: r, column: c } : null).filter(Boolean))[0];
  const correct = app.game.puzzle.solution[cell.row][cell.column];
  const wrong = correct % app.game.puzzle.size + 1;
  place(app, cell.row, cell.column, wrong);
  assert.equal(app.game.lives, 2);
  app.elements['animal-buttons'].children[wrong - 1].click();
  assert.equal(app.game.lives, 2);
  const other = app.game.puzzle.clues.flatMap((row, r) => row.map((value, c) => value === 0 && (r !== cell.row || c !== cell.column) ? { row: r, column: c } : null).filter(Boolean))[0];
  cellAt(app, other.row, other.column).click();
  cellAt(app, cell.row, cell.column).click();
  app.elements['animal-buttons'].children[wrong - 1].click();
  assert.equal(app.game.lives, 2);
  const second = wrong % app.game.puzzle.size + 1;
  const third = (wrong + 1) % app.game.puzzle.size + 1;
  app.elements['animal-buttons'].children[second - 1].click();
  app.elements['animal-buttons'].children[third - 1].click();
  assert.equal(app.game.lives, 0);
  assert.equal(app.game.gameOver, true);
  assert.equal(app.elements['game-over'].hidden, false);
  assert.ok(!app.game.progress.completedLevels.includes(2));
  app.elements['retry-button'].click();
  assert.equal(app.game.lives, 3);
  assert.equal(app.game.gameOver, false);
  assert.equal(JSON.stringify(app.game.grid), JSON.stringify(app.game.puzzle.clues));
});

test('hint and restart preserve the current puzzle and reset lives', async () => {
  const app = await launchGame({ currentLevel: 2, highestLevelReached: 2, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
  const initialEmpty = app.game.grid.flat().filter(value => value === 0).length;
  app.elements['hint-button'].click();
  assert.equal(app.game.hints, 2);
  assert.equal(app.game.grid.flat().filter(value => value === 0).length, initialEmpty - 1);
  assert.equal(app.game.lives, 3);
  app.elements['restart-button'].click();
  assert.equal(app.game.hints, 3);
  assert.equal(app.game.lives, 3);
  assert.deepEqual(app.game.grid, app.game.puzzle.clues);
});

test('saved lives, selection, and duplicate-mistake guard survive reload', async () => {
  const app = await launchGame({ currentLevel: 2, highestLevelReached: 2, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
  const cell = app.game.puzzle.clues.flatMap((row, r) => row.map((value, c) => value === 0 ? { row: r, column: c } : null).filter(Boolean))[0];
  const wrong = app.game.puzzle.solution[cell.row][cell.column] % app.game.puzzle.size + 1;
  place(app, cell.row, cell.column, wrong);
  const saved = JSON.parse(app.values.get('bhowdoku-player-v3'));
  const reload = await launchGame(saved);
  assert.equal(reload.game.lives, 2);
  assert.equal(reload.game.hints, 3);
  assert.equal(reload.game.selectedCell.row, cell.row);
  assert.equal(reload.game.selectedCell.column, cell.column);
  reload.elements['animal-buttons'].children[wrong - 1].click();
  assert.equal(reload.game.lives, 2);
});

test('hint count and revealed solution cell survive refresh', async () => {
  const app = await launchGame({ currentLevel: 2, highestLevelReached: 2, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
  app.elements['hint-button'].click();
  const saved = JSON.parse(app.values.get('bhowdoku-player-v3'));
  const reload = await launchGame(saved);
  assert.equal(reload.game.hints, 2);
  assert.equal(reload.game.grid.flat().filter(value => value !== 0).length, app.game.grid.flat().filter(value => value !== 0).length);
});

test('each challenge type works and challenge wins do not change the daily streak', async t => {
  for (const type of ['pawprint', 'mystery', 'perfect-paw', 'paw-trail']) {
    await t.test(type, async () => {
      const app = await launchGame({ currentLevel: 4, highestLevelReached: 4, nextChallengeLevel: 4, nextChallengeType: type });
      assert.equal(app.game.challenge.type, type);
      if (type === 'pawprint') {
        assert.ok(app.elements.board.children.some(cell => cell.children.some(child => String(child.className).includes('paw-marker'))));
      }
      if (type === 'mystery') {
        assert.ok(app.elements['animal-buttons'].children.some(button => button.children[1].textContent === 'Mystery'));
        const target = app.game.challenge.revealCell;
        place(app, target.row, target.column, app.game.puzzle.solution[target.row][target.column]);
        assert.equal(app.game.challenge.mysteryRevealed, true);
      }
      if (type === 'perfect-paw') {
        completePuzzle(app);
        assert.ok(app.game.progress.unlockedBadges.includes('perfect-paw'));
      } else if (type === 'paw-trail') {
        const target = app.game.challenge.trailCells[1];
        const value = app.game.puzzle.solution[target.row][target.column];
        place(app, target.row, target.column, value);
        assert.equal(app.game.lives, 2);
        app.elements['animal-buttons'].children[value - 1].click();
        assert.equal(app.game.lives, 2);
        completePuzzle(app);
        assert.ok(app.game.progress.unlockedBadges.includes('paw-trail-blazer'));
      } else {
        completePuzzle(app);
      }
      assert.equal(app.game.gameWon, true);
      assert.equal(app.game.progress.currentStreak, 0);
      assert.ok(app.game.progress.completedChallengeLevels.includes(4));
      assert.ok(app.game.progress.challengeHistory.some(entry => entry.type === type));
      assert.ok(app.game.schedule.level - 4 >= 3 && app.game.schedule.level - 4 <= 7);
      assert.notEqual(app.game.schedule.type, type);
    });
  }
});

test('challenge schedule persists, uses 3–7 level gaps, and rotates type', async () => {
  const app = await launchGame();
  const scheduled = { ...app.game.schedule };
  assert.ok(scheduled.level - 1 >= 3 && scheduled.level - 1 <= 7);
  const reloaded = await launchGame(JSON.parse(app.values.get('bhowdoku-player-v3')));
  assert.equal(reloaded.game.schedule.level, scheduled.level);
  assert.equal(reloaded.game.schedule.type, scheduled.type);
  const nextType = vm.runInContext(`progress.challengeHistory=[{type:${JSON.stringify(scheduled.type)}}]; chooseNextChallengeType()`, app.context);
  assert.notEqual(nextType, scheduled.type);
  const forced = vm.runInContext(`progress.challengeHistory=[{type:'pawprint'},{type:'mystery'},{type:'perfect-paw'}]; chooseNextChallengeType()`, app.context);
  assert.equal(forced, 'paw-trail');
});

test('normal completions use local calendar dates and award streak badges', async () => {
  const app = await launchGame();
  const streak = app.game.updateStreak;
  app.game.markPlayed(new Date(2026, 0, 1));
  app.game.markPlayed(new Date(2026, 0, 1));
  app.game.markPlayed(new Date(2026, 0, 2));
  assert.equal(app.game.progress.totalDaysPlayed, 2);
  for (let day = 1; day <= 100; day += 1) streak(new Date(2026, 0, day));
  assert.equal(app.game.progress.currentStreak, 100);
  assert.equal(app.game.progress.longestStreak, 100);
  for (const id of ['bronze-paw', 'silver-paw', 'golden-paw', 'special-animal', 'rare-achievement', 'legendary-paw']) {
    assert.ok(app.game.progress.unlockedBadges.includes(id));
  }
  streak(new Date(2026, 3, 12));
  assert.equal(app.game.progress.currentStreak, 1);
  const beforeSameDay = app.game.progress.currentStreak;
  streak(new Date(2026, 3, 12));
  assert.equal(app.game.progress.currentStreak, beforeSameDay);
  assert.equal(app.game.dateDifference('2026-03-08', '2026-03-09'), 1);
});

test('Perfect Paw continues after a life loss but does not award its bonus', async () => {
  const app = await launchGame({ currentLevel: 4, highestLevelReached: 4, nextChallengeLevel: 4, nextChallengeType: 'perfect-paw' });
  const cell = app.game.puzzle.clues.flatMap((row, r) => row.map((value, c) => value === 0 ? { row: r, column: c } : null).filter(Boolean))[0];
  const wrong = app.game.puzzle.solution[cell.row][cell.column] % app.game.puzzle.size + 1;
  place(app, cell.row, cell.column, wrong);
  assert.equal(app.game.lives, 2);
  completePuzzle(app);
  assert.equal(app.game.gameWon, true);
  assert.ok(!app.game.progress.unlockedBadges.includes('perfect-paw'));
  assert.match(app.elements['completion-message'].textContent, /bonus was missed/);
});

test('solving a level advances to a different board and shows the new collection animal', async () => {
  const app = await launchGame({ currentLevel: 10, highestLevelReached: 10, nextChallengeLevel: 999, nextChallengeType: 'mystery' });
  const priorSignature = app.game.signature;
  completePuzzle(app);
  assert.equal(app.game.progress.currentLevel, 11);
  assert.equal(app.game.progress.highestLevelReached, 11);
  assert.equal(app.game.progress.unlockedAnimals.length, 5);
  assert.match(app.elements['completion-message'].textContent, /Fox/);
  app.elements['next-level-button'].click();
  assert.equal(app.game.level, 11);
  assert.equal(app.game.animals.length, 4);
  assert.notEqual(app.game.signature, priorSignature);
  assert.equal(app.elements['collection-count'].textContent, '5 / 10 animals');
  assert.equal(app.elements['unlock-notice'].hidden, false);
});

test('animal unlocks trigger at Levels 11, 21, 31, 41, 51, and 61', async () => {
  for (const [level, nextCount, animal] of [[10, 5, 'Fox'], [20, 6, 'Panda'], [30, 7, 'Frog'], [40, 8, 'Penguin'], [50, 9, 'Lion'], [60, 10, 'Koala']]) {
    const app = await launchGame({ currentLevel: level, highestLevelReached: level, nextChallengeLevel: 999, nextChallengeType: 'pawprint' });
    completePuzzle(app);
    assert.equal(app.game.progress.unlockedAnimals.length, nextCount);
    assert.match(app.elements['completion-message'].textContent, new RegExp(animal));
  }
});

test('CrazyGames adapter uses SDK Data after awaited initialization and local mode elsewhere', async () => {
  const createAdapter = async (hostname, sdk, localStorage) => {
    const window = { location: { hostname }, localStorage, CrazyGames: sdk ? { SDK: sdk } : undefined };
    const document = { head: new FakeElement(), createElement: () => new FakeElement('script') };
    const context = { window, document, console: { warn() {} }, Map, Promise, Error };
    vm.createContext(context);
    vm.runInContext(storageSource, context);
    const adapter = new window.BhowdokuStorage();
    await adapter.init();
    return adapter;
  };
  const localMap = new Map();
  const local = await createAdapter('localhost', null, { getItem: key => localMap.get(key) ?? null, setItem: (key, value) => localMap.set(key, value) });
  local.setItem('test', 'local');
  assert.equal(local.mode, 'local');
  assert.equal(localMap.get('test'), 'local');

  const cloud = new Map([['bhowdoku-player-v3', 'existing']]);
  let initialized = 0;
  const sdk = { environment: 'uninitialized', async init() { initialized += 1; this.environment = 'crazygames'; }, data: {
    getItem: key => cloud.get(key) ?? null,
    setItem: (key, value) => cloud.set(key, String(value)),
  } };
  const platform = await createAdapter('games.crazygames.com', sdk, { getItem() { throw new Error('local read'); }, setItem() { throw new Error('local write'); } });
  platform.setItem('test', 'sdk');
  assert.equal(platform.mode, 'crazygames');
  assert.equal(platform.getItem('test'), 'sdk');
  assert.equal(initialized, 1);

  const migratedCloud = new Map();
  const legacySdk = { environment: 'uninitialized', async init() { this.environment = 'crazygames'; }, data: {
    getItem: key => migratedCloud.get(key) ?? null,
    setItem: (key, value) => migratedCloud.set(key, String(value)),
  } };
  await createAdapter('crazygames.com', legacySdk, { getItem: key => key === 'bhowdoku-progress-v2' ? '{"currentLevel":11}' : null, setItem() { throw new Error('migration should write through SDK Data'); } });
  assert.equal(migratedCloud.get('bhowdoku-player-v3'), '{"currentLevel":11}');

  const disabled = await createAdapter('crazygames.com', { environment: 'disabled', async init() {}, data: { getItem() { throw new Error('disabled'); }, setItem() { throw new Error('disabled'); } } }, { getItem: () => null, setItem() { throw new Error('no local fallback'); } });
  assert.equal(disabled.mode, 'memory');
  assert.ok(disabled.warning);
});

test('legacy local save migrates to the new schema', async () => {
  const app = await launchGame({}, { legacy: { currentLevel: 11, highestUnlockedLevel: 11, completedLevels: [1, 2] } });
  assert.equal(app.game.level, 11);
  assert.equal(app.game.progress.unlockedAnimals.length, 5);
  assert.deepEqual(Array.from(app.game.progress.completedLevels), [1, 2]);
  assert.ok(app.values.has('bhowdoku-player-v3'));
});
