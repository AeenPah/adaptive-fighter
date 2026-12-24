# Adaptive fighter AI design

This is a living design for a playable fighting game and a personal project for learning how game AI works. See the [implementation roadmap](AI_ROADMAP.md) for progress, the [project context](../PROJECT_CONTEXT.md) for the existing architecture.

## Goal

Build an opponent that tries to win, recognizes how the player fights and changes tactics when experience suggests a better choice. The player should be able to change tactics mid-session and see the NPC adjust again. A toggleable dashboard should make that change understandable.

## Agreed direction

| Decision | Implication |
| --- | --- |
| Play to win | No deliberate losses or automatic difficulty adjustment. |
| Fair combat | Start with equal abilities and combat rules. Give the NPC observable information and a human-like reaction delay. |
| Hybrid AI | Combine designer knowledge, utility scoring and estimates learned from combat outcomes. |
| Two levels of recognition | Track overall behavior frequencies and responses to specific situations. Leave longer action sequences for later. |
| Two learning timescales | React to recent events and retain useful experience across rounds in the same game session. |
| Hands-on learning | Implement the initial algorithms directly in TypeScript. Explain and test each one before integrating it. |
| Visible decisions | Show what the NPC observed, why it chose an action and what changed afterward. |

## Starting point

[Game.ts](../src/game/Game.ts) feeds both fighters’ inputs into [Combat.ts](../src/game/Combat.ts). The NPC defaults to [utility scoring](../src/game/ai/UtilityPolicy.ts). The [fixed rules](../src/game/ai/FixedPolicy.ts) remain available for comparison. Both policies use the same observation delay and combat commitments. Player modeling and learning remain planned.

### Phase 3 utility baseline

On each eligible decision, remove unaffordable attacks and dodges and strikes outside estimated reach. Rank candidates by designer points. Visible threats favor defense, openings favor heavy strikes, and low health increases the value of avoiding damage. For example, against a ready opponent at 1.5 units with full resources, light scores 68 and heavy scores 46. If the opponent has 15 health, the heavy gets a 36-point finishing bonus and wins with 82.

The highest score wins ties by insertion order. When alternatives are within 25 points of the leader, the default 5% exploration chance samples uniformly from those alternatives. This keeps exploration close to plausible choices. Both numbers are provisional. The dashboard marks exploration, and the decision loop counts it per round. See [comparison settings](../PROJECT_CONTEXT.md#npc-comparison) for deterministic runs.

### Phase 2 behavior

Every 10 ms the NPC samples visible player state, movement and the five most recent outcomes. A 250 ms queue delays those observations. On each 100 ms decision tick, a free NPC compares its current position and stamina with the delayed player snapshot. A cue first sampled at 110 ms becomes eligible at 360 ms and can influence the 400 ms decision. The shared automatic facing mechanic continues during the delay.

Nearby wind-ups prompt a block or backward dodge. Low stamina prompts retreat or waiting. The NPC strafes against a dodge, closes to 1.5 units, breaks a visible guard and attempts a heavy against recovery or stun when affordable. Otherwise it uses a light attack. The combat state prevents new choices during committed actions, stun and defeat.

Press V to see current execution, the age and contents of the last sample used for a choice, and recent observed strikes. The sample ages during commitments. Restart creates a fresh queue and dashboard.

## Proposed first playable experiment

Use the [shared combat rules](COMBAT_DESIGN.md). Compare immediate and delayed light attacks against players who dodge on approach and players who wait for the wind-up. Measure whether delaying the strike improves net damage against either response.

## Proposed decision loop

| Component | Responsibility |
| --- | --- |
| Combat resolution | Apply the same rules to both fighters and emit one result per resolved strike. |
| Perception | Build a timestamped snapshot of visible positions, movement, health, stamina and action cues. |
| Player model | Estimate how often the player acts and how they respond to specific cues. |
| Utility AI | Filter illegal choices, score legal options and select a tactic. |
| State machine | Execute movement, wind-up, strike, defense, recovery and defeat. Enforce commitments each frame. |
| Learning | Match a result to the original decision and update its estimate. |
| Dashboard | Display a read-only trace of observations, scores, decisions and outcomes. |

Keep scoring and learning independent of Babylon.js. The game loop supplies time and observations. The NPC executes selected actions. A decision can span multiple frames.

### Fair perception

- Observe position, distance, movement direction and speed, health, stamina, [visible action cues](COMBAT_DESIGN.md) and past combat events.
- Exclude inputs, queued commands, hidden cooldowns, exact remaining wind-up time, future actions and privileged debug data.
- Delay opponent observations by **200–300 ms**. Reconsider tactics every **100 ms** using elapsed game time. A cue becomes usable on the first decision tick after its delay expires.
- Check legality against the NPC’s current state. Decisions cannot cancel committed actions.
- Predict from observed behavior and memory only. For example, the NPC may block in anticipation of a familiar approach-and-strike pattern.

### Events and attribution

Record round ID, decision ID, actor, action, timestamps, context at selection and final outcome. Distinguish hit, blocked, dodged and missed. Record actual damage because a block can still allow damage. For consistent attribution, count contact during invulnerability as a dodge. A strike that never makes contact counts as a miss. Exclude interrupted misses when measuring range accuracy.

A rejected input is not a missed strike. Resolve each committed strike once. Link any counterattack cost to a defined evaluation window, avoid counting the same damage twice and discard unresolved windows on restart.

### Player model and memory

| Measurement | Calculation |
| --- | --- |
| Level 1, blocking | Time visibly blocking divided by active combat time. |
| Level 1, dodging | Dodge starts per second of active combat. |
| Level 2, response to approach | Eligible approaches followed by a dodge within a defined interval divided by eligible approaches. |
| Level 2, response to wind-up | Visible wind-ups followed by a new block divided by wind-ups where the player was initially unguarded. |

Count each opportunity once. Define approach boundaries and response intervals before testing. Record sample counts and show unknown when there are no observations. Never treat a held block as a fresh decision every frame.

- **Recent memory** keeps a short window of events to detect shifts in play.
- **Round memory** holds current observations, pending outcomes and round statistics.
- **Session memory** retains slower-changing tendencies and action estimates across rematches. Keep it outside round objects in memory. A proposed session boundary is page reload or close. Provide an explicit learning reset.

Use recent evidence to adjust session expectations as samples accumulate. Tune the window and weighting experimentally. A rematch clears temporary state and carries forward session estimates only.

### Scoring and learning

Start with a small set of contexts known at decision time, such as near versus far and visibly guarding versus unguarded. Track the player's later response as an outcome. Too many context combinations leave little evidence for each choice.

A proposed score blends a designer estimate with experience on the same scale.

```text
confidence = samples / (samples + k)
score = (1 - confidence) × designerEstimate + confidence × learnedEstimate
```

The designer estimate uses the situation, player tendencies and risk. A positive k controls how much evidence shifts the balance. Confidence here is a weighting heuristic. With no samples, use the designer estimate. Allow occasional exploration among viable legal choices and record when it happens.

For an initial experiment, compare immediate and delayed strikes over equal time windows starting at the decision. Include the delay in the cost. Use net damage dealt minus damage taken, divided by shared maximum health, as a simple reward. Score other actions with designer estimates until their outcomes can be attributed reliably. Check whether better rewards lead to more wins.

Update the chosen tactic in its original context using an exponential moving average (EMA).

```text
newEstimate = oldEstimate + alpha × (reward - oldEstimate)
```

With a starting estimate of 0.10, reward of 0 and alpha of 0.2, the estimate becomes 0.08. Larger alpha gives recent results more influence. These values illustrate the calculation. Tune alpha, k, exploration, timing and initial estimates during testing.

### Debugging and evaluation

Show observed cues and their age, current state, legal choices, scores, selected tactic, reason, exploration flag, player tendencies with sample counts, last result, reward and estimate before and after the update.

Compare fixed rules, utility alone and adaptive utility under identical combat rules. Use the same player routine and starting conditions. Track wins, net damage, action frequencies, success by context and opportunities needed to change strategy. Repeat trials and report sample counts. A changed score demonstrates an update. Improved outcomes against the baseline are separate evidence of benefit.

## Open decisions

- Which timing adjustments improve counterplay in testing?
- Should automated opponents or simulated training be added after manual trials?
- Would sequence recognition or contextual bandits address a measured limitation? Revisit reinforcement learning only if a concrete experiment warrants it.
