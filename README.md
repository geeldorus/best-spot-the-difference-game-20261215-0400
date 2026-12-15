# Twinlight Atelier — the twin that lies

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/geeldorus/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/geeldorus/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original spot-the-difference game built for the
[make.fun best spot the difference game bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
(referral: https://make.fun/r/wrkfr1gn).

**Two paintings, one of them lying.** A pair of full-bleed painted scenes
fills the frame — the original on the left, its twin on the right. The twin
lies about a handful of props: one vanished, one recoloured, one grew a
crown, one lost its shadow. Click a lie in either picture and a numbered
relation line is stitched across the seam, ring to ring, labelled with how
it lied, so the pair slowly sews itself back together. Vesper the dusk moth
crosses on a timer — NEXT she steals 8 seconds, THEN she dims the lamps —
unless you click her first. Clear a scene and the pot is unbanked: bank it
certain, or push deeper at double pay and risk a timeout halving it.

## What's in it

- **144 scene forms** — 12 named worlds (Harbour of Paper Boats, Lantern
  Market, Pinewhisper Forest … Cloud Observatory) × 4 seasons × 3 lights
  (dawn, noon, dusk), each combination repainting sky, silhouettes, ground
  and drifting particles
- **336 difference forms** — 28 hand-drawn prop families (lanterns, cats,
  teapots, foxes, clocks, crabs …) × 12 ways to lie (vanished, recoloured,
  grown, flipped, shifted, striped, unlit, doubled, tilted, crowned,
  shadowless, echoed)
- **342 campaign echoes** over 36 scenes, **36 feats** in 6 families, a
  codex shelf of every prop, a painted world map, and progress saved to
  localStorage
- A live **PLAN line** computed from the exact state: what a hint costs in
  points and seconds and what that find then pays, versus searching on —
  the next find's exact value, echoes still hiding, Vesper's countdown
- Streak multiplier, wrong-click penalties, a magnifier lens that follows
  the mouse, named keepers with readable intent, WebAudio chimes, and
  code-drawn painterly art only — no network, no build step

## Controls

- **Click** a difference in either picture (or click Vesper, +75)
- **H** hint (−150 pts, −8s, that find pays half) · **W** worlds · **C** codex
- **B** bank the pot / **P** push deeper after a clear · **R** restart · **M** mute

## Run it

Serve `game/` with any static server and open `index.html`, or hand the
entry in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed. All names, art and sounds are original.
