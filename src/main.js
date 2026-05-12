/**
 * main.js — Phaser 3 entry point.
 * Boots the game with Phaser.Scale.FIT so it works on every device.
 */
(function () {
    const cfg = window.GameConfig;

    const config = {
        type: Phaser.AUTO,
        parent: 'game-container',
        backgroundColor: '#1f2d18',
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
            width: cfg.width,
            height: cfg.height,
        },
        physics: {
            default: 'arcade',
            arcade: {
                gravity: { y: 0 },
                debug: false,
                fps: 60,
            },
        },
        fps: {
            target: 60,
            min: 30,
            forceSetTimeOut: false,
        },
        render: {
            antialias: true,
            roundPixels: true,
            pixelArt: false,
            powerPreference: 'high-performance',
            transparent: false,
            clearBeforeRender: true,
            mipmapFilter: 'LINEAR',
        },
        input: {
            activePointers: 3,
            smoothFactor: 0,
        },
        disableContextMenu: true,
        autoFocus: true,
        scene: [
            window.BootScene,
            window.PreloadScene,
            window.MainMenuScene,
            window.HowToPlayScene,
            window.GameScene,
            window.UIScene,
            window.GameOverScene,
        ],
    };

    const game = new Phaser.Game(config);

    // Pause when tab is hidden to save battery & CPU
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            if (game.scene.isActive('GameScene')) game.scene.pause('GameScene');
        } else {
            if (game.scene.isPaused('GameScene')) game.scene.resume('GameScene');
        }
    });

    // Prevent context menu / long-press menu
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.__aroGame = game;
})();
