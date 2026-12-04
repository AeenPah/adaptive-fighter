# AI Game Project — Project Context

## 1. Project Overview

We are building a 3D game using Babylon.js and TypeScript.

The project is being developed incrementally, with a focus on creating a clean, maintainable architecture.

The game currently has a 3D arena, a player character, an NPC opponent, and basic character movement and facing logic.

## 2. Technology Stack

- **Language:** TypeScript
- **3D Engine:** Babylon.js
- **Environment:** Web browser
- **Rendering:** Babylon.js render loop

## 3. Current Architecture

The project uses classes to separate responsibilities.

Current main components:

- `Game`: Initializes and manages the engine, scene, camera, lighting, input, and render loop.
- `Arena`: Responsible for creating the game arena.
- `Player`: Represents the player character and handles player-related behavior.
- `NPC`: Represents the opponent and handles NPC-related behavior.

Keep responsibilities separated. Avoid putting all game logic inside the `Game` class.

## 4. Current Game Setup

### Camera

- Third-person camera.
- The camera should stay behind the player.
- The player should be visible from behind.
- The NPC should be visible in front of the player.

### Player

- The player has basic movement.
- Movement is controlled using keyboard input.
- Movement is updated through the render loop using delta time.
- The player can face a target using a `faceTarget` method.

### NPC

- An NPC exists in the arena.
- The NPC has its own `faceTarget` method.
- The NPC should face the player's position.

### Rotation

- Player and NPC facing directions must be handled correctly.
- The player currently uses a rotation offset of 180 degrees to correct the model's forward direction.
- Do not change this behavior without understanding the model's coordinate orientation.

### UI

- A simple health indicator is being developed.
- The health display should appear at the top of the screen.

## 5. Development Principles

Follow these rules when working on this project:

1. Use TypeScript and Babylon.js conventions.
2. Maintain the existing class-based architecture.
3. Keep classes focused on their own responsibilities.
4. Avoid unnecessary abstractions and overengineering.
5. Reuse existing code whenever possible.
6. Do not rewrite working systems without a good reason.
7. Keep implementations simple and understandable.
8. Consider delta time when implementing movement and time-dependent behavior.
9. Do not introduce new libraries without discussing them first.
10. Preserve existing behavior unless a change is explicitly requested.

## 6. How the AI Assistant Should Work

The AI coding assistant should:

- First inspect the existing code before making changes.
- Understand the current architecture and implementation.
- Explain proposed changes before implementing significant features.
- Work incrementally, one step at a time.
- Avoid implementing multiple unrelated features in one step.
- Prefer simple explanations and practical code examples.
- Avoid assuming that a feature is required unless it is part of the agreed project direction.
- Ask before making significant architectural changes.

**Important:** The human developer makes the final decisions about architecture and gameplay.

## 7. Development Roadmap

The following is a preliminary roadmap, not a list of features already implemented.

- [x] Initialize Babylon.js game.
- [x] Create the arena.
- [x] Create the player.
- [x] Create an NPC.
- [x] Implement basic player movement.
- [x] Implement player facing logic.
- [x] Implement NPC facing logic.
- [x] Complete the health UI.
- [ ] Implement combat mechanics.
- [ ] Implement damage and health management.
- [ ] Implement NPC behavior and AI.
- [ ] Add game states and gameplay flow.
- [ ] Polish the game experience.

## 8. Important Development Rule

Always distinguish between:

- Features that already exist.
- Features currently being developed.
- Features that are only planned.

Never assume a planned feature has already been implemented.

Before starting a new task, inspect the relevant code and explain how the proposed implementation fits into the existing project architecture.
