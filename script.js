/* Animal display data is kept apart from the Sudoku and progression logic. */
const ANIMALS = Object.freeze([
  { id: 'dog', name: 'Dog', emoji: '🐶' },
  { id: 'cat', name: 'Cat', emoji: '🐱' },
  { id: 'rabbit', name: 'Rabbit', emoji: '🐰' },
  { id: 'elephant', name: 'Elephant', emoji: '🐘' },
  { id: 'fox', name: 'Fox', emoji: '🦊' },
  { id: 'panda', name: 'Panda', emoji: '🐼' },
  { id: 'frog', name: 'Frog', emoji: '🐸' },
  { id: 'penguin', name: 'Penguin', emoji: '🐧' },
  { id: 'lion', name: 'Lion', emoji: '🦁' },
  { id: 'koala', name: 'Koala', emoji: '🐨' },
]);

const STAGES = Object.freeze([
  { firstLevel: 1, lastLevel: 10, size: 4, boxRows: 2, boxColumns: 2, animalCount: 4 },
  { firstLevel: 11, lastLevel: 20, size: 6, boxRows: 2, boxColumns: 3, animalCount: 6 },
  { firstLevel: 21, lastLevel: 30, size: 9, boxRows: 3, boxColumns: 3, animalCount: 9 },
  { firstLevel: 31, lastLevel: Infinity, size: 10, boxRows: 2, boxColumns: 5, animalCount: 10 },
]);

/* The original, verified Level 1 puzzle is retained. */
const LEVEL_ONE = Object.freeze({
  size: 4,
  boxRows: 2,
  boxColumns: 2,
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

const STORAGE_KEY = 'bhowdoku-progress-v2';
const HINT_LIMIT = 3;
const boardElement = document.querySelector('#board');
const buttonsElement = document.querySelector('#animal-buttons');
const statusElement = document.querySelector('#game-status');
const completionElement = document.querySelector('#completion');
const completionMessageElement = document.querySelector('#completion-message');
const levelIndicator = document.querySelector('#level-indicator');
const progressText = document.querySelector('#progress-text');
const progressTrack = document.querySelector('.progress-track');
const progressFill = document.querySelector('#progress-fill');
const unlockNotice = document.querySelector('#unlock-notice');
const hintButton = document.querySelector('#hint-button');
const hintsLeftElement = document.querySelector('#hints-left');
const restartButton = document.querySelector('#restart-button');
const nextLevelButton = document.querySelector('#next-level-button');

function getStage(level) {
  return STAGES.find(stage => level >= stage.firstLevel && level <= stage.lastLevel);
}

function animalsForLevel(level) {
  return ANIMALS.slice(0, getStage(level).animalCount);
}

function makeDefaultProgress() {
  return {
    currentLevel: 1,
    highestUnlockedLevel: 1,
    unlockedAnimals: ANIMALS.slice(0, 4).map(animal => animal.id),
    completedLevels: [],
    lastPuzzleSignature: '',
  };
}

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!stored || typeof stored !== 'object') return makeDefaultProgress();
    const currentLevel = Number.isInteger(stored.currentLevel) && stored.currentLevel > 0
      ? stored.currentLevel : 1;
    const highestUnlockedLevel = Math.max(currentLevel,
      Number.isInteger(stored.highestUnlockedLevel) && stored.highestUnlockedLevel > 0
        ? stored.highestUnlockedLevel : 1);
    const unlockedCount = getStage(highestUnlockedLevel).animalCount;
    return {
      currentLevel,
      highestUnlockedLevel,
      unlockedAnimals: ANIMALS.slice(0, unlockedCount).map(animal => animal.id),
      completedLevels: Array.isArray(stored.completedLevels)
        ? [...new Set(stored.completedLevels.filter(level => Number.isInteger(level) && level > 0))]
        : [],
      lastPuzzleSignature: typeof stored.lastPuzzleSignature === 'string' ? stored.lastPuzzleSignature : '',
    };
  } catch {
    return makeDefaultProgress();
  }
}

let progress = readProgress();
let activeLevel = progress.currentLevel;
let puzzle;
let grid;
let selectedCell = null;
let hintsLeft = HINT_LIMIT;
let gameWon = false;
let nextLevelTimer = null;

function saveProgress() {
  progress.unlockedAnimals = ANIMALS
    .slice(0, getStage(progress.highestUnlockedLevel).animalCount)
    .map(animal => animal.id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    setStatus('Progress could not be saved in this browser.', 'error');
  }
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
  return `${candidate.size}:${candidate.clues.map(row => row.join('')).join('/')}`;
}

function verifyPuzzle(candidate) {
  const { size, boxRows, boxColumns, clues, solution } = candidate;
  if (size !== boxRows * boxColumns || clues.length !== size || solution.length !== size) return false;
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

function generateCandidate(level, attempt) {
  const stage = getStage(level);
  const { size, boxRows, boxColumns } = stage;
  const random = seededRandom(Math.imul(level, 0x9E3779B1) + Math.imul(attempt + 1, 0x85EBCA6B));
  const rowOrder = permutedIndices(size / boxRows, boxRows, random);
  const columnOrder = permutedIndices(size / boxColumns, boxColumns, random);
  const symbols = shuffled(Array.from({ length: size }, (_, index) => index + 1), random);
  const solution = rowOrder.map(row => columnOrder.map(column => {
    const base = (row * boxColumns + Math.floor(row / boxRows) + column) % size;
    return symbols[base];
  }));

  const holeCount = Math.max(size, Math.ceil(size * size * 0.2));
  const holes = shuffled(Array.from({ length: size * size }, (_, index) => index), random).slice(0, holeCount);
  const holeSet = new Set(holes);
  const clues = solution.map((row, rowIndex) => row.map((value, columnIndex) => (
    holeSet.has(rowIndex * size + columnIndex) ? 0 : value
  )));
  return { size, boxRows, boxColumns, clues, solution };
}

function createPuzzle(level, avoidSignature = '') {
  if (level === 1) return {
    size: LEVEL_ONE.size,
    boxRows: LEVEL_ONE.boxRows,
    boxColumns: LEVEL_ONE.boxColumns,
    clues: LEVEL_ONE.clues.map(row => [...row]),
    solution: LEVEL_ONE.solution.map(row => [...row]),
  };

  /* Each candidate is built from a valid Sudoku pattern, then checked before display. */
  for (let attempt = 0; attempt < 256; attempt += 1) {
    const candidate = generateCandidate(level, attempt);
    if (verifyPuzzle(candidate) && puzzleSignature(candidate) !== avoidSignature) return candidate;
  }
  throw new Error(`Could not generate a distinct verified puzzle for level ${level}.`);
}

function setStatus(message, tone = 'neutral') {
  statusElement.textContent = message;
  statusElement.dataset.tone = tone;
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

function renderProgress() {
  const levelWithinSet = ((activeLevel - 1) % 10) + 1;
  levelIndicator.textContent = `LEVEL ${activeLevel}`;
  progressText.textContent = `${levelWithinSet} / 10 in this board set`;
  progressTrack.setAttribute('aria-valuenow', String(levelWithinSet));
  progressFill.style.width = `${levelWithinSet * 10}%`;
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
      button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', `Row ${row + 1}, column ${column + 1}: ${value ? animalsForLevel(activeLevel)[value - 1].name : 'empty'}${fixed ? ', fixed clue' : ''}`);
      if (fixed) button.setAttribute('aria-disabled', 'true');

      const content = document.createElement('span');
      if (value) {
        content.className = 'animal-emoji';
        content.setAttribute('aria-hidden', 'true');
        content.textContent = animalsForLevel(activeLevel)[value - 1].emoji;
      } else {
        content.className = 'cell-number';
        content.setAttribute('aria-hidden', 'true');
        content.textContent = `${row + 1}.${column + 1}`;
      }
      button.append(content);
      button.addEventListener('click', () => selectCell(row, column));
      boardElement.append(button);
    }
  }
}

function renderAnimalButtons() {
  buttonsElement.replaceChildren();
  animalsForLevel(activeLevel).forEach((animal, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'animal-button';
    button.setAttribute('aria-label', `Place ${animal.name}`);
    button.setAttribute('aria-pressed', 'false');
    const emoji = document.createElement('span');
    emoji.className = 'animal-emoji';
    emoji.setAttribute('aria-hidden', 'true');
    emoji.textContent = animal.emoji;
    const name = document.createElement('span');
    name.className = 'animal-name';
    name.textContent = animal.name;
    button.append(emoji, name);
    button.addEventListener('click', () => placeAnimal(index + 1));
    buttonsElement.append(button);
  });
}

function selectCell(row, column) {
  if (puzzle.clues[row][column] !== 0 || gameWon) return;
  selectedCell = { row, column };
  renderBoard();
  const value = grid[row][column];
  setStatus(value
    ? `${animalsForLevel(activeLevel)[value - 1].name} is here. Choose another animal to change it.`
    : `Row ${row + 1}, column ${column + 1} is ready for an animal.`);
}

function finishLevel() {
  if (gameWon) return;
  gameWon = true;
  selectedCell = null;
  renderBoard();

  const completedLevel = activeLevel;
  const nextLevel = completedLevel + 1;
  const currentAnimalCount = getStage(completedLevel).animalCount;
  const nextAnimals = animalsForLevel(nextLevel).slice(currentAnimalCount);
  progress.completedLevels = [...new Set([...progress.completedLevels, completedLevel])].sort((a, b) => a - b);
  progress.highestUnlockedLevel = Math.max(progress.highestUnlockedLevel, nextLevel);
  progress.currentLevel = nextLevel;
  progress.lastPuzzleSignature = puzzleSignature(puzzle);
  saveProgress();

  completionElement.hidden = false;
  completionMessageElement.textContent = nextAnimals.length
    ? `Level ${nextLevel} is ready. ${nextAnimals.map(animal => animal.name).join(' and ')} ${nextAnimals.length === 1 ? 'joins' : 'join'} your animal family!`
    : `Every animal found its place. Level ${nextLevel} is ready!`;
  nextLevelButton.textContent = `Next level ${nextLevel} →`;
  setStatus('Puzzle complete. Lovely work!', 'success');
  hintButton.disabled = true;
  buttonsElement.querySelectorAll('button').forEach(button => { button.disabled = true; });
  nextLevelTimer = setTimeout(() => startNextLevel(nextAnimals), 3500);
}

function placeAnimal(animal) {
  if (gameWon) return;
  if (!selectedCell) {
    setStatus('Pick an empty square first.', 'error');
    return;
  }
  const { row, column } = selectedCell;
  if (hasConflict(row, column, animal)) {
    renderBoard();
    boardElement.querySelector(`[data-row="${row}"][data-column="${column}"]`)?.classList.add('invalid');
    setStatus(`${animalsForLevel(activeLevel)[animal - 1].name} is already in that row, column, or region.`, 'error');
    return;
  }
  grid[row][column] = animal;
  renderBoard();
  if (isCompleteAndValid()) finishLevel();
  else setStatus(`${animalsForLevel(activeLevel)[animal - 1].name} placed. Keep going!`);
}

function useHint() {
  if (gameWon || hintsLeft <= 0) return;
  let target = null;
  if (selectedCell && grid[selectedCell.row][selectedCell.column] !== puzzle.solution[selectedCell.row][selectedCell.column]) {
    target = selectedCell;
  }
  if (!target) {
    for (let row = 0; row < puzzle.size && !target; row += 1) {
      for (let column = 0; column < puzzle.size; column += 1) {
        if (puzzle.clues[row][column] === 0 && grid[row][column] !== puzzle.solution[row][column]) {
          target = { row, column };
          break;
        }
      }
    }
  }
  if (!target) return;
  grid[target.row][target.column] = puzzle.solution[target.row][target.column];
  selectedCell = null;
  hintsLeft -= 1;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  hintButton.disabled = hintsLeft === 0;
  renderBoard();
  boardElement.querySelector(`[data-row="${target.row}"][data-column="${target.column}"]`)?.classList.add('hint-reveal');
  const animal = animalsForLevel(activeLevel)[grid[target.row][target.column] - 1].name;
  setStatus(`Hint: ${animal} belongs in row ${target.row + 1}, column ${target.column + 1}.`, 'success');
  if (isCompleteAndValid()) finishLevel();
}

function startLevel(level, newlyUnlocked = []) {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  activeLevel = level;
  const avoidSignature = level > 1 ? progress.lastPuzzleSignature : '';
  puzzle = createPuzzle(level, avoidSignature);
  if (!verifyPuzzle(puzzle)) throw new Error(`Puzzle data failed verification at level ${level}.`);
  grid = puzzle.clues.map(row => [...row]);
  selectedCell = null;
  hintsLeft = HINT_LIMIT;
  gameWon = false;
  completionElement.hidden = true;
  hintButton.disabled = false;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  progress.currentLevel = level;
  progress.highestUnlockedLevel = Math.max(progress.highestUnlockedLevel, level);
  saveProgress();
  renderProgress();
  renderAnimalButtons();
  renderBoard();

  if (newlyUnlocked.length) {
    unlockNotice.textContent = `${newlyUnlocked.map(animal => animal.emoji).join(' ')} New friends: ${newlyUnlocked.map(animal => animal.name).join(' and ')}!`;
    unlockNotice.hidden = false;
  } else {
    unlockNotice.textContent = '';
    unlockNotice.hidden = true;
  }
  setStatus(`Pick an empty square, then choose an animal. ${puzzle.size}×${puzzle.size} board.`);
}

function startNextLevel(newlyUnlocked = []) {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  startLevel(activeLevel + 1, newlyUnlocked);
}

function restartLevel() {
  if (nextLevelTimer !== null) clearTimeout(nextLevelTimer);
  nextLevelTimer = null;
  progress.currentLevel = activeLevel;
  saveProgress();
  grid = puzzle.clues.map(row => [...row]);
  selectedCell = null;
  hintsLeft = HINT_LIMIT;
  gameWon = false;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  hintButton.disabled = false;
  completionElement.hidden = true;
  renderBoard();
  setStatus(`Level ${activeLevel} restarted. Pick an empty square.`);
}

hintButton.addEventListener('click', useHint);
restartButton.addEventListener('click', restartLevel);
nextLevelButton.addEventListener('click', () => {
  const previousCount = getStage(activeLevel).animalCount;
  startNextLevel(animalsForLevel(activeLevel + 1).slice(previousCount));
});
startLevel(activeLevel);
