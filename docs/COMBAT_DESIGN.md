# Combat design · Version 1

Tactical, Souls-like combat. Both fighters share the same abilities and rules. Target round length is 1–2 minutes between equally skilled opponents.

## Agreed rules

- Both fighters can see both stamina bars.
- Fighters can approach, retreat, strafe or wait. Movement slows during attack wind-up.
- Attacks cannot be canceled voluntarily. Any unblocked hit interrupts wind-up and causes hit stun based on attack type.
- Guard breaks when a dedicated guard-break attack connects against a block or when blocking depletes stamina. Both cause stun.
- Hybrid lock-on tracks the opponent freely while moving, waiting or blocking. Tracking is limited during wind-up and recovery, and locked during active strikes, dodges and stun.
- Feints, parries and combos are deferred.

## Playtest values

Start each fighter at 100 health and 100 stamina. Movement speed is 4 units/s, or 2 while blocking.

| Attack | Damage | Stamina | Reach | Wind-up | Active | Recovery | Counter |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Light | 8 | 12 | 1.8 | 350 ms | 100 ms | 400 ms | Block |
| Heavy | 18 | 28 | 2.1 | 750 ms | 150 ms | 750 ms | Interrupt or dodge |
| Guard break | 4 | 20 | 1.6 | 500 ms | 100 ms | 600 ms | Retreat or dodge |

Recovery replaces the attack cooldown. A guard-break attack against an unguarded opponent deals low damage without breaking guard.

| Defense | Effect | Cost |
| --- | --- | --- |
| Block | Reduce damage by 80% within a frontal 120° arc | 12 stamina per light hit, 30 per heavy hit |
| Dodge | Move 2.5 units in the chosen direction, with 250 ms invulnerability and 300 ms recovery | 22 stamina |

## Hit resolution

- During active frames, check reach and the frontal arc centered on the attacker’s facing.
- Resolve simultaneous hits together before applying stun or knockback. A double knockout ends in a draw.
- Hits during recovery deal normal damage and stun. Stunned fighters cannot move, attack or defend.

| Attack | Frontal arc | Wind-up speed | Hit stun | Knockback |
| --- | ---: | ---: | ---: | ---: |
| Light | 90° | 40% | 250 ms | 0.15 units |
| Heavy | 120° | 25% | 550 ms | 0.50 units |
| Guard break | 60° | 35% | 150 ms unguarded, 1,100 ms against block | 0 units |

Wind-up speeds are percentages of normal movement speed. Active strikes and recovery prevent movement. Guard exhaustion stuns for 1,200 ms.

## Stamina recovery

- Attacks and dodges require enough stamina upfront. Zero stamina still allows walking.
- Spending stamina or taking unblocked damage resets a 1 s delay.
- After the delay, regenerate 18 stamina/s while walking or waiting. Attacking, blocking, dodging and stun prevent regeneration.

## Temporary visual cues

Use colored outlines to preserve fighter colors.

| Action | Cue |
| --- | --- |
| Light / heavy / guard-break wind-up | Yellow / orange / purple |
| Active strike | White flash |
| Block / dodge / stun | Blue / cyan / gray |
| Damage taken | Red flash |

## Phase 1 implementation choices

The simulation advances in 10 ms steps. Limited tracking turns at up to 180°/s. A blocked guard break deals 0.8 damage and applies guard-break stun. The NPC chooses from the shared moves using [fixed rules](AI_DESIGN.md#phase-2-behavior).

Each round owns its attack IDs and outcome list. A strike resolves once on first contact or misses at the end of its active window. Contact during dodge invulnerability counts as a dodge. Moving clear for the whole window counts as a miss. An unresolved strike cut short by stun or round end records a miss with the interrupted flag. Damage is capped at remaining health.

## Playtest checks

- Check whether light attacks interrupt heavy attacks too reliably.
- Test the 350 ms light wind-up against the [NPC decision timing](AI_DESIGN.md#fair-perception). A late decision tick can leave prediction as the only way to defend in time.
