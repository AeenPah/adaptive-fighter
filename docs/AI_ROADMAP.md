# Adaptive AI implementation roadmap

Use the [AI design](AI_DESIGN.md) for goals and design rationale. Checked items describe existing work or agreed decisions.

## Working method

For each feature, explain the concept and math, design the interface, implement it in TypeScript, test it independently, connect it to the game and update these documents. Record the test and observed result when checking off a milestone. Keep proposals separate from confirmed behavior.

## 0. Scope and baseline

- [x] Record the goal, fairness rules, learning scope and memory lifetime.
- [x] Identify the existing pursuit, attacks, defense, health and restart behavior.
- [x] Record the [shared moves and proposed combat values](COMBAT_DESIGN.md).
- [x] Agree on stun, movement, stamina recovery, directional hits, knockback and simultaneous hits.
- [x] Define visible cues, perception limits, reaction delay, decision frequency and prediction rules.

**Design complete.** Phase 1 implements the shared rules and tests combat outcomes.

## 1. Shared combat and reliable outcomes

- [x] Share walking speed, arena bounds and opponent clearance. Four headless tests passed in `tests/movement.test.mjs`, covering speed, blocking slowdown, wall and fighter contact, pursuit, dodge, defeat and fresh fighter state.
- [x] Apply shared attack and defense rules, including action-specific movement and facing.
- [x] Show both stamina bars and temporary action cues.
- [x] Give each committed attack an ID and report hit, block, dodge or miss with actual damage.
- [x] Test range boundaries, facing, cooldowns, interrupted actions and defeat.
- [x] Verify restart clears pending actions and events.

**Verification.** All 15 headless tests passed. Swapping fighters preserved strike timing, damage, reach and block costs. Active windows produced one outcome per strike. Tests also covered simultaneous movement, lethal trades, restart during wind-up and reset of event IDs. Chromium completed Quick Start, defeat and restart. The production build passed. Combat balance still needs playtesting.

## 2. Perception and execution

- [x] Separate NPC decisions from movement and combat execution.
- [x] Implement legal state transitions and action commitment.
- [x] Supply delayed observations of visible cues.
- [x] Add a toggleable dashboard showing state, observation age and recent events.

**Verification.** All 19 tests passed with `node tests/movement.test.mjs`. Cue and event responses waited for the first eligible decision at 200, 250 and 300 ms delays. Tests covered all tactic choices, blocking a light, dodging a heavy, guard break through recovery, a follow-up heavy, defeat and fresh perception on restart. The production build passed. Chromium showed state, sample age and recent damage, then hid the dashboard on the second V press.

## 3. Utility baseline

- [x] Preserve a simple fixed policy using the shared combat rules.
- [x] Score legal choices from distance, visible cues, health and risk.
- [x] Implement configurable exploration with a reproducible test mode.
- [x] Show scores, selected action and reason on the dashboard.

**Verification.** All 23 tests passed. Repeated snapshots with exploration disabled gave identical results. Seeded exploration repeated across 50 decisions, unavailable attacks and dodges were filtered, and the utility NPC completed a round against an idle player with learning and exploration disabled. The production build passed. Chromium displayed ranked scores, a marked exploration choice and its reason.

## 4. Player modeling and memory

- [ ] Define opportunity boundaries and response windows for each statistic.
- [ ] Track overall frequencies and responses to approach or wind-up.
- [ ] Keep recent events, round statistics and session estimates separate.
- [ ] Connect tendencies to utility estimates and display sample counts.
- [ ] Add a learning reset separate from round restart.

**Ready when** a scripted event trace produces the expected counts at different frame rates, a rematch retains session knowledge and a learning reset removes it.

## 5. Online learning

- [ ] Choose comparable tactics and define a reward window for each decision.
- [ ] Implement contextual EMA, sample weighting and exploration logging.
- [ ] Display the original context, reward and estimate change.
- [ ] Test delayed outcomes, duplicate events, missing data and mid-round strategy changes.

**Ready when** a hand-calculated trace matches the implementation, unrelated estimates stay unchanged and reversing the rewards can reverse the learned preference.

## 6. Manual evaluation

- [ ] Compare fixed, utility-only and adaptive policies using identical combat settings.
- [ ] Repeat aggressive, block-heavy and dodge-heavy routines.
- [ ] Switch routines mid-session and measure adaptation in eligible opportunities.
- [ ] Compare fresh sessions with rematches and record retained knowledge.
- [ ] Report results, failure cases and limitations. Add AI_EXPERIMENTS.md when trials begin.

For each run, record the game revision, policy, combat settings, learning parameters, starting memory, player routine, rounds, wins, net damage, action counts and time to adapt. Define the threshold for adaptation before running the trial.

**Ready when** we can explain which behaviors changed, whether they improved combat results and where the evidence is inconclusive.

## 7. Optional follow-up

Use observed limitations to decide whether to add combat options, automated opponents, sequence prediction or a more advanced learning algorithm. Automated training remains undecided.
