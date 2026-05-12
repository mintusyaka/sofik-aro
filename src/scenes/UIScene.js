/**
 * UIScene — HUD overlay (score plaque + superpower bar).
 * Runs in parallel with GameScene; listens for hud:* events.
 */
class UIScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UIScene', active: false });
    }

    create() {
        const cfg = GameConfig;
        const w = cfg.width;
        const winScore = cfg.scoring.winScore;

        this.score = 0;

        // ---- top wooden plaque centered (score X / 300) ----
        const plaqueX = w / 2;
        const plaqueY = 110;
        this.plaque = this.add.image(plaqueX, plaqueY, 'uiTop')
            .setOrigin(0.5)
            .setDepth(cfg.depths.ui);
        const plaqueScale = Math.min(520 / this.plaque.width, 1.0);
        this.plaque.setScale(plaqueScale);

        this.scoreText = this.add.text(plaqueX, plaqueY - 14, '0/' + winScore, {
            fontFamily: 'Arial Black, Arial',
            fontSize: '54px',
            color: '#ffffff',
            stroke: '#3a2207',
            strokeThickness: 8,
            fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(cfg.depths.ui + 1);

        // ---- mini-progress under score ----
        const barW = 260;
        const barH = 22;
        const barX = plaqueX - barW / 2;
        const barY = plaqueY + 40;

        this.scoreBarBg = this.add.graphics().setDepth(cfg.depths.ui + 1);
        this.scoreBarBg.fillStyle(0x2a1810, 0.85);
        this.scoreBarBg.fillRoundedRect(barX - 2, barY - 2, barW + 4, barH + 4, 12);

        this.scoreBarFill = this.add.graphics().setDepth(cfg.depths.ui + 2);

        // tiny star icon
        this.add.image(barX - 18, barY + barH / 2, 'fruit_star')
            .setOrigin(0.5)
            .setScale(0.18)
            .setDepth(cfg.depths.ui + 2);

        this._scoreBarBounds = { x: barX, y: barY, w: barW, h: barH };
        this._drawScoreBar(0);

        // ---- superpower bar (hidden by default) ----
        this.superGroup = this.add.container(w / 2, 230).setDepth(cfg.depths.ui + 2).setVisible(false);

        const superLabel = this.add.text(0, -50, 'СУПЕР ШВИДКІСТЬ', {
            fontFamily: 'Arial Black, Arial',
            fontSize: '36px',
            color: '#ffd54a',
            stroke: '#000',
            strokeThickness: 6,
            fontStyle: 'bold',
        }).setOrigin(0.5);
        this.superGroup.add(superLabel);

        // Dark frame
        const superBarFrame = this.add.image(0, 0, 'uiPowerProgresBar')
            .setOrigin(0.5);
        this.superGroup.add(superBarFrame);
        this._superFrameWidth = superBarFrame.width;
        this._superFrameHeight = superBarFrame.height;

        // Use graphics for a clean shrinking fill bar (more reliable than crop)
        this.superFillGfx = this.add.graphics();
        this.superGroup.add(this.superFillGfx);

        this.superTimerText = this.add.text(0, 42, '5.0s', {
            fontFamily: 'Arial Black, Arial',
            fontSize: '26px',
            color: '#ffffff',
            stroke: '#000',
            strokeThickness: 5,
            fontStyle: 'bold',
        }).setOrigin(0.5);
        this.superGroup.add(this.superTimerText);

        // ---- pause button (top-right) ----
        const pauseBtn = this.add.circle(w - 80, 80, 38, 0x000000, 0.55).setDepth(cfg.depths.ui + 3);
        pauseBtn.setStrokeStyle(4, 0xffffff, 0.9);
        pauseBtn.setInteractive({ useHandCursor: true });
        this.pauseText = this.add.text(w - 80, 80, '⏸', {
            fontFamily: 'Arial',
            fontSize: '38px',
            color: '#ffffff',
        }).setOrigin(0.5).setDepth(cfg.depths.ui + 4);
        pauseBtn.on('pointerdown', () => this._togglePause());

        // ---- events from GameScene ----
        this.events.on('hud:reset', () => this._reset());
        this.events.on('hud:score', (score) => this._setScore(score));
        this.events.on('hud:super:start', () => this._showSuper());
        this.events.on('hud:super:end',   () => this._hideSuper());
        this.events.on('hud:super', (ratio, remainingMs) => this._updateSuper(ratio, remainingMs));

        // White border (consistent with GameScene)
        const border = this.add.graphics().setDepth(cfg.depths.uiBorder);
        border.lineStyle(4, GameConfig.colors.border, 1);
        border.strokeRect(2, 2, GameConfig.width - 4, GameConfig.height - 4);

        this._reset();
    }

    _reset() {
        this.score = 0;
        if (this.scoreText && this.scoreText.active) this.scoreText.setText('0/' + GameConfig.scoring.winScore);
        this._drawScoreBar(0);
        this._hideSuper();
        if (this.pauseText && this.pauseText.active) this.pauseText.setText('⏸');
    }

    _setScore(score) {
        this.score = score;
        const winScore = GameConfig.scoring.winScore;
        if (this.scoreText && this.scoreText.active) {
            this.scoreText.setText(Math.min(score, winScore) + '/' + winScore);
            // little bounce
            this.tweens.add({
                targets: this.scoreText,
                scale: { from: 1.15, to: 1 },
                duration: 220,
                ease: 'Back.easeOut',
            });
        }
        this._drawScoreBar(Math.min(1, score / winScore));
    }

    _drawScoreBar(ratio) {
        if (!this.scoreBarFill || !this.scoreBarFill.active) return;
        const b = this._scoreBarBounds;
        this.scoreBarFill.clear();
        this.scoreBarFill.fillStyle(0xffb84a, 1);
        this.scoreBarFill.fillRoundedRect(b.x, b.y, b.w * ratio, b.h, 10);
    }

    _showSuper() {
        this.superGroup.setVisible(true);
        this._updateSuper(1, GameConfig.superpower.durationMs);
    }

    _hideSuper() {
        this.superGroup.setVisible(false);
    }

    _updateSuper(ratio, remainingMs) {
        ratio = Phaser.Math.Clamp(ratio, 0, 1);
        // Inset so the fill sits inside the frame
        const inset = 14;
        const innerW = this._superFrameWidth - inset * 2;
        const innerH = this._superFrameHeight - inset * 2;
        const fillW = innerW * ratio;
        const lowThr = GameConfig.superpower.lowThreshold;
        const color = ratio < lowThr ? 0xe04030 : 0xf6a542;

        if (this.superFillGfx && this.superFillGfx.active) {
            this.superFillGfx.clear();
            if (fillW > 4) {
                this.superFillGfx.fillStyle(color, 1);
                // Anchored centre-left: container is centered, so x starts at -innerW/2
                this.superFillGfx.fillRoundedRect(-innerW / 2, -innerH / 2, fillW, innerH, Math.min(innerH / 2, 16));
            }
        }
        const secs = Math.max(0, remainingMs / 1000).toFixed(1);
        if (this.superTimerText && this.superTimerText.active) {
            this.superTimerText.setText(secs + 's');
        }
    }

    _togglePause() {
        const gamePlugin = this.scene.get('GameScene').scene;
        const bgm = this.sound.get('snd_music');
        if (gamePlugin.isPaused()) {
            gamePlugin.resume();
            if (this.pauseText) this.pauseText.setText('⏸');
            if (bgm && !bgm.isPlaying) bgm.resume();
        } else if (this.scene.manager.isActive('GameScene')) {
            gamePlugin.pause();
            if (this.pauseText) this.pauseText.setText('▶');
            if (bgm && bgm.isPlaying) bgm.pause();
        }
    }
}

window.UIScene = UIScene;
