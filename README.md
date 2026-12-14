# Surikata3k Games

Free browser games, live at **https://games.surikata3k.com**.

Everything runs on the client: there is no backend. Settings and best scores are kept in the browser's `localStorage`.

## Games

- **Memory**: find the matching pairs. Choose a theme (Animals, Food & Fruits, Space, Sports, World Flags), the number of pairs, and play solo (moves, timer, best scores) or with 2 players on the same device. The World Flags theme includes every country and can be limited to one continent.
- **Flags of the World**: learn the flag, capital and population (country and capital) of all 193 UN member states, with names in English and Catalan. Learn mode lets you browse and search by continent; three quizzes (Flag → Country, Country → Flag, Capitals) track your score, streak, best results and mastered flags.
- **Hangman**: guess the hidden word letter by letter (on-screen or physical keyboard). 300 everyday words in English or Catalan (accents are ignored when guessing, Ç has its own key) in ten categories, three difficulty levels by word length, one hint per word (costs a life), and the translation into the other language after each word. Solo mode keeps wins, losses and streaks; in two-player mode one player types the secret word.
- **Math Race**: arithmetic practice for children, in English and Catalan. Pick additions, subtractions, multiplications, divisions and/or mixed operations (with the usual order of operations), with or without carrying, and numbers up to 20, 100 or 1000. Each right answer moves the player's chosen vehicle forward in a race against a random animal (or with no rival, so the race can't be lost); each player has their own profile, settings and trophies, and the results list the mistakes to review.

Flag images come from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence). Maps use [world-atlas](https://github.com/topojson/world-atlas) (Natural Earth, public domain) drawn with d3-geo: each country card shows a globe with its location and a zoomed map with the capital.

`node scripts/check-geo.mjs` checks that every capital in `src/games/flags/data/capitalCoords.ts` lies inside its country and regenerates `mapIds.ts`.

## Development

```bash
npm install
npm run dev      # local server at http://localhost:5173
npm run build    # type-check and build into dist/
```

## Adding a new game

1. Create a folder in `src/games/<game-id>/` with a module that exports `mount(root: HTMLElement)`. It can return a cleanup function.
2. Add an entry to `src/games/registry.ts`.

The game is then listed on the home page and reachable at `#/<game-id>`.

## Deployment

Every push to `main` builds the site with GitHub Actions and deploys it to GitHub Pages (`.github/workflows/deploy.yml`). The custom domain is set in `public/CNAME`.
