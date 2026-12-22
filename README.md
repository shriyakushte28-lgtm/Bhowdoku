# Bhowdoku

Bhowdoku is a browser-based animal Sudoku game made with HTML, CSS, and vanilla JavaScript.

## Run locally

Open `index.html` in a modern browser. Local development uses browser `localStorage`. There is no build step or third-party gameplay library. Run the automated checks with `node --test tests/game.test.js`.

## Controls

Select an empty square and choose an animal. Fixed clues cannot be changed. Every row, column, and region must contain each puzzle animal once. Placements are also checked against the puzzle's intended solution; a wrong choice costs one life. Repeating the same incorrect choice does not cost another life until the player changes square or animal.

- **Hint** fills the next solution cell. Three hints are available per puzzle.
- **Start over** restores the current level's clues, three lives, and challenge state.
- Three incorrect placements cause **Game Over**. Retry restarts the same puzzle without affecting unlocked animals or completed levels.
- A solved puzzle shows its result and then advances after a short pause. **Next level** advances immediately.

## Levels, boards, and animals

Levels continue without a campaign ending. Puzzle size is matched to the number of animals available so every row can still contain distinct symbols:

| Levels | Animals unlocked | Board and regions | Symbols used |
| --- | ---: | --- | ---: |
| 1–10 | 4 | 4×4, 2×2 | 4 |
| 11–20 | 5 | 4×4, 2×2 | 4 selected from 5 |
| 21–30 | 6 | 6×6, 2×3 | 6 |
| 31–40 | 7 | 6×6, 2×3 | 6 selected from 7 |
| 41–50 | 8 | 6×6, 2×3 | 6 selected from 8 |
| 51–60 | 9 | 9×9, 3×3 | 9 |
| 61 onward | 10 | 9×9, 3×3 | 9 selected from 10 |

One animal is permanently unlocked after each ten-level block: Fox at 11, Panda at 21, Frog at 31, Penguin at 41, Lion at 51, and Koala at 61. The collection panel shows unlocked and locked animals plus cosmetic badges. Puzzle values are separated from the animal emoji data so the placeholders can later be replaced with image assets.

Puzzles are built from valid Sudoku patterns with level-specific symbol, row, column, and clue transformations. A bounded MRV solver checks that each generated puzzle has exactly one solution before it is shown. Empty-cell targets rise over levels; the generator keeps extra clues when removing one would make a puzzle ambiguous or if uniqueness proof reaches its node cap.

## Challenges

The next special challenge is randomly scheduled 3–7 levels after the previous one. The scheduled level and type are saved, so a refresh does not reroll it. The rotation avoids consecutive duplicates and cycles through all four types:

- **Pawprint Challenge:** marked squares count toward the pawprint objective and award a cosmetic badge on completion.
- **Mystery Animal:** one animal is shown as a silhouette until its marked reveal square is solved. The mystery remains a distinct selectable Sudoku symbol, so it can be deduced from the board.
- **Perfect Paw:** the regular puzzle continues after a mistake, but the special badge is awarded only if all three lives remain at completion.
- **Paw Trail:** numbered squares must be correctly completed in order. An out-of-order trail placement costs one life.

Challenge completions do not advance the daily streak.

## Daily Paw Streak

Completing at least one normal puzzle on a local calendar date can advance the streak. More normal wins on that same date do not add another day. A missed full calendar day resets the current streak; the longest streak remains. Challenge-only days do not count. The game tracks total distinct days played and awards cosmetic badges at 3, 7, 14, 30, 50, and 100 consecutive normal-completion days.

## Saving progress

`storage.js` provides two storage modes:

- Outside CrazyGames, it uses browser `localStorage`.
- On a CrazyGames domain, it loads the official HTML5 SDK v3, awaits `window.CrazyGames.SDK.init()`, and uses the SDK Data Module's `getItem` / `setItem` APIs. CrazyGames handles guest local storage and later account sync; Bhowdoku does not create a separate local progress record there.

The save contains the level, unlocked animals, current puzzle state and lives, streaks, total days played, completed levels and challenges, badges, and the next challenge schedule/history. If the CrazyGames SDK or Data Module is unavailable on the platform, the game remains playable with session-only memory and shows a save warning. It does not silently switch to a competing browser-local save.

The CrazyGames submission must enable the Data Module / Progress Save option. The SDK integration was checked against the [official HTML5 SDK introduction](https://docs.crazygames.com/sdk/intro/) and [Data Module documentation](https://docs.crazygames.com/sdk/data/). Real guest/account synchronization still needs validation in CrazyGames Preview after upload.
