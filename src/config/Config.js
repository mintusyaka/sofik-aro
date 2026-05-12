/**
 * Centralised configuration for Aro's Fruit Catch.
 * All tunable numbers live here so designers can adjust gameplay
 * without touching engine code.
 */
const GameConfig = {
    // Logical resolution (Phaser handles scaling via Phaser.Scale.FIT)
    width: 1920,
    height: 1080,

    // Layer depths
    depths: {
        background: 0,
        light: 1,
        ground: 2,
        bushBack: 3,
        items: 5,
        player: 6,
        ghost: 5.5,
        bushFront: 7,
        indicator: 8,
        uiBorder: 10,
        ui: 11,
        overlay: 20,
    },

    colors: {
        sky: 0x1099bb,
        ground: 0x5d4037,
        border: 0xffffff,
        superTint: 0xffff00,
        barGreen: 0x6ec25e,
        barRed: 0xe04030,
        textShadow: '#000000',
        gold: '#f6d590',
        white: '#ffffff',
        win: '#7ed957',
        loss: '#ff5252',
    },

    asset_paths: {
        path: 'public/assets/',
        aro: ['ARO_1.png', 'ARO_2.png', 'ARO_3.png', 'ARO_4.png', 'ARO_5.png'],
        aroBlur: 'ARO_motionblur.png',
        background: 'BACK.png',
        bushTop: 'bush_top.png',
        bushL: 'bush_L.png',
        bushR: 'bush_R.png',
        light: 'light.png',
        lightBack: 'light_back.png',
        shadow: 'shadow.png',
        name: 'name.png',
        howToPlay: 'HOWtoPLAY.png',
        reward: 'REWARD.png',
        uiTop: 'ui_top.png',
        uiProgresPl: 'ui_progres_pl.png',
        uiPowerProgres: 'UI_power_progres.png',
        uiPowerProgresBar: 'UI_power_progresbar.png',
        buttonPlay: 'ui_button_PLAY.png',
        buttonExit: 'ui_button_EXIT.png',
        buttonReplay: 'ui_button_REPLAY.png',
        fruits: {
            apple: 'El_good1.png',     // grapefruit/citrus -> "apple-like" standard
            banana: 'El_good3.png',    // mango
            orange: 'El_good4.png',    // papaya
            plum:   'El_good2.png',    // purple plum (extra variety)
            bomb1:  'El_bad1.png',
            bomb2:  'El_bad2.png',
            star:   'El_good_boost.png',
        },
        audio_path: 'public/audio/',
        audio: {
            collect: 'collect_good.mp3',
            bomb: 'disgust.mp3',
            music: 'main.mp3',
            superpower: 'superpower.mp3',
            victory: 'victory.mp3',
        },
    },

    player: {
        startX: 960,
        startY: 1040,         // ground top (1080 - 40)
        baseSpeed: 800,
        superMultiplier: 2.5,
        targetWidth: 220,     // displayed sprite width
        hitboxNormalFactor: 0.6,
        hitboxSuperFactor: 1.5,
        hitboxHeightFactor: 0.6,
        ghostInterval: 60,    // ms between ghost snapshots while super
        ghostFadeMs: 350,
    },

    items: {
        // x spawn bounds (with 100px padding from sides)
        minX: 140,
        maxX: 1780,
        displaySize: 130,
        warningDuration: 800,  // ms
        baseFallSpeed: 1200,
        maxFallSpeed: 2000,
        bombFallScale: 1.05,
    },

    spawn: {
        baseInterval: 600,     // ms between indicators
        minInterval: 400,
        escalateEveryMs: 30000,
        intervalMultiplier: 0.9,
        speedMultiplier: 1.1,
        rareChance: 0.10,
    },

    scoring: {
        fruit: 10,
        bomb: -5,
        star: 50,
        winScore: 300,
    },

    superpower: {
        durationMs: 5000,
        lowThreshold: 0.3,
    },
};

// expose globally
window.GameConfig = GameConfig;
