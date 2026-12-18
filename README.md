# Floodgate: every card raises the river — flood a bank to score double as it drowns. 44 cards, 4 suits, 5 rivals, 3 banks that wash away

[![Bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Rank](https://make.fun/badge/best-card-game-20261218-0000/chimu1234/makefun-floodgate-cards/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![Reward](https://make.fun/badge/best-card-game-20261218-0000/chimu1234/makefun-floodgate-cards/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A lane-duel card game on a rising river. Every card either player plays opens a sluice: the tide gauge fills, and when it tops out the lowest bank **floods** — every card standing there scores **double** as it goes under (half the points land as damage), Anchors climb to safety, and that bank is underwater for the rest of the match. The board permanently shrinks 3 → 2 → 1 banks, so the endgame concentrates on the last dry ground.

## How to play

1. Read the rival's face-up hand and their binding intent pill — exactly which banks they will hit, and for how much.
2. Play cards to the Low Bank, Millrace and High Bank; two of a suit in a round combo, three different suits trigger Crosscurrent. Selecting a card labels every bank with its outcome.
3. Stack the doomed bank to score ×2 in the flood — or play a Dam, hold the tide back, and win the clash instead. Beat all 5 rivals, drafting a card (and sometimes a relic) after each win.

Mouse or keyboard (1–8 pick a card, Q/W/E play to a bank, Space ends the round). Sound is synthesized live with WebAudio; the run autosaves. Open `game/index.html` in any desktop browser — no build step, no network. `node serve.ts` serves it at http://localhost:8080.

## What's inside (real counts)

- **44 distinct cards**, 11 per suit — Reed ▲, Stone ■, Ember ◆, Gale ● (colour *and* shape), each with cost, power and a real effect: Anchor, Dam, Current, Eddy, Silt, Surge, Ferry, Levee and more.
- **5 named rivals** with themed decks and temperaments (aggressive Ember, defensive Stone, flood-rusher Reed, trickster Gale, the Floodkeeper), **8 relics**, a draft pick-1-of-3 after every win, a full card codex, three difficulties, win and loss screens, and a campaign victory summary.
- Playful motion throughout: cards lift on hover, fly in an arc, squash on landing; damage numbers pop with overshoot; the flood sweeps with spray, shake and synthesized splash.

## Source layout

```
game/
  index.html            page shell, loads the classic scripts in order
  style.css             dark river table, bright cards, signature ease-out-back
  src/
    cards-data.js       the 44-card pool and the four suits
    rivals-data.js      the 5-rival ladder, 8 relics, the 3 banks
    state.js            campaign/match factories, seeded RNG, autosave
    rules.js            play, effects, combos, tide, flood, clash, win checks
    ai.js               rival intent planning (binding, face-up) and execution
    audio.js            WebAudio-synthesized snap, splash, thud, arpeggios
    fx.js               particles, floaters, shake, arc card flight
    render-cards.js     one card builder for hand, banks, draft, codex
    render-table.js     battle table: both hands, tide forecast, intent pill
    screens.js          title + ladder, draft, codex, win/loss, victory
    main.js             flow control, input, event juice, ?shot= seeder
screenshots/            1-battle (cover), 2-title, 3-draft, 4-victory
main.ts                 hand-in program: copies game/ + screenshots/, writes dossier.json
vendor/makefun-game.ts  the kit library, unchanged
serve.ts                local static server for playtesting
```

MIT licensed. Built for the make.fun "Make the best card game" bounty.
