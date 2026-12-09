# Soltopia: read first

**The approved direction is [SOLTOPIA_MASTER_BRIEF.md](SOLTOPIA_MASTER_BRIEF.md). Read it before any design, content or feature work.** It replaced the original brief on 2026-12-09. Do not go back to the old vision: the Mauritius-shaped island, five lands with teachers, leagues and gifts. That brief is archived at `docs/legacy/SOLTOPIA_BRIEF_FOR_CHATGPT_v1.md`, for reference only.

`CURRICULUM.md`, `STRUCTURE.md`, `GAME_ASSETS.md`, `CHARACTERS_CHATGPT.md` and `PROPS_CHATGPT.md` also come from the old direction. Where they disagree with the master brief, the master brief wins.

## Working rules

- Engineering happens on the `redesign` branch. Don't merge to `main` without the project owner's OK.
- Claude is the lead engineer. ChatGPT owns creative direction, art, UI design and curriculum. The project owner decides.
- Don't redesign Sollie, don't generate final artwork, and don't invent curriculum. Use art slots and placeholders.
- The campaign is 6 worlds × 10 story missions + 6 mastery challenges + Daily Rival. Never hardcode the app around a fixed number of missions. Content goes in `content/campaign/` as JSON ([docs/CONTENT_FORMAT.md](docs/CONTENT_FORMAT.md)).
- Never invent market data or present synthetic data as real. Never expose API keys or wallet secrets.
- Never delete existing art. Archive instead.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Engine, rewards, unlocks, validator and content tests |
| `npm run content:check` | Validates `content/campaign` |
| `npm run typecheck` | TypeScript |
| `npm run build` | Production build (fails on invalid content) |
| `npm run cg:check` | CoinGecko connectivity; never prints the key |

@AGENTS.md
