/**
 * GameScene — the gameplay loop.
 * Spawns falling fruits / bombs / stars, handles player movement,
 * superpower mode, ghost trail, and difficulty escalation.
 *
 * Optimized: object-pools items, ghosts, and burst particles so we
 * don't allocate+GC GameObjects every frame. HUD updates are
 * throttled to 10 Hz so the renderer isn't reflowing text 60×/s.
 */
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        const cfg = GameConfig;
        const w = cfg.width;
        const h = cfg.height;

        // ---------- state ----------
        this.score = 0;
        this.spawnInterval = cfg.spawn.baseInterval;
        this.fallSpeed = cfg.items.baseFallSpeed;
        this.elapsedSec = 0;
        this.lastEscalation = 0;
        this.superActive = false;
        this.superUntil = 0;
        this.gameEnded = false;
        this.lastGhostMs = 0;
        this.lastHudMs = 0;
        this.lastDir = 0;

        // ---------- world layers ----------
        this.add.image(w / 2, h / 2, 'background').setDisplaySize(w, h).setDepth(cfg.depths.background);
        this.light = this.add.image(w / 2, 0, 'lightBack')
            .setOrigin(0.5, 0).setAlpha(0.45).setDepth(cfg.depths.light);
        this.light.setDisplaySize(w, h * 0.7);

        // Ground band
        this.add.rectangle(w / 2, h - 20, w, 40, cfg.colors.ground).setDepth(cfg.depths.ground);

        // Foliage
        this.add.image(w / 2, -15, 'bushTop').setOrigin(0.5, 0).setDisplaySize(w, 200).setDepth(cfg.depths.bushBack);
        this.add.image(0, h, 'bushL').setOrigin(0, 1).setScale(0.65).setDepth(cfg.depths.bushFront);
        this.add.image(w, h, 'bushR').setOrigin(1, 1).setScale(0.65).setDepth(cfg.depths.bushFront);
        // Foreground foliage strip
        this.add.image(w / 2, -10, 'bushTop')
            .setOrigin(0.5, 0).setDisplaySize(w, 160).setAlpha(0.85)
            .setDepth(cfg.depths.bushFront);

        // Shadow
        this.playerShadow = this.add.image(cfg.player.startX, h - 30, 'shadow')
            .setOrigin(0.5).setAlpha(0.55).setDepth(cfg.depths.ground + 0.1)
            .setScale(0.9, 0.7);

        // Player
        this.player = this.physics.add.sprite(cfg.player.startX, cfg.player.startY, 'aro1');
        this.player.setOrigin(0.5, 1.0);
        const aroScale = cfg.player.targetWidth / this.player.width;
        this.player.setScale(aroScale);
        this.player.setDepth(cfg.depths.player);
        this.player.body.allowGravity = false;
        this.player.body.setImmovable(true);
        this.playerScaleBase = aroScale;
        this._refreshHitbox();

        // Idle bobbing
        this.tweens.add({
            targets: this.player,
            scaleX: aroScale * 1.03,
            scaleY: aroScale * 0.97,
            duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });

        // Pools
        this._buildItemPool();
        this._buildGhostPool();
        this._buildBurstPool();

        // Overlap
        this.physics.add.overlap(this.player, this.itemsGroup, this.onCatch, null, this);

        // Input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.touchActive = false;
        this.touchX = 0;
        this.input.on('pointerdown', (p) => { this.touchActive = true; this.touchX = p.x; });
        this.input.on('pointermove', (p) => { if (p.isDown) { this.touchActive = true; this.touchX = p.x; } });
        this.input.on('pointerup',   () => { this.touchActive = false; });

        // White border
        const border = this.add.graphics().setDepth(cfg.depths.uiBorder);
        border.lineStyle(4, cfg.colors.border, 1);
        border.strokeRect(2, 2, w - 4, h - 4);

        // HUD
        const ui = this.scene.get('UIScene');
        ui.events.emit('hud:reset');
        this.events.on('shutdown', () => ui.events.emit('hud:reset'));

        // Walk Animation: handled robustly via manual frame switching in update()

        // Music
        if (!this.sound.get('snd_music')) {
            this.sound.add('snd_music', { loop: true, volume: 0.4 }).play();
        } else if (!this.sound.get('snd_music').isPlaying) {
            this.sound.get('snd_music').play();
        }

        // Spawner + escalation + cull timer
        this._scheduleNextSpawn();
        this.time.addEvent({ delay: 200, loop: true, callback: () => this._cullItems() });
        this.time.addEvent({
            delay: 1000, loop: true,
            callback: () => {
                if (this.gameEnded) return;
                this.elapsedSec += 1;
                this._maybeEscalate();
            },
        });

        this.cameras.main.fadeIn(220, 0, 0, 0);
    }

    // ===========================================================
    // Pools
    // ===========================================================

    _buildItemPool() {
        // 48 is well above peak concurrent items at max difficulty
        this.itemsGroup = this.physics.add.group({
            maxSize: 48,
            allowGravity: false,
            enable: false,
        });
    }

    _buildGhostPool() {
        this.ghostPool = [];
        for (let i = 0; i < 12; i++) {
            const g = this.add.image(-9999, -9999, 'aroBlur')
                .setOrigin(0.5, 1.0).setDepth(GameConfig.depths.ghost)
                .setActive(false).setVisible(false).setScale(this.playerScaleBase);
            this.ghostPool.push(g);
        }
        this.ghostIdx = 0;
    }

    _buildBurstPool() {
        this.burstPool = [];
        for (let i = 0; i < 36; i++) {
            const c = this.add.circle(-9999, -9999, 6, 0xffffff, 1)
                .setDepth(GameConfig.depths.items + 0.1)
                .setActive(false).setVisible(false);
            this.burstPool.push(c);
        }
        this.burstIdx = 0;
    }

    // ===========================================================
    // Update
    // ===========================================================

    update(time, delta) {
        if (this.gameEnded) return;

        let dir = 0;
        if (this.cursors.left.isDown)  dir = -1;
        else if (this.cursors.right.isDown) dir = +1;

        if (dir === 0 && this.touchActive) {
            const half = GameConfig.width / 2;
            if (this.touchX < half - 60) dir = -1;
            else if (this.touchX > half + 60) dir = +1;
        }

        const speedBase = GameConfig.player.baseSpeed;
        const speed = this.superActive ? speedBase * GameConfig.player.superMultiplier : speedBase;
        const dx = dir * speed * (delta * 0.001);

        if (dx !== 0) {
            this.player.x += dx;
            const halfP = this.player.displayWidth * 0.5;
            const w = GameConfig.width;
            if (this.player.x < halfP) this.player.x = halfP;
            else if (this.player.x > w - halfP) this.player.x = w - halfP;
            this.playerShadow.x = this.player.x;
            if (dir !== this.lastDir) {
                this.player.setFlipX(dir < 0);
                this.lastDir = dir;
            }
            // Simple robust frame animation using elapsed time
            const frameIdx = Math.floor(time / 80) % 5 + 1;
            this.player.setTexture('aro' + frameIdx);
        } else {
            this.player.setTexture('aro1');
        }

        if (this.superActive) {
            if (time - this.lastGhostMs > GameConfig.player.ghostInterval) {
                this.lastGhostMs = time;
                this._spawnGhost();
            }
            if (time >= this.superUntil) {
                this._endSuperpower();
            } else if (time - this.lastHudMs > 100) {
                this.lastHudMs = time;
                const remaining = this.superUntil - time;
                this.scene.get('UIScene').events.emit(
                    'hud:super', remaining / GameConfig.superpower.durationMs, remaining
                );
            }
        }
    }

    _refreshHitbox() {
        const cfg = GameConfig.player;
        const wf = this.superActive ? cfg.hitboxSuperFactor : cfg.hitboxNormalFactor;
        const w = this.player.width * wf;
        const h = this.player.height * cfg.hitboxHeightFactor;
        this.player.body.setSize(w, h, false);
        this.player.body.setOffset(
            (this.player.width - w) / 2,
            this.player.height - h - this.player.height * 0.05
        );
    }

    // ===========================================================
    // Spawning
    // ===========================================================

    _scheduleNextSpawn() {
        if (this.gameEnded) return;
        this.time.delayedCall(this.spawnInterval, () => {
            this._spawnIndicator();
            this._scheduleNextSpawn();
        });
    }

    _spawnIndicator() {
        if (this.gameEnded) return;
        const cfg = GameConfig;
        const x = Phaser.Math.Between(cfg.items.minX, cfg.items.maxX);
        const isRare = Math.random() < cfg.spawn.rareChance;

        let key, type, points;
        if (isRare) {
            key = 'fruit_star'; type = 'star'; points = cfg.scoring.star;
        } else if (Math.random() < 0.18) {
            key = Math.random() < 0.5 ? 'fruit_bomb1' : 'fruit_bomb2';
            type = 'bomb'; points = cfg.scoring.bomb;
        } else {
            const fruits = ['fruit_apple', 'fruit_banana', 'fruit_orange', 'fruit_plum'];
            key = fruits[(Math.random() * fruits.length) | 0];
            type = 'fruit'; points = cfg.scoring.fruit;
        }

        const indColor = isRare ? 0xffd54a : 0xff5252;
        const ind = this.add.container(x, 60).setDepth(cfg.depths.indicator);
        const tri = this.add.graphics();
        tri.fillStyle(indColor, 1);
        tri.lineStyle(4, 0x000000, 0.55);
        tri.beginPath();
        tri.moveTo(-22, -18); tri.lineTo(22, -18); tri.lineTo(0, 24);
        tri.closePath(); tri.fillPath(); tri.strokePath();
        ind.add(tri);
        const t = this.add.text(0, -26, '!', {
            fontFamily: 'Arial Black, Arial', fontSize: '40px',
            color: '#ffffff', stroke: '#000', strokeThickness: 4, fontStyle: 'bold',
        }).setOrigin(0.5);
        ind.add(t);

        this.tweens.add({
            targets: ind, scale: { from: 0.85, to: 1.15 },
            duration: 250, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
        });

        this.time.delayedCall(cfg.items.warningDuration, () => {
            ind.destroy();
            if (!this.gameEnded) this._dropItem(x, key, type, points);
        });
    }

    _dropItem(x, key, type, points) {
        const cfg = GameConfig;
        let item = this.itemsGroup.getFirstDead(false);
        if (!item) {
            // Pool isn't full yet — create() may still return null if the
            // group already hit maxSize (e.g. a backlog of live items).
            // We must guard, otherwise downstream setScale() would crash
            // and leave a frameless sprite in the display list.
            item = this.itemsGroup.create(x, -80, key);
            if (!item) return; // pool full, drop this spawn silently
        } else {
            item.setTexture(key);
            item.setPosition(x, -80);
            item.setActive(true).setVisible(true);
            this.physics.world.enable(item);
        }
        const scale = cfg.items.displaySize / Math.max(item.width, item.height);
        item.setScale(scale);
        item.setDepth(cfg.depths.items);
        item.setRotation(0);
        item.body.allowGravity = false;
        item.body.enable = true;

        const fall = type === 'bomb' ? this.fallSpeed * cfg.items.bombFallScale : this.fallSpeed;
        item.body.setVelocityY(fall);
        item.body.setVelocityX(0);
        item.body.setAngularVelocity(Phaser.Math.Between(-120, 120));

        const bodySize = item.width * 0.6;
        item.body.setCircle(bodySize / 2, (item.width - bodySize) / 2, (item.height - bodySize) / 2);

        item._aroType = type;
        item._aroPoints = points;
    }

    _cullItems() {
        const limit = GameConfig.height + 80;
        const children = this.itemsGroup.getChildren();
        for (let i = 0; i < children.length; i++) {
            const it = children[i];
            if (it.active && it.y > limit) this._recycleItem(it);
        }
    }

    _recycleItem(item) {
        item.body.enable = false;
        item.setActive(false).setVisible(false);
        item.setPosition(-9999, -9999);
    }

    // ===========================================================
    // Collisions
    // ===========================================================

    onCatch(player, item) {
        if (!item.active) return;
        const type = item._aroType;
        const points = item._aroPoints;

        this.score = Math.max(0, this.score + points);
        this.scene.get('UIScene').events.emit('hud:score', this.score);

        this._burstFx(item.x, item.y, type);
        this._recycleItem(item);

        if (type === 'star') {
            this.sound.play('snd_super', { volume: 0.8 });
            this._startSuperpower();
        } else if (type === 'bomb') {
            this.sound.play('snd_bomb', { volume: 0.8 });
            this.cameras.main.shake(140, 0.006);
            this.cameras.main.flash(90, 255, 80, 80);
        } else {
            this.sound.play('snd_collect', { volume: 0.6 });
        }

        if (this.score >= GameConfig.scoring.winScore && !this.gameEnded) {
            this._win();
        }
    }

    _burstFx(x, y, type) {
        const color = type === 'bomb' ? 0xff6b6b
                    : type === 'star' ? 0xffe066 : 0x9fffc9;
        for (let i = 0; i < 6; i++) {
            const p = this.burstPool[this.burstIdx];
            this.burstIdx = (this.burstIdx + 1) % this.burstPool.length;
            p.setPosition(x, y)
                .setRadius(Phaser.Math.Between(4, 9))
                .setFillStyle(color, 1)
                .setAlpha(1).setScale(1)
                .setActive(true).setVisible(true);
            const angle = (Math.PI * 2) * (i / 6) + Math.random() * 0.4;
            const dist = Phaser.Math.Between(50, 110);
            this.tweens.killTweensOf(p);
            this.tweens.add({
                targets: p,
                x: x + Math.cos(angle) * dist,
                y: y + Math.sin(angle) * dist,
                alpha: 0, scale: 0.2,
                duration: 380, ease: 'Cubic.easeOut',
                onComplete: () => { p.setActive(false).setVisible(false); },
            });
        }
    }

    // ===========================================================
    // Superpower
    // ===========================================================

    _startSuperpower() {
        const cfg = GameConfig;
        this.superActive = true;
        this.superUntil = this.time.now + cfg.superpower.durationMs;
        this.player.setTint(cfg.colors.superTint);
        this._refreshHitbox();
        this.scene.get('UIScene').events.emit('hud:super:start');
        this.tweens.add({
            targets: this.light, alpha: { from: 0.45, to: 0.85 },
            yoyo: true, duration: 250, repeat: 1,
        });
    }

    _endSuperpower() {
        this.superActive = false;
        this.player.clearTint();
        this._refreshHitbox();
        this.scene.get('UIScene').events.emit('hud:super:end');
    }

    _spawnGhost() {
        const g = this.ghostPool[this.ghostIdx];
        this.ghostIdx = (this.ghostIdx + 1) % this.ghostPool.length;
        this.tweens.killTweensOf(g);
        g.setPosition(this.player.x, this.player.y)
            .setActive(true).setVisible(true)
            .setAlpha(0.55).setScale(this.playerScaleBase)
            .setFlipX(this.player.flipX);
        this.tweens.add({
            targets: g,
            alpha: 0, scale: this.playerScaleBase * 1.1,
            duration: GameConfig.player.ghostFadeMs,
            onComplete: () => { g.setActive(false).setVisible(false); },
        });
    }

    // ===========================================================
    // Difficulty + ending
    // ===========================================================

    _maybeEscalate() {
        const cfg = GameConfig.spawn;
        if (this.elapsedSec > 0 && this.elapsedSec - this.lastEscalation >= cfg.escalateEveryMs / 1000) {
            this.lastEscalation = this.elapsedSec;
            this.spawnInterval = Math.max(cfg.minInterval, this.spawnInterval * cfg.intervalMultiplier);
            this.fallSpeed = Math.min(GameConfig.items.maxFallSpeed, this.fallSpeed * cfg.speedMultiplier);
        }
    }

    _win() {
        this.gameEnded = true;
        this.sound.stopAll();
        const children = this.itemsGroup.getChildren();
        for (let i = 0; i < children.length; i++) {
            const it = children[i];
            if (it.active && it.body) it.body.setVelocityY(0);
        }
        this.scene.pause();
        this.scene.launch('GameOverScene', { score: this.score, win: true });
    }
}

window.GameScene = GameScene;
