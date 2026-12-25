# Numbers & Probability

Probability Quest is a low-distraction browser game for learning probability through short, visual activities. It uses plain HTML, CSS, and JavaScript with no external dependencies.

## Activities

1. **Likelihood words:** connect impossible, even chance, and certain with 0, 1/2, and 1.
2. **Bag of chances:** calculate probability as matching outcomes divided by total outcomes.
3. **Compare and predict:** compare fractions and estimate expected counts.
4. **Experiment lab:** draw counters with replacement and compare experimental probability with theoretical probability.

## Learning supports

- One question at a time, short activities, and no timers or penalties
- Guided, Core, and Stretch support levels
- Hints and worked explanations after a second attempt
- Visual counters with letters as well as colors
- Optional browser read-aloud, larger text, higher contrast, and reduced motion
- Saved settings and completion progress on the current device
- A reset-progress control that leaves learning supports unchanged

Read-aloud uses the browser's speech synthesis voice when one is available. No account, analytics, or network data collection is used by the game.

## Run locally

Requires Node.js 18 or newer.

```sh
npm run dev
```

Open `http://127.0.0.1:3000` in a browser. The development server listens only on loopback. To use another port, run `PORT=3100 npm run dev`.

## Checks

```sh
npm test
npm run check
```

The tests cover probability calculations, fractions, bag simulation, progress, activity data, and accessibility regression checks. The check command validates JavaScript syntax.
