# Adaptive Fighter

Adaptive Fighter is a browser-based 3D melee game and a personal project for learning how game AI works. The goal is a fair opponent that plays to win, recognizes player habits and adapts across rounds in the same session.

**Current status** — Phase 3 is implemented. The NPC scores tactics using delayed observations. Player modeling and learning remain planned. Timing and counterplay still need playtesting.

## Where to start

| Document | What it covers |
| --- | --- |
| This file | Current gameplay, code structure, general milestones and development practices |
| [Combat design](docs/COMBAT_DESIGN.md) | Planned shared moves, stamina rules and playtest values |
| [AI design](docs/AI_DESIGN.md) | Agreed goals, proposed architecture, learning algorithms, evaluation and open decisions |
| [AI roadmap](docs/AI_ROADMAP.md) | Implementation order, progress and completion criteria, starting with Phase 0 |

## Run the game

The project uses TypeScript, Babylon.js Core and GUI, and Vite. Run these commands from the project root.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies from the lockfile on a fresh checkout |
| `npm run dev` | Start the development server |
| `node tests/movement.test.mjs` | Run headless movement and combat tests with Node 26 |
| `npm run build` | Run TypeScript checks and build for production |
| `npm run preview` | Serve the production build locally |

## Current gameplay

Start a round with Quick Start. The third-person camera follows the player, who automatically faces the NPC.

| Input | Action |
| --- | --- |
| WASD or arrow keys | Move relative to the camera |
| Space / E / R | Light / heavy / guard break. Hold to repeat when ready. |
| Hold F | Block frontal attacks for reduced damage and move more slowly |
| V | Toggle the NPC dashboard |
| Shift while moving | Dodge in the movement direction |

Both fighters use the [shared combat rules](docs/COMBAT_DESIGN.md). The NPC can approach, retreat, strafe, wait, block, dodge and use all three strikes. Attacking commits stamina even if the strike misses. A double knockout ends in a draw.

The HUD shows health, gold stamina bars and current actions. Colored outlines signal combat phases. A keyboard guide appears below the arena view. Defeat stops the round and opens a result dialog with a restart button.

## NPC comparison

Utility scoring is the default. Append a query string to the game URL before starting a round.

| Query | Behavior |
| --- | --- |
| `?ai=fixed` | Use the Phase 2 rules |
| `?explore=0` | Always choose the top score |
| `?explore=0.05&seed=42` | Repeat exploration for identical inputs and timing. Restart resets the seed. |

Press V to inspect the last decision, scores, reason and recent strikes. Exploration is labeled separately.

## Code map

| File | Current responsibility |
| --- | --- |
| [main.ts](src/main.ts) | Start and restart rounds, dispose of the previous game and show results |
| [Game.ts](src/game/Game.ts) | Set up the engine, scene, camera and input. Coordinate fighter updates, UI, rendering and defeat detection. |
| [Arena.ts](src/game/Arena.ts) | Build the arena and provide fighter movement bounds |
| [Combat.ts](src/game/Combat.ts) | Define moves, resolve simultaneous movement and strikes, and collect round outcomes |
| [Character.ts](src/game/characters/Character.ts) | Execute shared actions, track timers and resources, check contact and apply damage |
| [Player.ts](src/game/characters/Player.ts) | Convert camera-relative input into movement direction |
| [NPC.ts](src/game/characters/NPC.ts) | Sample visible cues and execute the chosen tactic |
| [DecisionLoop.ts](src/game/ai/DecisionLoop.ts) | Delay observations and request decisions every 100 ms when free |
| [FixedPolicy.ts](src/game/ai/FixedPolicy.ts) | Provide the Phase 2 comparison rules |
| [UtilityPolicy.ts](src/game/ai/UtilityPolicy.ts) | Filter moves, score tactics and sample alternatives |
| [HealthUI.ts](src/game/UI/HealthUI.ts) | Display health, stamina and actions |

Two details matter when extending the game.

- The 180° rotation offset belongs to the follow camera in `Game.ts`. Check camera orientation, movement and fighter facing together before changing it.
- Restart creates a new `Game` and new fighters. Future session memory must survive that replacement while pending combat events and round statistics reset.

## General milestones

- [x] Build the arena, fighters, follow camera, movement and facing.
- [x] Implement melee combat, player defenses, NPC pursuit and health feedback.
- [x] End a round on defeat and support rematches.
- [x] Establish shared fighter capabilities and reliable combat outcomes.
- [ ] Integrate and evaluate the adaptive opponent using the [AI roadmap](docs/AI_ROADMAP.md).
- [ ] Polish combat feedback and the overall game experience.

## Development workflow

Work on one feature at a time. The developer makes final gameplay and architecture decisions. Discuss new libraries and significant architectural changes before introducing them.

1. Inspect the relevant code and explain how the feature fits. For AI work, explain the concept and math with a small example.
2. Define the interface and expected behavior. Keep classes focused, reuse existing code and keep coordination in `Game`.
3. Implement the smallest useful change in TypeScript. Write the initial AI algorithms directly and keep decision logic independent of rendering. Use elapsed time for movement and timers.
4. Test the behavior in isolation, then integrate it and verify it in a round. Preserve unrelated behavior.
5. Update the relevant documentation and record what was verified.

Keep current behavior, work in progress and proposals clearly labeled. Update this file when controls, architecture, development commands or general milestones change. Record AI decisions and their rationale in the design document. Check off roadmap items when their criteria are met and record the observed results there.
