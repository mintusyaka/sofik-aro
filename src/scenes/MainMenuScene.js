/**
 * MainMenuScene — START screen.
 * Layout matches example/START.png: jungle backdrop, big title plaque
 * with Aro peeking over, "ГРАТИ" and "ВИХІД" buttons at the bottom.
 */
class MainMenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MainMenuScene' });
    }

    create() {
        this._transitioning = false;
        const cfg = GameConfig;
        const w = cfg.width;
        const h = cfg.height;

        // Background
        this.add.image(w / 2, h / 2, 'background').setDisplaySize(w, h).setDepth(0);
        this.add.image(w / 2, h / 2 - 40, 'lightBack')
            .setAlpha(0.55).setDepth(0.5).setScale(1.4);

        // Foliage frame
        this.add.image(w / 2, -10, 'bushTop').setOrigin(0.5, 0).setDisplaySize(w, 240).setDepth(2);
        this.add.image(0, h, 'bushL').setOrigin(0, 1).setScale(0.95).setDepth(2);
        this.add.image(w, h, 'bushR').setOrigin(1, 1).setScale(0.95).setDepth(2);

        // Title plaque (name.png)
        const title = this.add.image(w / 2, h / 2 - 60, 'name').setOrigin(0.5).setDepth(3);
        const titleScale = Math.min(1100 / title.width, 1.1);
        title.setScale(titleScale);
        this.tweens.add({
            targets: title,
            scale: { from: titleScale, to: titleScale * 1.03 },
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });

        // Buttons row — bottom center
        const btnY = h - 220;
        this._makeButton(w / 2 - 220, btnY, 'btnPlay', () => this._goNext());
        this._makeButton(w / 2 + 220, btnY, 'btnExit', () => this._exit());

        // Small hint
        const isTouch = this.sys.game.device.input.touch && !this.sys.game.device.os.desktop;
        const hint = isTouch ? 'Натисни ГРАТИ' : 'Натисни ГРАТИ або Enter';
        this.add.text(w / 2, h - 80, hint, {
            fontFamily: 'Arial',
            fontSize: '28px',
            color: '#f6d590',
            stroke: '#000',
            strokeThickness: 4,
        }).setOrigin(0.5).setDepth(4);

        this.input.keyboard.on('keydown-ENTER', () => this._goNext());
        this.input.keyboard.on('keydown-SPACE', () => this._goNext());

        this.cameras.main.fadeIn(220, 0, 0, 0);
    }

    _makeButton(x, y, key, onClick) {
        const btn = this.add.image(x, y, key).setOrigin(0.5).setDepth(4);
        const baseScale = Math.min(320 / btn.width, 1);
        btn.setScale(baseScale);
        btn.setInteractive({ useHandCursor: true });
        btn.on('pointerover', () => this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 120 }));
        btn.on('pointerout',  () => this.tweens.add({ targets: btn, scale: baseScale,        duration: 120 }));
        btn.on('pointerdown', () => this.tweens.add({ targets: btn, scale: baseScale * 0.93, duration: 80 }));
        btn.on('pointerup',   () => { this.tweens.add({ targets: btn, scale: baseScale * 1.07, duration: 100 }); onClick(); });
        return btn;
    }

    _goNext() {
        if (this._transitioning) return;
        this._transitioning = true;
        this.cameras.main.fadeOut(220, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('HowToPlayScene'));
    }

    _exit() {
        this.cameras.main.flash(400, 0, 0, 0);
    }
}

window.MainMenuScene = MainMenuScene;
