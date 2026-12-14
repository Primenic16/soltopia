# Story dialogue: what changed, and what the UI needs to wire (2026-12-13)

The owner approved detective Sollie and the mysterious tone on 2026-12-13. This is the full dialogue pass, on branch `story-dialogue`, which is cut from ui-style-system at bdab905f. All lines are drafts until the owner approves them. Lesson facts and questions are unchanged.

## Already live (rewritten in place, nothing to wire)
| File | What changed |
|---|---|
| `content/campaign/worlds/*/missions/*.json` (68 files) | Each mission's first-card `say`: the mentor's line, now about the raid, their wrecked home and the gold-mask clue. The 6 "Meet" cards (cb-01 intro, arnold and meet; ws-01, mf-01, rc-01, rs-01 and so-01 meet) each gain one wrecked-home detail. The facts and bold terms are the same. |
| `src/content/mentors.ts` | `lines.world` and `lines.lesson` for all 6 mentors (before their villain falls: sad, haunted). |
| `src/content/stages.ts` | `talk` for all 6 world scenes (the same moods, so the art is unchanged). |
| `src/content/arnold.ts` | `liveIntro`, `liveLoaded` and `rival`: Arnold is the keeper of truth. |
| `src/content/onboarding.ts` | `intro`, `askName`, `askLevel`, `askDaily`. `IMPOSSIBLE.hello`, `verdict` and `trip` now say you woke on the beach, not "pack a bag". `GOAL_LINES`. |
| `src/content/sollie.ts` | `sollieGreeting`: detective voice at all 3 roast levels. |
| `src/content/roasts.ts` | 4 detective lines added to each of the 6 pools. The existing roasts stay. |
| `src/content/rivalFlirt.ts` | Every Dario and Nathalie line is now about the raider hunt. The art keys and flirt levels are the same. `door` is now the summit and the masks, and `doorOpen` is the rival joining your crew. |

## New: in `src/content/story.ts`, for the UI to wire
| Export | Where it goes |
|---|---|
| `OPENING.captions[3]`, `OPENING.sollie[3]` | The 3-picture opening. The captions go under pictures 1–3, then Sollie's 3 bubbles on the beach. |
| `MENTOR_STORY[world].fightIntro` | Mentor fight start (ArenaScreen). |
| `MENTOR_STORY[world].fightWin` | Mentor fight won. It already ends with `MENTOR_SENDOFF`, so show it in place of the bare send-off at ArenaScreen.tsx:870. |
| `MENTOR_STORY[world].fightLose` | Mentor fight lost. |
| `MENTOR_STORY[world].after` | World screen, once that world's villain is beaten (instead of `mentors.ts lines.world`). |
| `MENTOR_STORY[world].talkAfter` | World scene talk, once that world's villain is beaten (instead of `stages.ts talk`). |
| `VILLAIN_LINES[id].intro / think / hurt / gloat / win / ko` | Villain fights: `hurt` after your right answer, `gloat` after your wrong one, `win` when the villain wins, `ko` when you win. |
| `CASE_NOTEBOOK.cover / empty / pages[id] / summitHint` | Sollie's case notebook. Add one page per villain caught (title, note, clue). It doubles as the story-progress screen. |
| `ARNOLD_TRAIL[world]` | Arnold's line with live data, once the player reaches that world. |
| `SOLLIE_CASE.hint / stuck / mountainLocked / rivalDaily` | Help and empty states. Suggested spots: `mountainLocked` replaces "Beat a mentor in the Arena to open their villain's lair." (RugMountain.tsx:61), and `rivalDaily` goes on the Daily Rival card. |

## Strings in components that still need a story pass (UI side)
- `ArenaScreen.tsx:878`: "The fortress doors open. The Masked Council is waiting in the top chamber." This fits; optional: "The fortress doors open. Up in the top chamber, the masks are waiting."
- `ArenaScreen.tsx:889`: the ending line fits as it is.
- `onboarding.ts ROAST` samples: left unchanged, because they're roast-meter samples.

`tests/story.test.ts` checks that every villain and mentor has their lines, that every mentor win ends with the send-off, and that no dialogue names a real person or case.
