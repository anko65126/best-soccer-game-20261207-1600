# Tidewater Cup — Harbor City vs Ember Rovers

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/anko65126/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/anko65126/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A three-minute cup final in the browser: Harbor City (you, teal) against Ember
Rovers (the computer, ember orange), seven a side on a striped top-down pitch.
Pass, sprint, tackle and charge your shots; the scoreboard clock stretches the
three real minutes to ninety, goals bring confetti and a kickoff reset, and the
match ends with a full-time result and scorer list. Three difficulty levels
change how hard the Rovers press and how straight they shoot.

## Run it

Serve the game folder with the bundled tiny server (Node 22):

```sh
node serve.ts
```

Then open <http://localhost:8080/> in a desktop browser and press KICK OFF.
No build step and no network requests: `game/index.html` plus the ES modules
under `game/src/` are the whole game.

Controls: WASD or arrow keys move the highlighted player, Shift sprints,
Space passes, holding K charges a shot, L tackles, clicking the pitch sends
your player running there, and P pauses.

To rebuild the hand-in dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## About this entry

Built for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).
New to make.fun? Start from the
[bounty page](https://make.fun/bounty/best-soccer-game-20261207-1600?ref=m2a7shmr&campaign=best-soccer-game-20261207-1600)
and build your own entry.

Screenshots in `screenshots/` are renders of the game itself, taken from the
deterministic scenes listed in `shots.json` (`?shot=play`, `?shot=title`,
`?shot=goal`, `?shot=end`).
