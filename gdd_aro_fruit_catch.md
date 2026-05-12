# Game Design Document: Aro's Fruit Catch (Phaser 3 Edition)

## 1. Overview
**Title:** Aro's Fruit Catch
**Genre:** 2D Arcade Catcher
**Engine:** Phaser 3 (HTML5/Canvas/WebGL)
**Core Loop:** The player controls "Aro" at the bottom of the screen, moving left and right to catch falling fruits for points, while avoiding bombs. Catching rare items grants a temporary "Super Speed" buff. The game gets progressively harder over time. The goal is to reach a target score to win the game.

## 2. Technical Specifications
*   **Resolution:** 1920x1080 (Logical resolution).
*   **Scaling Mode:** `Phaser.Scale.FIT` (Scale to fit window while maintaining aspect ratio, centered in the screen).
*   **Orientation:** Landscape.
*   **Physics Engine:** Arcade Physics (using overlap detection, no gravity required for the player, items fall via velocity or manual Y-updates).

## 3. Game Architecture (Phaser 3 Scenes)
The game should be structured using the following Phaser 3 Scenes:
1.  **`BootScene`:** Initializes the framework, loads minimum assets for the loading bar.
2.  **`PreloadScene`:** Loads all game assets (images, fonts). Displays a loading progress bar.
3.  **`MainMenuScene`:** Displays the title and start instructions. Waits for user input to start.
4.  **`GameScene`:** The core gameplay loop. Manages player, items, input, and difficulty scaling.
5.  **`UIScene`:** Runs in parallel with `GameScene`. Displays the HUD (Score, Superpower timer).
6.  **`GameOverScene`:** Displays win/loss message, final score, and restart prompt.

## 4. Visual Layers (Z-Index / Depth)
From back to front:
1.  **Background (Depth 0):** Sky graphic or Solid Color (`#1099bb`).
2.  **Background Foliage (Depth 1):** Decorative leaves at the top (`y: -15`).
3.  **Ground (Depth 2):** Solid brown rectangle (`#5d4037`), `40px` height at the bottom of the screen.
4.  **Falling Items & Bombs (Depth 3):** Spawns below foliage, falls towards ground.
5.  **Aro (Player) (Depth 4):** Stands on the ground.
6.  **Foreground Foliage (Depth 5):** Decorative leaves stretching across the top, overlapping falling items (`y: -10`, `height: 160`).
7.  **Indicators (Depth 6):** Exclamation marks / spawn warnings at the top of the screen.
8.  **UI & Screen Borders (Depth 10):** White `4px` border around the 1920x1080 game area, HUD, and text.

## 5. Entities & Mechanics

### 5.1 The Player (Aro)
*   **Position:** Anchored bottom-center (`0.5, 1.0`). Initially placed at `x: 960` (center), `y: 1040` (standing on top of the 40px ground).
*   **Visuals:** Scaled to `180px` width while maintaining aspect ratio.
*   **Movement:**
    *   **Controls:** Left/Right arrow keys, or touching/clicking the left/right halves of the screen.
    *   **Base Speed:** `800` pixels per second.
    *   **Clamping:** Cannot move past `x = player.width/2` and `x = 1920 - player.width/2`.
*   **Hitbox:** Dynamic width based on state. Height is `60%` of sprite height, positioned slightly below center.
    *   **Normal Mode Width:** `60%` of sprite width.
    *   **Super Speed Mode Width:** `150%` of sprite width (easier to catch items while fast).

### 5.2 Falling Items
Items spawn at the top and fall straight down.
*   **Spawn X Position:** Random value between `100` and `1820` (`1920 - 100`).
*   **Spawn Indicator:** Before an item spawns, an indicator appears at the target X position for `0.8` seconds.
*   **Indicator Types:**
    *   Normal Indicator: Used for standard items and bombs.
    *   Rare/Gold Indicator: Used for Rare items (Guava).
*   **Item Types & Scoring:**
    *   🍎 **Apple:** 10 points (Standard).
    *   🍌 **Banana:** 10 points (Standard).
    *   🍊 **Orange:** 10 points (Standard).
    *   💣 **Bomb:** -5 points (Standard, Bad).
    *   🍈 **Guava:** 50 points (Rare). Activates Superpower.
*   **Spawn Probabilities:**
    *   `90%` chance to spawn a Standard item (Apple, Banana, Orange, Bomb picked randomly).
    *   `10%` chance to spawn a Rare item (Guava).

### 5.3 Superpower Mode
Triggered by catching a **Guava**.
*   **Duration:** `5.0` seconds.
*   **Effects on Player:**
    *   Speed multiplied by `2.5` (`2000` pixels per second).
    *   Sprite tinted Gold (`0xFFFF00`).
    *   Hitbox width expanded.
    *   **Visual Effect:** Leaves a fading "Ghost Trail" when moving. Every few frames, a semi-transparent copy of Aro is created at the current position and fades out over a short duration.
*   **Effects on UI:** Triggers the Superpower HUD component.

### 5.4 Game Loop & Difficulty Scaling
*   **Base Spawn Interval:** `0.6` seconds between item indicators.
*   **Base Fall Speed:** `1200` pixels per second.
*   **Difficulty Escalation:** Every `30` seconds of gameplay, the difficulty increases:
    *   **Spawn Interval** multiplies by `0.9` (minimum cap: `0.4` seconds).
    *   **Fall Speed** multiplies by `1.1` (maximum cap: `2000` pixels per second).
*   **Win Condition:** If the player reaches or exceeds `300` points, the game pauses and the Win Screen is displayed.

## 6. UI & Menus

### 6.1 Main Menu (`MainMenuScene`)
*   **Background:** Semi-transparent black overlay (`alpha: 0.7`).
*   **Title:** "Aro's Fruit Catch", 80px Arial, White, Bold, Drop shadow.
*   **Instructions:**
    *   Desktop: "Use Left/Right Arrows to move\nPress Enter or Click to Start"
    *   Mobile: "Tap Left/Right side to move\nTap to Start"
*   **Action:** Clicking the screen or pressing Enter launches `GameScene`.

### 6.2 HUD (`UIScene`)
*   **Score Text:** Top-left (`x: 20, y: 20`), 36px Arial, White, Bold, Drop shadow. Formatted as `Score: X`.
*   **Superpower Bar:** Centered at the top. Initially hidden, becomes visible when a Guava is caught.
    *   **Title:** "СУПЕР ШВИДКІСТЬ" (Gold, 28px).
    *   **Progress Bar:** 300px wide. Decreases from right to left over 5 seconds. Turns from Green to Red when `< 30%` time remains.
    *   **Timer Text:** "5.0s left", updating dynamically.

### 6.3 Game Over / Win Screen (`GameOverScene`)
*   **Background:** Semi-transparent black overlay (`alpha: 0.8`).
*   **Message Text:**
    *   If Win (Score >= 300): "Вітаємо! Ви отримали значок \"Сила швидкості\"" (Green color, 60px).
    *   If standard Game Over (currently not triggered by mechanics unless health is added, but should be supported): "GAME OVER" (Red color, 80px).
*   **Score Text:** "Final Score: X" (White, 60px).
*   **Restart Instruction:** "Tap or Press Enter to Play Again".
*   **Action:** Clicking or pressing Enter resets variables and restarts the game from `MainMenuScene`.

## 7. Development Guidelines for Agent Implementation
1.  **Phaser 3 Specifics:** Do NOT use PixiJS components. Use Phaser's `this.add.image()`, `this.add.sprite()`, `this.physics.add.group()`, etc.
2.  **Asset Loading:** Assume assets (Aro, fruits, bombs, indicators, foliage) will be provided via standard image files in a `public/assets/` directory. Use a `config.js` to store paths, colors, and tuning variables so they can be easily modified.
3.  **Input Handling:** Use `this.input.keyboard.createCursorKeys()` for desktop and `this.input.on('pointerdown')` / `pointer.x` relative to `sys.canvas.width/2` for mobile taps.
4.  **Collision:** Use Arcade Physics `overlap` between the Aro sprite and the Items group. Since Aro's hitbox is dynamic, use `player.body.setSize()` when transitioning in and out of Superpower mode.
5.  **Ghost Trail:** Can be efficiently implemented using a Phaser `Time.addEvent` that spawns a sprite at Aro's position and uses a `Tween` to fade `alpha` to 0, or by using a `Phaser.GameObjects.Particles.ParticleEmitter` attached to Aro while in super speed.
