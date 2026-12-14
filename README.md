# Surikata3k Games

Free browser games, live at **https://games.surikata3k.com**.

Everything runs on the client: there is no backend. Settings and best scores are kept in the browser's `localStorage`.

## Games

- **Memory**: find the matching pairs. Choose a theme (Animals, Food & Fruits, Space, Sports, World Flags), the number of pairs, and play solo (moves, timer, best scores) or with 2 players on the same device. The World Flags theme includes every country and can be limited to one continent.
- **Flags of the World**: learn the flag, capital and population (country and capital) of all 193 UN member states, with names in English and Catalan. Learn mode lets you browse and search by continent; three quizzes (Flag → Country, Country → Flag, Capitals) track your score, streak, best results and mastered flags.

Flag images come from [flag-icons](https://github.com/lipis/flag-icons) (MIT licence).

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
