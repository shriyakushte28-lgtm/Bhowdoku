# Bhowdoku

Bhowdoku is a browser-based animal Sudoku game made with HTML, CSS, and vanilla JavaScript.

## Run locally

Open `index.html` in a modern browser. No install, build step, server, or external library is required. The optional Google Fonts stylesheet falls back to system fonts when offline.

## How to play

Select an empty square and choose an animal. Each animal must appear once in every row, column, and region. Clue cells are fixed. A placement that conflicts with the current row, column, or region is rejected. **Hint** fills one cell with its solution value. **Start over** resets the current level. Completing a puzzle displays a completion message and moves to the next level after a short pause; **Next level** skips the pause.

## Progression

| Levels | Board | Regions | Animals |
| --- | --- | --- | --- |
| 1–10 | 4×4 | 2×2 | Dog, Cat, Rabbit, Elephant |
| 11–20 | 6×6 | 2×3 | Adds Fox and Panda |
| 21–30 | 9×9 | 3×3 | Adds Frog, Penguin, and Lion |
| 31 onward | 10×10 | 2×5 | Adds Koala |

Animal display data lives separately from the puzzle logic near the top of `script.js`, so emoji placeholders can be replaced later.

## Puzzle and saved progress

Level 1 retains its fixed verified puzzle. Later puzzles are generated from a valid Sudoku pattern using level-seeded row, column, and symbol permutations. Each generated puzzle has a known solution; the solution and clue agreement are checked before it is shown. Starting clues stay fixed. Level 1 has eight empty cells; generated puzzles leave about one fifth of cells empty.

The generator guarantees at least one solution, but does not run a uniqueness solver. A generated puzzle may have more than one valid completion. Progress is saved in browser `localStorage`: current level, highest unlocked level, unlocked animal IDs, completed levels, and the previous puzzle signature. Clearing site data or using another browser/device resets that local progress.

## Included features

- Responsive 4×4, 6×6, 9×9, and 10×10 boards.
- Dynamic animal choices and region-aware validation.
- Three hints per level, restart, win feedback, timed progression, and a Next level button.
- Local progress persistence and new-animal notifications at stage transitions.
