/* Animal assets can replace emoji values without changing puzzle rules. */

const ANIMALS = Object.freeze([
  { id: 'dog', name: 'Dog', unlockLevel: 1, image: 'assets/animals/processed/dog.png' },
  { id: 'cat', name: 'Cat', unlockLevel: 1, image: 'assets/animals/processed/cat.png' },
  { id: 'elephant', name: 'Elephant', unlockLevel: 1, image: 'assets/animals/processed/elephant.png' },
  { id: 'fox', name: 'Fox', unlockLevel: 11, image: 'assets/animals/processed/fox.png' },
  { id: 'lion', name: 'Lion', unlockLevel: 51, image: 'assets/animals/processed/lion.png' },
  { id: 'koala', name: 'Koala', unlockLevel: 61, image: 'assets/animals/processed/koala.png' },
  { id: 'panda', name: 'Panda', unlockLevel: 21, image: 'assets/animals/processed/panda.png' },
  { id: 'penguin', name: 'Penguin', unlockLevel: 41, image: 'assets/animals/processed/pengiun.png' },
  { id: 'squirrel', name: 'Squirrel', unlockLevel: 1, image: 'assets/animals/processed/squirrel.png' },
  { id: 'tiger', name: 'Tiger', unlockLevel: 31, image: 'assets/animals/processed/tiger.png' },
]);

const CHALLENGE_TYPES = Object.freeze(['pawprint', 'mystery', 'perfect-paw', 'paw-trail']);
const STREAK_REWARDS = Object.freeze([
  { days: 3, id: 'bronze-paw', title: 'Bronze Paw', emoji: '🐾' },
  { days: 7, id: 'silver-paw', title: 'Silver Paw', emoji: '🐾' },
  { days: 14, id: 'golden-paw', title: 'Golden Paw', emoji: '🐾' },
  { days: 30, id: 'special-animal', title: 'Special Animal', emoji: '✦' },
  { days: 50, id: 'rare-achievement', title: 'Rare Achievement', emoji: '✨' },
  { days: 100, id: 'legendary-paw', title: 'Legendary Paw', emoji: '🐾' },
]);
const CHALLENGE_REWARDS = Object.freeze({
  pawprint: { id: 'pawprint-pro', title: 'Pawprint Pro', emoji: '🐾' },
  mystery: { id: 'mystery-solver', title: 'Mystery Solver', emoji: '❔' },
  'perfect-paw': { id: 'perfect-paw', title: 'Perfect Paw', emoji: '🌟' },
  'paw-trail': { id: 'paw-trail-blazer', title: 'Paw Trailblazer', emoji: '🐾' },
});

const LEVEL_ONE = Object.freeze({
  size: 4,
  boxRows: 2,
  boxColumns: 2,
  animalIds: Object.freeze(['dog', 'cat', 'elephant', 'squirrel']),
  clues: Object.freeze([
    Object.freeze([1, 0, 0, 4]),
    Object.freeze([0, 4, 1, 0]),
    Object.freeze([2, 0, 4, 0]),
    Object.freeze([0, 3, 0, 1]),
  ]),
  solution: Object.freeze([
    Object.freeze([1, 2, 3, 4]),
    Object.freeze([3, 4, 1, 2]),
    Object.freeze([2, 1, 4, 3]),
    Object.freeze([4, 3, 2, 1]),
  ]),
});

const STORAGE_KEY = 'bhowdoku-player-v3';
const HINT_LIMIT = 3;
const boardElement = document.querySelector('#board');
const buttonsElement = document.querySelector('#animal-buttons');
const animalPickerLegend = document.querySelector('#animal-picker-legend');
const statusElement = document.querySelector('#game-status');
const completionElement = document.querySelector('#completion');
const completionMessageElement = document.querySelector('#completion-message');
const levelIndicator = document.querySelector('#level-indicator');
const progressText = document.querySelector('#progress-text');
const progressTrack = document.querySelector('.progress-track');
const progressFill = document.querySelector('#progress-fill');
const unlockNotice = document.querySelector('#unlock-notice');
const streakPill = document.querySelector('#streak-pill');
const livesDisplay = document.querySelector('#lives-display');
const challengePanel = document.querySelector('#challenge-panel');
const challengeIcon = document.querySelector('#challenge-icon');
const challengeTitle = document.querySelector('#challenge-title');
const challengeDescription = document.querySelector('#challenge-description');
const challengeProgress = document.querySelector('#challenge-progress');
const collectionCount = document.querySelector('#collection-count');
const streakStats = document.querySelector('#streak-stats');
const saveModeNote = document.querySelector('#save-mode-note');
const animalCollection = document.querySelector('#animal-collection');
const badgeCollection = document.querySelector('#badge-collection');
const gameOverPanel = document.querySelector('#game-over');
const gameOverMessage = document.querySelector('#game-over-message');
const retryButton = document.querySelector('#retry-button');
const hintButton = document.querySelector('#hint-button');
const hintsLeftElement = document.querySelector('#hints-left');
const restartButton = document.querySelector('#restart-button');
const nextLevelButton = document.querySelector('#next-level-button');
const homeLevel = document.querySelector('#home-level');
const featuredAnimals = document.querySelector('#featured-animals');
const playButton = document.querySelector('#play-button');
const homeStreak = document.querySelector('#home-streak');
const homeCompleted = document.querySelector('#home-completed');
const homeCollection = document.querySelector('#home-collection');
const homeChallenge = document.querySelector('#home-challenge');
const homeProgressText = document.querySelector('#home-progress-text');
const homeProgressFill = document.querySelector('#home-progress-fill');
const levelMapElement = document.querySelector('#level-map');
const levelsCurrent = document.querySelector('#levels-current');
const levelsWindowLabel = document.querySelector('#levels-window-label');
const collectionProgressFill = document.querySelector('#collection-progress-fill');
const rewardStats = document.querySelector('#reward-stats');
const rewardCurrentStreak = document.querySelector('#rewards-current-streak');
const rewardLongestStreak = document.querySelector('#rewards-longest-streak');
const rewardDaysPlayed = document.querySelector('#rewards-days-played');
const screenElements = new Map(['home', 'levels', 'puzzle', 'collection', 'rewards'].map(name => [name, document.querySelector(`#screen-${name}`)]));
const navigationButtons = [...(document.querySelectorAll?.('[data-screen-link]') || [])];
const settingsDialog = document.querySelector('#settings-dialog');
const settingsOpenButton = document.querySelector('#settings-open');
const settingsCloseButton = document.querySelector('#settings-close');
const resetProgressButton = document.querySelector('#reset-progress-button');
const levelsPrevious = document.querySelector('#levels-previous');
const levelsNext = document.querySelector('#levels-next');
const storage = new window.BhowdokuStorage();
let levelWindowStart = 1;
let currentScreen = 'home';

function levelConfig(level) {
  const unlockedCount = Math.min(10, 4 + Math.floor((level - 1) / 10));
  if (unlockedCount >= 9) return { size: 9, boxRows: 3, boxColumns: 3, unlockedCount };
  if (unlockedCount >= 6) return { size: 6, boxRows: 2, boxColumns: 3, unlockedCount };
  return { size: 4, boxRows: 2, boxColumns: 2, unlockedCount };
}

function unlockedAnimalsForLevel(level) {
  return ANIMALS.filter(animal => animal.unlockLevel <= level);
}

function makeDefaultProgress() {
  return {
    currentLevel: 1,
    highestLevelReached: 1,
    unlockedAnimals: unlockedAnimalsForLevel(1).map(animal => animal.id),
    completedLevels: [],
    completedChallengeLevels: [],
    unlockedBadges: [],
    currentStreak: 0,
    longestStreak: 0,
    lastNormalPuzzleCompletionDate: null,
    totalDaysPlayed: 0,
    playedDateKeys: [],
    nextChallengeLevel: null,
    nextChallengeType: null,
    challengeHistory: [],
    lastPuzzleSignature: '',
    activePuzzleState: null,
  };
}

function cleanLevelList(levels) {
  if (!Array.isArray(levels)) return [];
  return [...new Set(levels.filter(level => Number.isInteger(level) && level > 0))].sort((a, b) => a - b);
}

function readProgress() {
  try {
    let raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      const legacy = storage.getItem('bhowdoku-progress-v2');
      if (legacy !== null) {
        raw = legacy;
        storage.setItem(STORAGE_KEY, legacy);
      }
    }
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return makeDefaultProgress();
    const currentLevel = Number.isInteger(saved.currentLevel) && saved.currentLevel > 0 ? saved.currentLevel : 1;
    const highestLevelReached = Math.max(currentLevel,
      Number.isInteger(saved.highestLevelReached) && saved.highestLevelReached > 0 ? saved.highestLevelReached :
        (Number.isInteger(saved.highestUnlockedLevel) && saved.highestUnlockedLevel > 0 ? saved.highestUnlockedLevel : 1));
    const defaults = makeDefaultProgress();
    const progress = { ...defaults, ...saved, currentLevel, highestLevelReached };
    progress.unlockedAnimals = unlockedAnimalsForLevel(highestLevelReached).map(animal => animal.id);
    progress.completedLevels = cleanLevelList(saved.completedLevels);
    progress.completedChallengeLevels = cleanLevelList(saved.completedChallengeLevels);
    progress.unlockedBadges = Array.isArray(saved.unlockedBadges) ? [...new Set(saved.unlockedBadges)] : [];
    progress.challengeHistory = Array.isArray(saved.challengeHistory) ? saved.challengeHistory : [];
    progress.playedDateKeys = Array.isArray(saved.playedDateKeys) ? [...new Set(saved.playedDateKeys)] : [];
    progress.totalDaysPlayed = Math.max(Number(saved.totalDaysPlayed) || 0, progress.playedDateKeys.length);
    if (!Number.isInteger(progress.nextChallengeLevel) || progress.nextChallengeLevel <= 0) {
      progress.nextChallengeLevel = null;
      progress.nextChallengeType = null;
    }
    if (typeof progress.lastPuzzleSignature !== 'string') progress.lastPuzzleSignature = '';
    const missedDays = daysBetween(progress.lastNormalPuzzleCompletionDate, localDateKey());
    if (missedDays !== null && missedDays > 1) progress.currentStreak = 0;
    return progress;
  } catch {
    return makeDefaultProgress();
  }
}

let progress = makeDefaultProgress();
let activeLevel = 1;
let puzzle = null;
let grid = null;
let selectedCell = null;
let lives = 3;
let hintsLeft = HINT_LIMIT;
let gameWon = false;
let gameOver = false;
let challenge = null;
let challengeState = null;
let penalizedActions = new Set();
let nextLevelTimer = null;

function setStatus(message, tone = 'neutral') {
  statusElement.textContent = message;
  statusElement.dataset.tone = tone;
}

function saveProgress() {
  progress.unlockedAnimals = unlockedAnimalsForLevel(progress.highestLevelReached).map(animal => animal.id);
  progress.totalDaysPlayed = Math.max(progress.totalDaysPlayed, progress.playedDateKeys.length);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (error) {
    console.warn('Bhowdoku could not save progress:', error);
    setStatus('Progress could not be saved in this session.', 'error');
  }
}

function randomInteger(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6D2B79F5) | 0;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(values, random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function permutedIndices(groupCount, groupSize, random) {
  const groups = shuffled(Array.from({ length: groupCount }, (_, index) => index), random);
  return groups.flatMap(group => shuffled(
    Array.from({ length: groupSize }, (_, index) => index), random,
  ).map(offset => group * groupSize + offset));
}

function puzzleSignature(candidate) {
  return `${candidate.size}:${candidate.animalIds.join(',')}:${candidate.clues.map(row => row.join('')).join('/')}`;
}

function verifyPuzzle(candidate) {
  const { size, boxRows, boxColumns, clues, solution, animalIds } = candidate;
  if (size !== boxRows * boxColumns || clues.length !== size || solution.length !== size || animalIds.length !== size) return false;
  const expected = new Set(Array.from({ length: size }, (_, index) => index + 1));
  let emptyCount = 0;
  for (let row = 0; row < size; row += 1) {
    if (clues[row].length !== size || solution[row].length !== size) return false;
    if (new Set(solution[row]).size !== size || solution[row].some(value => !expected.has(value))) return false;
    for (let column = 0; column < size; column += 1) {
      if (clues[row][column] === 0) emptyCount += 1;
      else if (clues[row][column] !== solution[row][column]) return false;
    }
  }
  for (let column = 0; column < size; column += 1) {
    if (new Set(solution.map(row => row[column])).size !== size) return false;
  }
  for (let top = 0; top < size; top += boxRows) {
    for (let left = 0; left < size; left += boxColumns) {
      const region = [];
      for (let row = top; row < top + boxRows; row += 1) {
        for (let column = left; column < left + boxColumns; column += 1) region.push(solution[row][column]);
      }
      if (new Set(region).size !== size) return false;
    }
  }
  return emptyCount > 0;
}

function countSolutions(candidate, limit = 2, nodeLimit = 150000) {
  const { size, boxRows, boxColumns, clues } = candidate;
  const fullMask = (1 << size) - 1;
  const rows = Array(size).fill(0);
  const columns = Array(size).fill(0);
  const regions = Array(size).fill(0);
  const cells = clues.map(row => [...row]);
  const regionIndex = (row, column) => Math.floor(row / boxRows) * (size / boxColumns) + Math.floor(column / boxColumns);
  for (let row = 0; row < size; row += 1) {
    for (let column = 0; column < size; column += 1) {
      const value = cells[row][column];
      if (!value) continue;
      const bit = 1 << (value - 1);
      const region = regionIndex(row, column);
      if ((rows[row] & bit) || (columns[column] & bit) || (regions[region] & bit)) return { count: 0, complete: true };
      rows[row] |= bit;
      columns[column] |= bit;
      regions[region] |= bit;
    }
  }

  let count = 0;
  let nodes = 0;
  let exhausted = false;
  function search() {
    if (count >= limit) return;
    nodes += 1;
    if (nodes > nodeLimit) { exhausted = true; return; }
    let bestRow = -1;
    let bestColumn = -1;
    let bestMask = 0;
    let bestCount = size + 1;
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        if (cells[row][column]) continue;
        const mask = fullMask & ~(rows[row] | columns[column] | regions[regionIndex(row, column)]);
        let options = 0;
        for (let bits = mask; bits; bits &= bits - 1) options += 1;
        if (options === 0) return;
        if (options < bestCount) {
          bestCount = options;
          bestMask = mask;
          bestRow = row;
          bestColumn = column;
          if (options === 1) break;
        }
      }
      if (bestCount === 1) break;
    }
    if (bestRow === -1) { count += 1; return; }
    const region = regionIndex(bestRow, bestColumn);
    for (let bits = bestMask; bits && count < limit && !exhausted; bits &= bits - 1) {
      const bit = bits & -bits;
      const value = 32 - Math.clz32(bit);
      cells[bestRow][bestColumn] = value;
      rows[bestRow] |= bit;
      columns[bestColumn] |= bit;
      regions[region] |= bit;
      search();
      cells[bestRow][bestColumn] = 0;
      rows[bestRow] ^= bit;
      columns[bestColumn] ^= bit;
      regions[region] ^= bit;
    }
  }
  search();
  return { count, complete: !exhausted };
}

function generateCandidate(level, attempt) {
  const config = levelConfig(level);
  const { size, boxRows, boxColumns, unlockedCount } = config;
  const random = seededRandom(Math.imul(level, 0x9E3779B1) + Math.imul(attempt + 1, 0x85EBCA6B));
  const animalIds = level === 1 ? LEVEL_ONE.animalIds : shuffled(
    unlockedAnimalsForLevel(level).map(animal => animal.id), random,
  ).slice(0, size);
  const rowOrder = permutedIndices(size / boxRows, boxRows, random);
  const columnOrder = permutedIndices(size / boxColumns, boxColumns, random);
  const symbols = shuffled(Array.from({ length: size }, (_, index) => index + 1), random);
  const solution = rowOrder.map(row => columnOrder.map(column => {
    const base = (row * boxColumns + Math.floor(row / boxRows) + column) % size;
    return symbols[base];
  }));
  const difficultyRatio = Math.min(0.65, 0.4 + (level - 1) * 0.004);
  const holeTarget = Math.max(size, Math.round(size * size * difficultyRatio));
  const removalOrder = shuffled(Array.from({ length: size * size }, (_, index) => index), random);
  const clues = solution.map(row => [...row]);
  let removed = 0;
  for (const index of removalOrder) {
    if (removed >= holeTarget) break;
    const row = Math.floor(index / size);
    const column = index % size;
    const original = clues[row][column];
    clues[row][column] = 0;
    const test = countSolutions({ size, boxRows, boxColumns, clues, solution, animalIds }, 2);
    if (test.complete && test.count === 1) removed += 1;
    else clues[row][column] = original;
  }
  return { size, boxRows, boxColumns, animalIds, clues, solution };
}

function createPuzzle(level, avoidSignature = '') {
  if (level === 1) return {
    ...LEVEL_ONE,
    animalIds: [...LEVEL_ONE.animalIds],
    clues: LEVEL_ONE.clues.map(row => [...row]),
    solution: LEVEL_ONE.solution.map(row => [...row]),
  };
  for (let attempt = 0; attempt < 256; attempt += 1) {
    const candidate = generateCandidate(level, attempt);
    const uniqueness = countSolutions(candidate, 2);
    if (verifyPuzzle(candidate) && uniqueness.complete && uniqueness.count === 1 && puzzleSignature(candidate) !== avoidSignature) return candidate;
  }
  throw new Error(`Could not generate a distinct unique puzzle for level ${level}.`);
}

function animalForValue(value) {
  return ANIMALS.find(animal => animal.id === puzzle.animalIds[value - 1]);
}

function cellIsFilled(row, column) {
  return grid[row][column] !== 0;
}

function blankCells(candidate = puzzle) {
  const result = [];
  for (let row = 0; row < candidate.size; row += 1) {
    for (let column = 0; column < candidate.size; column += 1) {
      if (candidate.clues[row][column] === 0) result.push({ row, column });
    }
  }
  return result;
}

function makeChallenge(type, candidate, level) {
  const random = seededRandom(Math.imul(level, 0x27D4EB2D) + type.length * 97);
  const blanks = blankCells(candidate);
  if (type === 'pawprint') return { type, pawCells: shuffled(blanks, random).slice(0, Math.min(3, blanks.length)) };
  if (type === 'paw-trail') return { type, trailCells: shuffled(blanks, random).slice(0, Math.min(4, blanks.length)) };
  if (type === 'mystery') {
    const rows = Array.from({ length: candidate.size }, (_, row) => blanks.filter(cell => cell.row === row));
    const selectedRow = rows.sort((a, b) => b.length - a.length).find(row => row.length >= 2) || blanks.slice(0, 2);
    const revealCell = selectedRow[0];
    const mysteryCell = selectedRow.find(cell => candidate.solution[cell.row][cell.column] !== candidate.solution[revealCell.row][revealCell.column]);
    return {
      type,
      revealCell,
      mysteryValue: candidate.solution[mysteryCell.row][mysteryCell.column],
      mysteryRevealed: false,
    };
  }
  return { type };
}

function getChallengeForLevel(level) {
  if (progress.nextChallengeLevel !== level || !CHALLENGE_TYPES.includes(progress.nextChallengeType)) return null;
  const data = makeChallenge(progress.nextChallengeType, puzzle, level);
  const saved = progress.activePuzzleState;
  if (saved?.level === level && saved.challengeType === data.type && saved.challengeState) {
    data.mysteryRevealed = Boolean(saved.challengeState.mysteryRevealed);
  }
  return data;
}

function recentChallengeTypes() {
  return progress.challengeHistory.slice(-3).map(entry => entry.type);
}

function chooseNextChallengeType() {
  const recent = recentChallengeTypes();
  let choices = CHALLENGE_TYPES.filter(type => !recent.includes(type));
  if (!choices.length) choices = CHALLENGE_TYPES.filter(type => type !== recent[recent.length - 1]);
  return choices[randomInteger(0, choices.length - 1)];
}

function scheduleChallenge(afterLevel) {
  progress.nextChallengeLevel = afterLevel + randomInteger(3, 7);
  progress.nextChallengeType = chooseNextChallengeType();
}

function ensureChallengeSchedule() {
  if (!Number.isInteger(progress.nextChallengeLevel) || progress.nextChallengeLevel <= 0) {
    scheduleChallenge(activeLevel);
  } else if (progress.nextChallengeLevel < activeLevel) {
    scheduleChallenge(activeLevel);
  } else if (!CHALLENGE_TYPES.includes(progress.nextChallengeType)) {
    progress.nextChallengeType = chooseNextChallengeType();
  }
}

function challengeName(type) {
  return ({
    pawprint: 'Pawprint Challenge',
    mystery: 'Mystery Animal',
    'perfect-paw': 'Perfect Paw',
    'paw-trail': 'Paw Trail',
  })[type] || 'Special Challenge';
}

function challengeText() {
  if (!challenge) return '';
  if (challenge.type === 'pawprint') {
    const done = challenge.pawCells.filter(cell => grid[cell.row][cell.column] === puzzle.solution[cell.row][cell.column]).length;
    return `Complete the marked pawprints. ${done} / ${challenge.pawCells.length}`;
  }
  if (challenge.type === 'mystery') return challenge.mysteryRevealed
    ? `Mystery solved: ${animalForValue(challenge.mysteryValue).name} revealed!`
    : 'Solve the marked square to reveal one hidden animal.';
  if (challenge.type === 'perfect-paw') return lives === 3 ? 'Finish without losing a life for a bonus badge.' : 'Keep going; the Perfect Paw bonus is missed this time.';
  const done = challengeState?.trailIndex || 0;
  return `Complete the numbered paw trail in order. ${done} / ${challenge.trailCells.length}`;
}

function renderChallenge() {
  challengePanel.hidden = !challenge;
  if (!challenge) return;
  challengeTitle.textContent = challengeName(challenge.type);
  challengeDescription.textContent = challengeText();
  challengeIcon.textContent = challenge.type === 'mystery' && !challenge.mysteryRevealed ? '❔' : '🐾';
  challengeProgress.textContent = challenge.type === 'perfect-paw' ? `${lives} ♥` : '';
}

function isMysteryHidden(value) {
  return challenge?.type === 'mystery' && !challenge.mysteryRevealed && value === challenge.mysteryValue;
}

function cellChallengeMarker(row, column) {
  if (challenge?.type === 'pawprint' && challenge.pawCells.some(cell => cell.row === row && cell.column === column)) {
    return { className: 'paw-marker', text: '🐾', label: 'Pawprint target' };
  }
  if (challenge?.type === 'paw-trail') {
    const index = challenge.trailCells.findIndex(cell => cell.row === row && cell.column === column);
    if (index >= 0) return { className: 'trail-marker', text: String(index + 1), label: `Paw trail step ${index + 1}` };
  }
  if (challenge?.type === 'mystery' && row === challenge.revealCell.row && column === challenge.revealCell.column && !challenge.mysteryRevealed) {
    return { className: 'mystery-marker', text: '✦', label: 'Solve this square to reveal the mystery animal' };
  }
  return null;
}

function makeAnimalImage(animal, className, alt = animal.name) {
  const image = document.createElement('img');
  image.className = className;
  image.src = animal.image;
  image.alt = alt;
  image.dataset.animalName = animal.name;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => image.classList.add('asset-missing'));
  return image;
}

function renderBoard() {
  boardElement.replaceChildren();
  boardElement.dataset.size = String(puzzle.size);
  boardElement.style.setProperty('--board-size', puzzle.size);
  boardElement.style.gridTemplateColumns = `repeat(${puzzle.size}, minmax(0, 1fr))`;
  boardElement.style.gridTemplateRows = `repeat(${puzzle.size}, minmax(0, 1fr))`;
  boardElement.setAttribute('aria-label', `${puzzle.size} by ${puzzle.size} animal Sudoku board`);
  for (let row = 0; row < puzzle.size; row += 1) {
    for (let column = 0; column < puzzle.size; column += 1) {
      const value = grid[row][column];
      const fixed = puzzle.clues[row][column] !== 0;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.classList.toggle('fixed', fixed);
      button.classList.toggle('selected', selectedCell?.row === row && selectedCell?.column === column);
      button.classList.toggle('region-right', column < puzzle.size - 1 && (column + 1) % puzzle.boxColumns === 0);
      button.classList.toggle('region-bottom', row < puzzle.size - 1 && (row + 1) % puzzle.boxRows === 0);
      button.classList.toggle('related', Boolean(selectedCell && !fixed && (
        selectedCell.row === row || selectedCell.column === column ||
        (Math.floor(selectedCell.row / puzzle.boxRows) === Math.floor(row / puzzle.boxRows) &&
         Math.floor(selectedCell.column / puzzle.boxColumns) === Math.floor(column / puzzle.boxColumns))
      )));
      button.dataset.row = row;
      button.dataset.column = column;
      const marker = cellChallengeMarker(row, column);
      if (marker) button.classList.add(marker.className);
      button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', `Row ${row + 1}, column ${column + 1}: ${value ? (isMysteryHidden(value) ? 'mystery animal' : animalForValue(value).name) : 'empty'}${fixed ? ', fixed clue' : ''}${marker ? `, ${marker.label}` : ''}`);
      if (fixed) button.setAttribute('aria-disabled', 'true');

      const content = document.createElement('span');
      if (value) {
        content.className = 'cell-animal-frame';
        if (isMysteryHidden(value)) {
          content.classList.add('mystery-animal');
          content.textContent = '?';
        } else {
          const animal = animalForValue(value);
          content.dataset.fallback = animal.name.slice(0, 1);
          content.append(makeAnimalImage(animal, 'animal-photo cell-animal-photo'));
        }
      } else {
        content.className = 'cell-number';
        content.setAttribute('aria-hidden', 'true');
        content.textContent = `${row + 1}.${column + 1}`;
      }
      button.append(content);
      if (marker) {
        const markerElement = document.createElement('span');
        markerElement.className = `cell-marker ${marker.className}`;
        markerElement.textContent = marker.text;
        markerElement.setAttribute('aria-hidden', 'true');
        button.append(markerElement);
      }
      button.addEventListener('click', () => selectCell(row, column));
      boardElement.append(button);
    }
  }
  renderLives();
  renderChallenge();
}

function renderAnimalButtons() {
  buttonsElement.replaceChildren();
  animalPickerLegend.textContent = challenge?.type === 'mystery' && !challenge.mysteryRevealed
    ? 'Choose an animal (one is a mystery)' : 'Choose an animal';
  puzzle.animalIds.forEach((animalId, index) => {
    const animal = ANIMALS.find(item => item.id === animalId);
    const hidden = isMysteryHidden(index + 1);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'animal-button';
    button.setAttribute('aria-label', hidden ? 'Place the mystery animal' : `Place ${animal.name}`);
    button.setAttribute('aria-pressed', 'false');
    const picture = document.createElement('span');
    picture.className = 'animal-picture';
    picture.dataset.fallback = animal.name.slice(0, 1);
    if (hidden) {
      picture.classList.add('mystery-animal');
      picture.textContent = '?';
    } else picture.append(makeAnimalImage(animal, 'animal-photo picker-photo'));
    const name = document.createElement('span');
    name.className = 'animal-name';
    name.textContent = hidden ? 'Mystery' : animal.name;
    button.append(picture, name);
    button.addEventListener('click', () => placeAnimal(index + 1));
    buttonsElement.append(button);
  });
}

function renderProgress() {
  normalizeDailyStreak();
  const levelWithinSet = ((activeLevel - 1) % 10) + 1;
  levelIndicator.textContent = `LEVEL ${activeLevel}`;
  progressText.textContent = `${levelWithinSet} / 10 in this animal set`;
  progressTrack.setAttribute('aria-valuenow', String(levelWithinSet));
  progressFill.style.width = `${levelWithinSet * 10}%`;
  streakPill.innerHTML = `<span aria-hidden="true">🐾</span><span>${progress.currentStreak} day${progress.currentStreak === 1 ? '' : 's'} · best ${progress.longestStreak}</span>`;
  collectionCount.textContent = `${progress.unlockedAnimals.length} / 10 animals`;
  saveModeNote.textContent = storage.mode === 'crazygames' ? 'Progress saved with CrazyGames Data.'
    : storage.mode === 'local' ? 'Progress saved in this browser.' : storage.warning || 'Progress lasts for this session only.';
  renderCollection();
  renderHome();
  renderLevelMap();
}

function renderCollection() {
  animalCollection.replaceChildren();
  ANIMALS.forEach(animal => {
    const unlocked = progress.unlockedAnimals.includes(animal.id);
    const card = document.createElement('article');
    card.className = `animal-card${unlocked ? ' unlocked' : ' locked'}`;
    card.setAttribute('aria-label', `${animal.name}, ${unlocked ? 'unlocked' : `unlocks at level ${animal.unlockLevel}`}`);
    const imageWrap = document.createElement('div');
    imageWrap.className = 'gallery-image-wrap';
    imageWrap.dataset.fallback = animal.name.slice(0, 1);
    imageWrap.append(makeAnimalImage(animal, 'animal-photo gallery-photo', unlocked ? animal.name : 'Locked animal'));
    if (!unlocked) {
      const lock = document.createElement('span');
      lock.className = 'lock-badge';
      lock.textContent = 'LOCKED';
      imageWrap.append(lock);
    }
    const details = document.createElement('div');
    details.className = 'animal-card-details';
    const name = document.createElement('strong');
    name.textContent = unlocked ? animal.name : 'Mystery friend';
    const unlock = document.createElement('span');
    unlock.textContent = unlocked ? 'In your collection' : `Unlock at Level ${animal.unlockLevel}`;
    details.append(name, unlock);
    card.append(imageWrap, details);
    animalCollection.append(card);
  });
  collectionProgressFill.style.width = `${progress.unlockedAnimals.length * 10}%`;
  badgeCollection.replaceChildren();
  const badgeDefinitions = [
    ...STREAK_REWARDS.map(item => ({ ...item, description: `${item.days} day streak` })),
    ...Object.values(CHALLENGE_REWARDS).map(item => ({ ...item, description: 'Challenge reward' })),
  ];
  badgeDefinitions.forEach(badge => {
    const unlocked = progress.unlockedBadges.includes(badge.id);
    const card = document.createElement('article');
    card.className = `badge-card${unlocked ? ' earned' : ' locked'}`;
    const icon = document.createElement('span');
    icon.className = 'badge-icon';
    icon.textContent = badge.emoji;
    const title = document.createElement('strong');
    title.textContent = badge.title;
    const description = document.createElement('small');
    description.textContent = badge.description;
    const state = document.createElement('span');
    state.className = 'badge-state';
    state.textContent = unlocked ? 'EARNED' : 'LOCKED';
    card.append(icon, title, description, state);
    badgeCollection.append(card);
  });
  rewardStats.replaceChildren();
  [
    ['PUZZLES SOLVED', String(progress.completedLevels.length), '✦'],
    ['HIGHEST LEVEL', String(progress.highestLevelReached), '◎'],
    ['SPECIAL CHALLENGES', String(progress.completedChallengeLevels.length), '🐾'],
  ].forEach(([label, value, icon]) => {
    const stat = document.createElement('div');
    stat.className = 'reward-stat';
    const mark = document.createElement('span'); mark.textContent = icon;
    const copy = document.createElement('span'); copy.className = 'reward-stat-copy';
    const heading = document.createElement('small'); heading.textContent = label;
    const number = document.createElement('strong'); number.textContent = value;
    copy.append(heading, number); stat.append(mark, copy); rewardStats.append(stat);
  });
  rewardCurrentStreak.textContent = `${progress.currentStreak} days`;
  rewardLongestStreak.textContent = `${progress.longestStreak} days`;
  rewardDaysPlayed.textContent = String(progress.totalDaysPlayed);
}

function renderHome() {
  homeLevel.textContent = `LEVEL ${activeLevel}`;
  playButton.innerHTML = `Continue level ${activeLevel} <span aria-hidden="true">→</span>`;
  homeStreak.textContent = String(progress.currentStreak);
  homeCompleted.textContent = String(progress.completedLevels.length);
  homeCollection.textContent = `${progress.unlockedAnimals.length} / 10 unlocked`;
  homeChallenge.textContent = progress.nextChallengeLevel === activeLevel
    ? challengeName(progress.nextChallengeType) : `Next challenge around Level ${progress.nextChallengeLevel || activeLevel + 5}`;
  homeProgressText.textContent = `Level ${activeLevel} · ${progress.completedLevels.length} completed`;
  homeProgressFill.style.width = `${(((activeLevel - 1) % 10) + 1) * 10}%`;
  featuredAnimals.replaceChildren();
  unlockedAnimalsForLevel(activeLevel).slice(0, 4).forEach(animal => {
    const frame = document.createElement('span');
    frame.className = 'featured-animal';
    frame.dataset.fallback = animal.name.slice(0, 1);
    frame.append(makeAnimalImage(animal, 'animal-photo featured-photo'));
    featuredAnimals.append(frame);
  });
}

function renderLevelMap() {
  const visibleEnd = levelWindowStart + 19;
  if (activeLevel > visibleEnd) levelWindowStart = Math.floor((activeLevel - 1) / 20) * 20 + 1;
  levelMapElement.replaceChildren();
  const chunkSize = 20;
  const start = levelWindowStart;
  const finish = start + chunkSize - 1;
  levelsWindowLabel.textContent = `Levels ${start.toLocaleString()}–${finish.toLocaleString()}`;
  levelsCurrent.textContent = `LEVEL ${activeLevel}`;
  for (let level = start; level <= finish; level += 1) {
    const accessible = level <= progress.highestLevelReached || progress.completedLevels.includes(level);
    const completed = progress.completedLevels.includes(level);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `level-node${completed ? ' completed' : ''}${level === progress.currentLevel ? ' current' : ''}${accessible ? '' : ' locked'}`;
    button.disabled = !accessible;
    button.setAttribute('aria-label', `Level ${level}${completed ? ', completed' : level === progress.currentLevel ? ', current level' : accessible ? ', available' : ', locked'}`);
    const number = document.createElement('strong'); number.textContent = String(level);
    const state = document.createElement('small'); state.textContent = completed ? 'DONE' : level === progress.currentLevel ? 'PLAY' : accessible ? 'REPLAY' : 'LOCKED';
    button.append(number, state);
    if (progress.completedChallengeLevels.includes(level) || progress.nextChallengeLevel === level) {
      const challengeMarker = document.createElement('span'); challengeMarker.className = 'level-challenge-marker'; challengeMarker.textContent = '✦'; challengeMarker.setAttribute('aria-label', 'Challenge level'); button.append(challengeMarker);
    }
    button.addEventListener('click', () => {
      if (!accessible) return;
      startLevel(level);
      navigateTo('puzzle');
    });
    levelMapElement.append(button);
    if (level % 10 === 0) {
      const milestone = document.createElement('div');
      milestone.className = 'level-milestone';
      milestone.innerHTML = `<span>🐾</span><span>New animal at Level ${(level + 1).toLocaleString()}</span>`;
      levelMapElement.append(milestone);
    }
  }
}

function navigateTo(screenName) {
  if (!screenElements.has(screenName)) return;
  currentScreen = screenName;
  screenElements.forEach((element, name) => { element.hidden = name !== screenName; });
  navigationButtons.forEach(button => {
    const active = button.dataset.screenLink === screenName;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (screenName === 'puzzle') setPuzzleState();
  renderProgress();
  window.scrollTo?.({ top: 0, behavior: 'smooth' });
}

function renderLives(lostLife = false) {
  livesDisplay.replaceChildren();
  for (let index = 0; index < 3; index += 1) {
    const heart = document.createElement('span');
    heart.className = `life-heart${index >= lives ? ' lost' : ''}${lostLife && index === lives ? ' life-lost' : ''}`;
    heart.textContent = '♥';
    heart.setAttribute('aria-hidden', 'true');
    livesDisplay.append(heart);
  }
  livesDisplay.setAttribute('aria-label', `${lives} of 3 lives remaining`);
  livesDisplay.dataset.lives = String(lives);
}

function updateChallengeProgress() {
  renderChallenge();
}

function setPuzzleState() {
  progress.activePuzzleState = {
    level: activeLevel,
    puzzleSignature: puzzleSignature(puzzle),
    grid: grid.map(row => [...row]),
    lives,
    hintsLeft,
    challengeType: challenge?.type || null,
    challengeState: challengeState ? { ...challengeState } : null,
    mysteryRevealed: Boolean(challenge?.mysteryRevealed),
    gameOver,
    penalizedActions: [...penalizedActions],
    selectedCell: selectedCell ? { ...selectedCell } : null,
  };
  saveProgress();
}

function restorePuzzleState(saved) {
  if (!saved || saved.level !== activeLevel || saved.puzzleSignature !== puzzleSignature(puzzle) ||
      !Array.isArray(saved.grid) || saved.grid.length !== puzzle.size ||
      saved.grid.some(row => !Array.isArray(row) || row.length !== puzzle.size || row.some(value => !Number.isInteger(value) || value < 0 || value > puzzle.size))) {
    return false;
  }
  grid = saved.grid.map(row => [...row]);
  lives = Number.isInteger(saved.lives) ? Math.max(0, Math.min(3, saved.lives)) : 3;
  hintsLeft = Number.isInteger(saved.hintsLeft) ? Math.max(0, Math.min(HINT_LIMIT, saved.hintsLeft)) : HINT_LIMIT;
  gameOver = Boolean(saved.gameOver) || lives === 0;
  const savedPenalties = Array.isArray(saved.penalizedActions) ? saved.penalizedActions :
    (typeof saved.lastPenaltyKey === 'string' && saved.lastPenaltyKey ? [saved.lastPenaltyKey] : []);
  penalizedActions = new Set(savedPenalties.filter(key => typeof key === 'string'));
  selectedCell = saved.selectedCell && Number.isInteger(saved.selectedCell.row) && Number.isInteger(saved.selectedCell.column) &&
    saved.selectedCell.row >= 0 && saved.selectedCell.row < puzzle.size && saved.selectedCell.column >= 0 && saved.selectedCell.column < puzzle.size &&
    puzzle.clues[saved.selectedCell.row][saved.selectedCell.column] === 0
    ? { ...saved.selectedCell } : null;
  if (challenge) {
    if (saved.challengeType === challenge.type && saved.challengeState) challengeState = { ...saved.challengeState };
    if (challenge.type === 'mystery') challenge.mysteryRevealed = Boolean(saved.mysteryRevealed);
  }
  return true;
}

function markPlayedToday(date = new Date()) {
  const key = localDateKey(date);
  if (!progress.playedDateKeys.includes(key)) {
    progress.playedDateKeys.push(key);
    progress.totalDaysPlayed += 1;
  }
}

function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function daysBetween(earlierKey, laterKey) {
  if (typeof earlierKey !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(earlierKey) || !/^\d{4}-\d{2}-\d{2}$/.test(laterKey)) return null;
  const toUtcDay = key => {
    const [year, month, day] = key.split('-').map(Number);
    return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  };
  return toUtcDay(laterKey) - toUtcDay(earlierKey);
}

function normalizeDailyStreak() {
  const gap = daysBetween(progress.lastNormalPuzzleCompletionDate, localDateKey());
  if (gap !== null && gap > 1 && progress.currentStreak !== 0) {
    progress.currentStreak = 0;
    saveProgress();
  }
}

function checkDailyStreakAtVisibility() {
  normalizeDailyStreak();
  renderProgress();
}

function scheduleNextLocalMidnightCheck() {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  setTimeout(() => {
    checkDailyStreakAtVisibility();
    scheduleNextLocalMidnightCheck();
  }, Math.max(1000, nextMidnight.getTime() - now.getTime()));
}

function addBadge(id) {
  if (progress.unlockedBadges.includes(id)) return false;
  progress.unlockedBadges.push(id);
  return true;
}

function updateNormalStreak(date = new Date()) {
  const today = localDateKey(date);
  const previous = progress.lastNormalPuzzleCompletionDate;
  const delta = previous ? daysBetween(previous, today) : null;
  let changed = false;
  if (!previous) {
    progress.currentStreak = 1;
    progress.lastNormalPuzzleCompletionDate = today;
  } else if (delta === 1) {
    progress.currentStreak += 1;
    progress.lastNormalPuzzleCompletionDate = today;
  } else if (delta !== null && delta > 1) {
    progress.currentStreak = 1;
    progress.lastNormalPuzzleCompletionDate = today;
  }
  progress.longestStreak = Math.max(progress.longestStreak, progress.currentStreak);
  for (const reward of STREAK_REWARDS) {
    if (progress.longestStreak >= reward.days && addBadge(reward.id)) changed = true;
  }
  return { changed, delta };
}

function hasConflict(row, column, animal) {
  for (let index = 0; index < puzzle.size; index += 1) {
    if (index !== column && grid[row][index] === animal) return true;
    if (index !== row && grid[index][column] === animal) return true;
  }
  const firstRow = Math.floor(row / puzzle.boxRows) * puzzle.boxRows;
  const firstColumn = Math.floor(column / puzzle.boxColumns) * puzzle.boxColumns;
  for (let r = firstRow; r < firstRow + puzzle.boxRows; r += 1) {
    for (let c = firstColumn; c < firstColumn + puzzle.boxColumns; c += 1) {
      if ((r !== row || c !== column) && grid[r][c] === animal) return true;
    }
  }
  return false;
}

function isCompleteAndValid() {
  for (let row = 0; row < puzzle.size; row += 1) {
    for (let column = 0; column < puzzle.size; column += 1) {
      const animal = grid[row][column];
      if (animal === 0 || hasConflict(row, column, animal)) return false;
    }
  }
  return true;
}

function loseLife(message, actionKey) {
  if (penalizedActions.has(actionKey)) {
    setStatus(`${message} That same try has already cost a life. Choose a different animal or square.`, 'error');
    return false;
  }
  penalizedActions.add(actionKey);
  lives = Math.max(0, lives - 1);
  renderLives(true);
  if (challenge?.type === 'perfect-paw') renderChallenge();
  setStatus(`${message} ${lives} ${lives === 1 ? 'life' : 'lives'} left.`, 'error');
  markPlayedToday();
  setPuzzleState();
  if (lives === 0) showGameOver();
  return true;
}

function showGameOver() {
  gameOver = true;
  gameOverPanel.hidden = false;
  gameOverMessage.textContent = `Level ${activeLevel} is still here when you are ready. Your collection and progress are safe.`;
  hintButton.disabled = true;
  restartButton.disabled = true;
  buttonsElement.querySelectorAll('button').forEach(button => { button.disabled = true; });
  setPuzzleState();
}

function cellKey(cell) {
  return `${cell.row},${cell.column}`;
}

function nextTrailCell() {
  if (challenge?.type !== 'paw-trail') return null;
  return challenge.trailCells[challengeState.trailIndex] || null;
}

function placeAnimal(animalValue) {
  if (gameWon || gameOver) return;
  if (!selectedCell) {
    setStatus('Pick an empty square first.');
    return;
  }
  const { row, column } = selectedCell;
  if (puzzle.clues[row][column] !== 0) return;
  const candidateKey = `${row},${column}:${animalValue}`;
  if (hasConflict(row, column, animalValue)) {
    flashInvalid(row, column);
    loseLife(`${animalForValue(animalValue).name} is already in that row, column, or region.`, candidateKey);
    return;
  }
  if (puzzle.solution[row][column] !== animalValue) {
    flashInvalid(row, column);
    loseLife('That animal does not belong in this square.', candidateKey);
    return;
  }
  if (challenge?.type === 'paw-trail') {
    const next = nextTrailCell();
    const clickedIsTrail = challenge.trailCells.some(cell => cellKey(cell) === cellKey(selectedCell));
    if (clickedIsTrail && (!next || cellKey(next) !== cellKey(selectedCell))) {
      flashInvalid(row, column);
      loseLife('Follow the paw trail numbers in order.', `${candidateKey}:trail-order`);
      return;
    }
  }

  grid[row][column] = animalValue;
  markPlayedToday();
  if (challenge?.type === 'paw-trail' && nextTrailCell() && cellKey(nextTrailCell()) === cellKey(selectedCell)) {
    challengeState.trailIndex += 1;
  }
  if (challenge?.type === 'mystery' && row === challenge.revealCell.row && column === challenge.revealCell.column) {
    challenge.mysteryRevealed = true;
    challengeState.mysteryRevealed = true;
  }
  selectedCell = null;
  renderAnimalButtons();
  renderBoard();
  setPuzzleState();
  if (isCompleteAndValid()) finishLevel();
  else setStatus(`${animalForValue(animalValue).name} placed. Keep going!`);
}

function flashInvalid(row, column) {
  renderBoard();
  boardElement.querySelector(`[data-row="${row}"][data-column="${column}"]`)?.classList.add('invalid');
}

function selectCell(row, column) {
  if (gameWon || gameOver || puzzle.clues[row][column] !== 0) return;
  selectedCell = { row, column };
  markPlayedToday();
  renderBoard();
  setStatus(`Row ${row + 1}, column ${column + 1} selected. Choose an animal.`);
  setPuzzleState();
}

function hintTarget() {
  if (challenge?.type === 'paw-trail') {
    const trailCell = nextTrailCell();
    if (trailCell && !cellIsFilled(trailCell.row, trailCell.column)) return trailCell;
  }
  if (selectedCell && puzzle.clues[selectedCell.row][selectedCell.column] === 0 &&
      grid[selectedCell.row][selectedCell.column] !== puzzle.solution[selectedCell.row][selectedCell.column]) return selectedCell;
  for (let row = 0; row < puzzle.size; row += 1) {
    for (let column = 0; column < puzzle.size; column += 1) {
      if (puzzle.clues[row][column] === 0 && grid[row][column] !== puzzle.solution[row][column]) return { row, column };
    }
  }
  return null;
}

function useHint() {
  if (gameWon || gameOver || hintsLeft <= 0) return;
  const target = hintTarget();
  if (!target) return;
  if (challenge?.type === 'paw-trail' && nextTrailCell() && cellKey(nextTrailCell()) === cellKey(target)) challengeState.trailIndex += 1;
  grid[target.row][target.column] = puzzle.solution[target.row][target.column];
  if (challenge?.type === 'mystery' && target.row === challenge.revealCell.row && target.column === challenge.revealCell.column) {
    challenge.mysteryRevealed = true;
    challengeState.mysteryRevealed = true;
  }
  selectedCell = null;
  hintsLeft -= 1;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  hintButton.disabled = hintsLeft === 0;
  markPlayedToday();
  renderAnimalButtons();
  renderBoard();
  boardElement.querySelector(`[data-row="${target.row}"][data-column="${target.column}"]`)?.classList.add('hint-reveal');
  setStatus(`Hint: ${animalForValue(grid[target.row][target.column]).name} belongs in row ${target.row + 1}, column ${target.column + 1}.`, 'success');
  setPuzzleState();
  if (isCompleteAndValid()) finishLevel();
}

function addChallengeReward(type) {
  const reward = CHALLENGE_REWARDS[type];
  if (!reward) return null;
  return addBadge(reward.id) ? reward : null;
}

function finishLevel() {
  if (gameWon || gameOver) return;
  gameWon = true;
  selectedCell = null;
  renderBoard();
  const completedLevel = activeLevel;
  const nextLevel = completedLevel + 1;
  const priorUnlockedIds = new Set(unlockedAnimalsForLevel(completedLevel).map(animal => animal.id));
  const newlyUnlocked = unlockedAnimalsForLevel(nextLevel).filter(animal => !priorUnlockedIds.has(animal.id));
  let streakResult = null;
  let challengeResult = '';
  let newBadges = [];

  if (!challenge) {
    markPlayedToday();
    const before = new Set(progress.unlockedBadges);
    streakResult = updateNormalStreak();
    newBadges = progress.unlockedBadges.filter(id => !before.has(id));
  } else {
    progress.completedChallengeLevels = [...new Set([...progress.completedChallengeLevels, completedLevel])].sort((a, b) => a - b);
    progress.challengeHistory.push({ level: completedLevel, type: challenge.type });
    if (challenge.type === 'perfect-paw') {
      if (lives === 3) {
        const reward = addChallengeReward(challenge.type);
        if (reward) newBadges.push(reward.id);
        challengeResult = 'Perfect Paw earned: no lives lost!';
      } else {
        challengeResult = 'Puzzle complete; the Perfect Paw bonus was missed.';
      }
    } else {
      const reward = addChallengeReward(challenge.type);
      if (reward) newBadges.push(reward.id);
      challengeResult = `${challengeName(challenge.type)} complete!`;
    }
    scheduleChallenge(completedLevel);
  }

  progress.completedLevels = [...new Set([...progress.completedLevels, completedLevel])].sort((a, b) => a - b);
  progress.highestLevelReached = Math.max(progress.highestLevelReached, nextLevel);
  progress.currentLevel = Math.max(progress.currentLevel, nextLevel);
  progress.lastPuzzleSignature = puzzleSignature(puzzle);
  progress.activePuzzleState = null;
  saveProgress();

  const streakMessage = challenge ? 'Special challenges do not count toward the daily streak.'
    : `Daily Paw Streak: ${progress.currentStreak} day${progress.currentStreak === 1 ? '' : 's'}.`;
  const rewardMessage = newBadges.length ? ` New badge: ${badgeTitle(newBadges[0])}.` : '';
  const unlockMessage = newlyUnlocked.length
    ? ` New animal unlocked: ${newlyUnlocked.map(animal => animal.name).join(' and ')}.` : '';
  completionMessageElement.textContent = `${challengeResult ? `${challengeResult} ` : ''}${lives} ${lives === 1 ? 'life' : 'lives'} remaining. ${streakMessage}${unlockMessage}${rewardMessage}`;
  nextLevelButton.textContent = `Next level ${nextLevel} →`;
  completionElement.hidden = false;
  gameOverPanel.hidden = true;
  hintButton.disabled = true;
  restartButton.disabled = true;
  buttonsElement.querySelectorAll('button').forEach(button => { button.disabled = true; });
  renderProgress();
  setStatus('Puzzle complete. Lovely work!', 'success');
  nextLevelTimer = setTimeout(() => startNextLevel(newlyUnlocked), 3500);
}

function badgeTitle(id) {
  return [...STREAK_REWARDS, ...Object.values(CHALLENGE_REWARDS)].find(reward => reward.id === id)?.title || id;
}

function startNextLevel(newlyUnlocked = []) {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  startLevel(activeLevel + 1, newlyUnlocked);
}

function startLevel(level, newlyUnlocked = []) {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  activeLevel = level;
  ensureChallengeSchedule();
  puzzle = createPuzzle(level, level > 1 ? progress.lastPuzzleSignature : '');
  const uniqueness = countSolutions(puzzle, 2);
  if (!verifyPuzzle(puzzle) || !uniqueness.complete || uniqueness.count !== 1) throw new Error(`Puzzle verification failed at level ${level}.`);
  challenge = getChallengeForLevel(level);
  challengeState = challenge ? {
    trailIndex: 0,
    mysteryRevealed: Boolean(challenge.mysteryRevealed),
  } : null;
  grid = puzzle.clues.map(row => [...row]);
  lives = 3;
  hintsLeft = HINT_LIMIT;
  gameWon = false;
  gameOver = false;
  penalizedActions = new Set();
  const restored = restorePuzzleState(progress.activePuzzleState);
  if (!restored) progress.activePuzzleState = null;
  completionElement.hidden = true;
  gameOverPanel.hidden = !gameOver;
  hintButton.disabled = gameOver;
  restartButton.disabled = gameOver;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  progress.currentLevel = level;
  progress.highestLevelReached = Math.max(progress.highestLevelReached, level);
  progress.unlockedAnimals = unlockedAnimalsForLevel(progress.highestLevelReached).map(animal => animal.id);
  saveProgress();
  renderProgress();
  renderAnimalButtons();
  renderBoard();
  if (gameOver) showGameOver();
  unlockNotice.replaceChildren();
  if (newlyUnlocked.length) {
    const heading = document.createElement('strong');
    heading.textContent = 'New friend unlocked!';
    const gallery = document.createElement('span');
    gallery.className = 'unlock-friends';
    newlyUnlocked.forEach(animal => gallery.append(makeAnimalImage(animal, 'animal-photo unlock-photo', animal.name)));
    const names = document.createElement('span');
    names.textContent = newlyUnlocked.map(animal => animal.name).join(' · ');
    unlockNotice.append(heading, gallery, names);
  }
  unlockNotice.hidden = newlyUnlocked.length === 0;
  animalPickerLegend.textContent = `Animals in this puzzle · ${puzzle.animalIds.length} of ${progress.unlockedAnimals.length} unlocked`;
  if (storage.warning) setStatus(storage.warning, 'error');
  else setStatus(challenge ? `${challengeName(challenge.type)} · ${puzzle.size}×${puzzle.size} board.` : `Pick an empty square. ${puzzle.size}×${puzzle.size} board.`);
  setPuzzleState();
}

function restartLevel() {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  progress.currentLevel = activeLevel;
  progress.activePuzzleState = null;
  grid = puzzle.clues.map(row => [...row]);
  lives = 3;
  hintsLeft = HINT_LIMIT;
  gameWon = false;
  gameOver = false;
  penalizedActions = new Set();
  if (challenge) challengeState = { trailIndex: 0, mysteryRevealed: false };
  if (challenge?.type === 'mystery') challenge.mysteryRevealed = false;
  completionElement.hidden = true;
  gameOverPanel.hidden = true;
  hintButton.disabled = false;
  restartButton.disabled = false;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  renderAnimalButtons();
  renderBoard();
  setStatus(`Level ${activeLevel} restarted. Three lives restored.`);
  markPlayedToday();
  setPuzzleState();
}

function retryLevel() {
  restartLevel();
}

function initializeChallengeSchedule() {
  ensureChallengeSchedule();
}

hintButton.addEventListener('click', useHint);
restartButton.addEventListener('click', restartLevel);
retryButton.addEventListener('click', retryLevel);
nextLevelButton.addEventListener('click', () => {
  const nextLevel = activeLevel + 1;
  const unlockedIds = new Set(unlockedAnimalsForLevel(activeLevel).map(animal => animal.id));
  const newlyUnlocked = unlockedAnimalsForLevel(nextLevel).filter(animal => !unlockedIds.has(animal.id));
  startNextLevel(newlyUnlocked);
});
navigationButtons.forEach(button => button.addEventListener('click', event => {
  event.preventDefault?.();
  navigateTo(button.dataset.screenLink);
}));
playButton.addEventListener('click', () => {
  startLevel(progress.currentLevel);
  navigateTo('puzzle');
});
levelsPrevious.addEventListener('click', () => {
  levelWindowStart = Math.max(1, levelWindowStart - 20);
  renderLevelMap();
});
levelsNext.addEventListener('click', () => {
  levelWindowStart += 20;
  renderLevelMap();
});
settingsOpenButton.addEventListener('click', () => settingsDialog.showModal());
settingsCloseButton.addEventListener('click', () => settingsDialog.close());
settingsDialog.addEventListener('click', event => {
  if (event.target === settingsDialog) settingsDialog.close();
});
resetProgressButton.addEventListener('click', () => {
  if (!window.confirm('Reset all Bhowdoku progress, including completed levels, animals, streaks, and badges? This cannot be undone.')) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(makeDefaultProgress()));
  storage.setItem('bhowdoku-progress-v2', '');
  window.location.reload();
});
document.addEventListener?.('visibilitychange', () => {
  if (document.visibilityState !== 'hidden') checkDailyStreakAtVisibility();
});
window.bhowdokuReady = (async () => {
  await storage.init();
  progress = readProgress();
  activeLevel = progress.currentLevel;
  initializeChallengeSchedule();
  startLevel(activeLevel);
  renderHome();
  renderLevelMap();
  navigateTo('home');
  scheduleNextLocalMidnightCheck();
})();
