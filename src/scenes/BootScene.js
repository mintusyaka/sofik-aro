/**
 * BootScene — bootstraps the Phaser framework and loads just enough
 * to display a stylish progress bar in PreloadScene.
 */
class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        // Only the splash logo is needed for the loading screen
        const p = GameConfig.asset_paths.path;
        this.load.image('name', p + GameConfig.asset_paths.name);
        this.load.image('background', p + GameConfig.asset_paths.background);
    }

    create() {
        // Hide the HTML fallback "Завантаження…" text now that Phaser owns the screen
        const fallback = document.getElementById('loading-fallback');
        if (fallback) fallback.style.display = 'none';

        this.scene.start('PreloadScene');
    }
}

window.BootScene = BootScene;
