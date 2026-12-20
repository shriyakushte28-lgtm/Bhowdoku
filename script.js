/* Puzzle data stays independent of rendering and interaction logic.
   Grid values are 0 for empty and 1–4 for the animals. */
const ANIMALS = Object.freeze([
  { name: 'Dog', emoji: '🐶' },
  { name: 'Cat', emoji: '🐱' },
  { name: 'Rabbit', emoji: '🐰' },
  { name: 'Elephant', emoji: '🐘' },
]);

const PUZZLE = Object.freeze({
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

const SIZE = 4;
const HINT_LIMIT = 3;
const boardElement = document.querySelector('#board');
const buttonsElement = document.querySelector('#animal-buttons');
const statusElement = document.querySelector('#game-status');
const completionElement = document.querySelector('#completion');
const hintButton = document.querySelector('#hint-button');
const hintsLeftElement = document.querySelector('#hints-left');
const restartButton = document.querySelector('#restart-button');

let grid;
let selectedCell = null;
let hintsLeft = HINT_LIMIT;
let gameWon = false;

function isFixed(row, column) {
  return PUZZLE.clues[row][column] !== 0;
}

function hasConflict(row, column, animal) {
  for (let index = 0; index < SIZE; index += 1) {
    if (index !== column && grid[row][index] === animal) return true;
    if (index !== row && grid[index][column] === animal) return true;
  }

  const boxRow = Math.floor(row / 2) * 2;
  const boxColumn = Math.floor(column / 2) * 2;
  for (let r = boxRow; r < boxRow + 2; r += 1) {
    for (let c = boxColumn; c < boxColumn + 2; c += 1) {
      if ((r !== row || c !== column) && grid[r][c] === animal) return true;
    }
  }
  return false;
}

function isCompleteAndValid() {
  for (let row = 0; row < SIZE; row += 1) {
    for (let column = 0; column < SIZE; column += 1) {
      const animal = grid[row][column];
      if (animal === 0 || hasConflict(row, column, animal)) return false;
    }
  }
  return true;
}

function setStatus(message, tone = 'neutral') {
  statusElement.textContent = message;
  statusElement.dataset.tone = tone;
}

function renderBoard() {
  boardElement.replaceChildren();
  for (let row = 0; row < SIZE; row += 1) {
    for (let column = 0; column < SIZE; column += 1) {
      const value = grid[row][column];
      const fixed = isFixed(row, column);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.classList.toggle('fixed', fixed);
      button.classList.toggle('selected', selectedCell?.row === row && selectedCell?.column === column);
      button.classList.toggle('related', Boolean(selectedCell && !fixed && (
        selectedCell.row === row || selectedCell.column === column ||
        (Math.floor(selectedCell.row / 2) === Math.floor(row / 2) &&
         Math.floor(selectedCell.column / 2) === Math.floor(column / 2))
      )));
      button.dataset.row = row;
      button.dataset.column = column;
      button.setAttribute('role', 'gridcell');
      button.setAttribute('aria-label', `Row ${row + 1}, column ${column + 1}: ${value ? ANIMALS[value - 1].name : 'empty'}${fixed ? ', fixed clue' : ''}`);
      if (fixed) button.setAttribute('aria-disabled', 'true');

      const content = document.createElement('span');
      if (value) {
        content.className = 'animal-emoji';
        content.setAttribute('aria-hidden', 'true');
        content.textContent = ANIMALS[value - 1].emoji;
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
  ANIMALS.forEach((animal, index) => {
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
  if (isFixed(row, column) || gameWon) return;
  selectedCell = { row, column };
  renderBoard();

  const value = grid[row][column];
  setStatus(value
    ? `${ANIMALS[value - 1].name} is here. Choose another animal to change it.`
    : `Row ${row + 1}, column ${column + 1} is ready for an animal.`);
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
    setStatus(`${ANIMALS[animal - 1].name} is already in that row, column, or square.`, 'error');
    return;
  }

  grid[row][column] = animal;
  renderBoard();
  if (isCompleteAndValid()) {
    finishGame();
  } else {
    setStatus(`${ANIMALS[animal - 1].name} placed. Keep going!`);
  }
}

function finishGame() {
  gameWon = true;
  selectedCell = null;
  renderBoard();
  completionElement.hidden = false;
  setStatus('Puzzle complete. Lovely work!', 'success');
  hintButton.disabled = true;
  buttonsElement.querySelectorAll('button').forEach(button => { button.disabled = true; });
}

function useHint() {
  if (gameWon || hintsLeft <= 0) return;

  let target = null;
  if (selectedCell && !isFixed(selectedCell.row, selectedCell.column) &&
      grid[selectedCell.row][selectedCell.column] !== PUZZLE.solution[selectedCell.row][selectedCell.column]) {
    target = selectedCell;
  }
  if (!target) {
    for (let row = 0; row < SIZE && !target; row += 1) {
      for (let column = 0; column < SIZE; column += 1) {
        if (!isFixed(row, column) && grid[row][column] !== PUZZLE.solution[row][column]) {
          target = { row, column };
          break;
        }
      }
    }
  }
  if (!target) return;

  grid[target.row][target.column] = PUZZLE.solution[target.row][target.column];
  selectedCell = null;
  hintsLeft -= 1;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  hintButton.disabled = hintsLeft === 0;
  renderBoard();
  boardElement.querySelector(`[data-row="${target.row}"][data-column="${target.column}"]`)?.classList.add('hint-reveal');

  if (isCompleteAndValid()) {
    finishGame();
  } else {
    const animal = ANIMALS[grid[target.row][target.column] - 1].name;
    setStatus(`Hint: ${animal} belongs in row ${target.row + 1}, column ${target.column + 1}.`, 'success');
  }
}

function restartGame() {
  grid = PUZZLE.clues.map(row => [...row]);
  selectedCell = null;
  hintsLeft = HINT_LIMIT;
  gameWon = false;
  hintsLeftElement.textContent = `${hintsLeft} left`;
  hintButton.disabled = false;
  completionElement.hidden = true;
  buttonsElement.querySelectorAll('button').forEach(button => {
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
  });
  setStatus('Pick an empty square, then choose an animal.');
  renderBoard();
}

hintButton.addEventListener('click', useHint);
restartButton.addEventListener('click', restartGame);
grid = PUZZLE.clues.map(row => [...row]);
renderAnimalButtons();
renderBoard();
