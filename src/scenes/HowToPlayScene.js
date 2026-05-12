/**
 * HowToPlayScene — instruction screen.
 * Layout matches example/HOWtoPLAY.png: jungle backdrop with the
 * "ЯК ГРАТИ" wooden card and a single "ГРАТИ" button at the bottom.
 */
class HowToPlayScene extends Phaser.Scene {
    constructor() {
        super({ key: 'HowToPlayScene' });
    }

    create() {
        this._transitioning = false;
        const cfg = GameConfig;
        const w = cfg.width;
        const h = cfg.height;

        // Backdrop
        this.add.image(w / 2, h / 2, 'background').setDisplaySize(w, h).setDepth(0);
        this.add.image(w / 2, h / 2, 'lightBack').setAlpha(0.45).setDepth(0.5).setScale(1.3);

        // Foliage frame
        this.add.image(w / 2, -10, 'bushTop').setOrigin(0.5, 0).setDisplaySize(w, 220).setDepth(2);
        this.add.image(0, h, 'bushL').setOrigin(0, 1).setScale(0.85).setDepth(2);
        this.add.image(w, h, 'bushR').setOrigin(1, 1).setScale(0.85).setDepth(2);

        // The "ЯК ГРАТИ" card — uses the prebuilt HOWtoPLAY.png art
        const card = this.add.image(w / 2, h / 2 - 30, 'howToPlay').setOrigin(0.5).setDepth(3);
        const cardScale = Math.min(820 / card.width, 820 / card.height);
        card.setScale(cardScale * 0.95);
        // Gentle bob
        this.tweens.add({
            targets: card,
            y: card.y + 10,
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        // Play button
        const playBtn = this._makeButton(w / 2, h - 170, 'btnPlay', () => this._startGame());

        // Hint
        const isTouch = this.sys.game.device.input.touch && !this.sys.game.device.os.desktop;
        const hint = isTouch
            ? 'Тапай ліворуч/праворуч, щоб рухати Аро'
            : 'Стрілки ◄ ► або тап щоб рухати Аро';
        this.add.text(w / 2, h - 70, hint, {
            fontFamily: 'Arial',
            fontSize: '28px',
            color: '#f6d590',
            stroke: '#000',
            strokeThickness: 4,
        }).setOrigin(0.5).setDepth(4);

        this.input.keyboard.on('keydown-ENTER', () => this._startGame());
        this.input.keyboard.on('keydown-SPACE', () => this._startGame());

        this.cameras.main.fadeIn(220, 0, 0, 0);
    }

    _makeButton(x, y, key, onClick) {
        const btn = this.add.image(x, y, key).setOrigin(0.5).setDepth(4);
        const baseScale = Math.min(360 / btn.width, 1.1);
        btn.setScale(baseScale);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 120 }));
        btn.on('pointerout',  () => this.tweens.add({ targets: btn, scale: baseScale,        duration: 120 }));
        btn.on('pointerdown', () => this.tweens.add({ targets: btn, scale: baseScale * 0.93, duration: 80 }));
        btn.on('pointerup',   () => { this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 100 }); onClick(); });
        return btn;
    }

    _startGame() {
        if (this._transitioning) return;
        this._transitioning = true;
        this.cameras.main.fadeOut(220, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('GameScene');
            this.scene.launch('UIScene');
        });
    }
}

window.HowToPlayScene = HowToPlayScene;
