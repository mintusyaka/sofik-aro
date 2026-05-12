/**
 * PreloadScene — loads every game asset and shows a wooden-themed progress bar.
 */
class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
        const cfg = GameConfig;
        const p = cfg.asset_paths.path;

        // Backdrop
        this.add.image(cfg.width / 2, cfg.height / 2, 'background')
            .setDisplaySize(cfg.width, cfg.height)
            .setDepth(0);

        // Dark veil so the progress bar is readable
        this.add.rectangle(cfg.width / 2, cfg.height / 2, cfg.width, cfg.height, 0x000000, 0.4).setDepth(1);

        // Title logo
        this.add.image(cfg.width / 2, cfg.height / 2 - 200, 'name')
            .setOrigin(0.5)
            .setScale(0.8)
            .setDepth(2);

        // Progress bar shell
        const barWidth = 700;
        const barHeight = 56;
        const barX = cfg.width / 2 - barWidth / 2;
        const barY = cfg.height / 2 + 80;

        const shell = this.add.graphics().setDepth(2);
        shell.lineStyle(6, 0xf6d590, 1);
        shell.fillStyle(0x2a1810, 0.85);
        shell.fillRoundedRect(barX, barY, barWidth, barHeight, 20);
        shell.strokeRoundedRect(barX, barY, barWidth, barHeight, 20);

        const fill = this.add.graphics().setDepth(3);

        const percentText = this.add.text(cfg.width / 2, barY + barHeight + 50, '0%', {
            fontFamily: 'Arial',
            fontSize: '32px',
            color: '#f6d590',
            stroke: '#1a0d05',
            strokeThickness: 4,
            fontStyle: 'bold',
        }).setOrigin(0.5).setDepth(3);

        this.load.on('progress', (value) => {
            if (fill && fill.active) {
                fill.clear();
                fill.fillStyle(0xf6a542, 1);
                fill.fillRoundedRect(barX + 6, barY + 6, (barWidth - 12) * value, barHeight - 12, 16);
            }
            if (percentText && percentText.active) {
                percentText.setText(Math.round(value * 100) + '%');
            }
        });

        // ---- Load every asset
        this.load.image('aroBlur', p + cfg.asset_paths.aroBlur);
        cfg.asset_paths.aro.forEach((file, i) => {
            this.load.image('aro' + (i + 1), p + file);
        });

        this.load.image('bushTop',  p + cfg.asset_paths.bushTop);
        this.load.image('bushL',    p + cfg.asset_paths.bushL);
        this.load.image('bushR',    p + cfg.asset_paths.bushR);
        this.load.image('light',    p + cfg.asset_paths.light);
        this.load.image('lightBack',p + cfg.asset_paths.lightBack);
        this.load.image('shadow',   p + cfg.asset_paths.shadow);

        this.load.image('howToPlay', p + cfg.asset_paths.howToPlay);
        this.load.image('reward',    p + cfg.asset_paths.reward);
        this.load.image('uiTop',     p + cfg.asset_paths.uiTop);
        this.load.image('uiProgresPl', p + cfg.asset_paths.uiProgresPl);
        this.load.image('uiPowerProgres', p + cfg.asset_paths.uiPowerProgres);
        this.load.image('uiPowerProgresBar', p + cfg.asset_paths.uiPowerProgresBar);
        this.load.image('btnPlay',   p + cfg.asset_paths.buttonPlay);
        this.load.image('btnExit',   p + cfg.asset_paths.buttonExit);
        this.load.image('btnReplay', p + cfg.asset_paths.buttonReplay);

        // Fruit items
        this.load.image('fruit_apple',  p + cfg.asset_paths.fruits.apple);
        this.load.image('fruit_banana', p + cfg.asset_paths.fruits.banana);
        this.load.image('fruit_orange', p + cfg.asset_paths.fruits.orange);
        this.load.image('fruit_plum',   p + cfg.asset_paths.fruits.plum);
        this.load.image('fruit_bomb1',  p + cfg.asset_paths.fruits.bomb1);
        this.load.image('fruit_bomb2',  p + cfg.asset_paths.fruits.bomb2);
        this.load.image('fruit_star',   p + cfg.asset_paths.fruits.star);

        // Audio
        const ap = cfg.asset_paths.audio_path;
        if (ap && cfg.asset_paths.audio) {
            this.load.audio('snd_collect', ap + cfg.asset_paths.audio.collect);
            this.load.audio('snd_bomb',    ap + cfg.asset_paths.audio.bomb);
            this.load.audio('snd_music',   ap + cfg.asset_paths.audio.music);
            this.load.audio('snd_super',   ap + cfg.asset_paths.audio.superpower);
            this.load.audio('snd_victory', ap + cfg.asset_paths.audio.victory);
        }
    }

    create() {
        this.time.delayedCall(200, () => this.scene.start('MainMenuScene'));
    }
}

window.PreloadScene = PreloadScene;
