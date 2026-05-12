/**
 * GameOverScene — shown when the player wins (score >= 300) or loses.
 * "Повторити" restarts the gameplay, "Вихід" returns to the main menu.
 */
class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    init(data) {
        this.win = data && data.win === true;
        this.score = (data && data.score) || 0;
        this._transitioning = false;
    }

    create() {
        const cfg = GameConfig;
        const w = cfg.width;
        const h = cfg.height;

        this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.7)
            .setDepth(cfg.depths.overlay);

        if (this.win) {
            this.sound.play('snd_victory', { volume: 0.8 });
            this._buildWinScreen();
        } else {
            this._buildLoseScreen();
        }

        const finalY = this.win ? h - 320 : h / 2 + 80;
        this.add.text(w / 2, finalY, 'Рахунок: ' + this.score, {
            fontFamily: 'Arial Black, Arial',
            fontSize: '54px', color: '#ffffff',
            stroke: '#000', strokeThickness: 6, fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(cfg.depths.overlay + 2);

        const btnY = h - 160;
        this._makeButton(w / 2 - 200, btnY, 'btnReplay', () => this._restart());
        this._makeButton(w / 2 + 200, btnY, 'btnExit',   () => this._toMenu());

        this.add.text(w / 2, h - 60, 'Тап або Enter — грати знову', {
            fontFamily: 'Arial', fontSize: '26px',
            color: '#f6d590', stroke: '#000', strokeThickness: 4,
        }).setOrigin(0.5).setDepth(cfg.depths.overlay + 2);

        this.input.keyboard.on('keydown-ENTER', () => this._restart());
        this.input.keyboard.on('keydown-SPACE', () => this._restart());

        this.cameras.main.fadeIn(220, 0, 0, 0);
    }

    _buildWinScreen() {
        const cfg = GameConfig;
        const w = cfg.width, h = cfg.height;
        const reward = this.add.image(w / 2, h / 2 - 60, 'reward')
            .setOrigin(0.5).setDepth(cfg.depths.overlay + 1);
        const scale = Math.min(700 / reward.width, 700 / reward.height);
        reward.setScale(scale * 0.3);
        this.tweens.add({
            targets: reward, scale: { from: 0, to: scale },
            duration: 600, ease: 'Back.easeOut',
        });
        this.tweens.add({
            targets: reward, scale: { from: scale, to: scale * 1.04 },
            duration: 1100, yoyo: true, repeat: -1,
            ease: 'Sine.easeInOut', delay: 700,
        });
    }

    _buildLoseScreen() {
        const cfg = GameConfig;
        this.add.text(cfg.width / 2, cfg.height / 2 - 40, 'GAME OVER', {
            fontFamily: 'Arial Black, Arial', fontSize: '120px',
            color: cfg.colors.loss, stroke: '#000',
            strokeThickness: 10, fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(cfg.depths.overlay + 2);
    }

    _makeButton(x, y, key, onClick) {
        const btn = this.add.image(x, y, key).setOrigin(0.5).setDepth(GameConfig.depths.overlay + 3);
        const baseScale = Math.min(300 / btn.width, 1);
        btn.setScale(baseScale);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 120 }));
        btn.on('pointerout',  () => this.tweens.add({ targets: btn, scale: baseScale,        duration: 120 }));
        btn.on('pointerdown', () => this.tweens.add({ targets: btn, scale: baseScale * 0.93, duration: 80 }));
        btn.on('pointerup',   () => {
            this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 100 });
            onClick();
        });
        return btn;
    }

    /**
     * Restart gameplay. SceneManager.start() correctly handles a paused
     * target scene — it calls shutdown() then start() (init→preload→create).
     * We just need to ensure UIScene is stopped and re-launched after.
     * Stopping the source (GameOverScene) happens automatically when we
     * call scene.start() pointing at a different key.
     */
    _restart() {
        if (this._transitioning) return;
        this._transitioning = true;
        // Stop the parallel UI scene first; SceneManager.start will then
        // shutdown the (paused) GameScene and run create() fresh.
        this.scene.stop('UIScene');
        this.scene.start('GameScene');
        // Launch the HUD over the new GameScene
        this.scene.launch('UIScene');
    }

    _toMenu() {
        if (this._transitioning) return;
        this._transitioning = true;
        this.scene.stop('UIScene');
        // Also stop the paused GameScene so it doesn't linger
        if (this.scene.isPaused('GameScene')) this.scene.resume('GameScene');
        this.scene.stop('GameScene');
        this.scene.start('MainMenuScene');
    }
}

window.GameOverScene = GameOverScene;
