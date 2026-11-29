# 08 - The scoresheet

The cat still bowls. Now it wants the score on a screen, like at the alley: see `scoresheet.png`.

Three steps: a React app, the React tutorial, then the scoresheet on top of your own code from 05.

## 1. A React app in your repo

```
npm create vite@latest web -- --template react-ts
cd web
npm install
npm run dev
```

`web/` is a separate project with its own `package.json`. Your katas in `src/` stay as they are.

One thing breaks: the lint job from last week. `web/` comes with its own ESLint config and the job at the root cannot load it. In the root `eslint.config.mjs` change the ignore line to

```
globalIgnores(["dist/", "web/"]),
```

and lint the app with `npm run lint` inside `web/`.

## 2. Tic-tac-toe

Do the official tutorial inside `web/`: https://react.dev/learn/tutorial-tic-tac-toe

- it is written in JavaScript. You write TypeScript, so every component gets a type for its props
- one commit per section
- "Adding time travel" can wait until after the scoresheet

## 3. The scoresheet

First the part with no React in it, test first, like in 05. New file `src/scoresheet/scoresheet.ts`, next to your bowling code:

- `sheet(rolls)` - always 10 frames. Each has `marks` (what is written in the small boxes: `"X"`, `"/"` or the digit) and `total` (the running total, `null` if the frame has no roll yet)
- `maxScore(rolls)` - the best final score still possible
- `pinsLeft(rolls)` - pins standing before the next roll, `null` when the game is over

A game on the screen is usually not finished, so `scoreboard` from 05 has to cope with missing rolls. If yours does not, start there.

Your test list, in this order:

1. no rolls: ten frames, no marks, no totals
2. `5`: one mark, total 5
3. `4, 5` is `4 5`. `5, 5` is `5 /`. `10` is `X`
4. `0, 10` is `0 /`, not a strike
5. the 10th frame: `X X 5`, `4 / X`, `X 4 /`
6. game 1 from the picture: `5,5, 4,5, 8,2, 10, 0,10, 10, 6,2, 10, 4,6, 10,10`. Marks and totals as printed, max score 179
7. `maxScore` of no rolls is 300, of a finished game it is the score
8. `pinsLeft`: `4` leaves 6, `4, 6` leaves 10, a finished game leaves `null`

Then React, in `web/src/`:

- `<Scoresheet lane={1} name="The cat" rolls={rolls} />` draws one row like the picture. It has no state.
- `App` keeps the rolls in `useState`. Buttons 0 to 10 add a roll, and a button that would knock down more pins than are standing is disabled. Undo. New game.
- import your functions from the root `src/`. From `web/src/App.tsx` that is `../../src/scoresheet/scoresheet.ts`. If Vite refuses to serve files outside `web/`, add `server: { fs: { allow: [".."] } }` to `vite.config.ts`.

The one rule: the state is the list of rolls and nothing else. No `useState` for the total, the marks or the max score. If you store something you could compute, one day you will forget to update it.

