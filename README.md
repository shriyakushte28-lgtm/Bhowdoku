# Bhowdoku

Bhowdoku is a small, browser-based 4×4 animal Sudoku prototype built with HTML, CSS, and vanilla JavaScript.

## Run locally

Open `index.html` in a modern browser. No install, build step, server, or external library is required. The typeface has a system-font fallback if the optional Google Fonts stylesheet cannot load.

## Play

Select an empty square, then choose Dog, Cat, Rabbit, or Elephant. Every row, column, and 2×2 square must contain all four animals. Fixed clues cannot be changed. A conflicting choice is rejected with a visual cue and message. Use one of three hints to reveal a correct animal, or choose **Start over** to restore the starting puzzle.

## Puzzle data

`script.js` keeps the animal definitions, starting clues, and solution together in a data section separate from rendering and interaction logic. Grid values are 0 for an empty square and 1–4 for the animals. The solution satisfies every row, column, and 2×2 region.

## Current scope

This MVP has one puzzle, four emoji placeholders, three hints per game, conflict feedback, a win message, and restart. There is no saved progress, puzzle selector, timer, or score system.
