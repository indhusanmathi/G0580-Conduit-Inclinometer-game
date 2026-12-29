const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const overlays = document.querySelectorAll(".overlay");
const mainMenu = document.getElementById("mainMenu");
const howToPlayPanel = document.getElementById("howToPlayPanel");
const levelSelectPanel = document.getElementById("levelSelectPanel");
const settingsPanel = document.getElementById("settingsPanel");
const exitPanel = document.getElementById("exitPanel");
const pausePanel = document.getElementById("pausePanel");
const levelCompletePanel = document.getElementById("levelCompletePanel");
const completeTitle = document.getElementById("completeTitle");
const completeScoreText = document.getElementById("completeScoreText");
const gameHud = document.getElementById("gameHud");

// HUD Elements
const hudLevelText = document.getElementById("hudLevelText");
const hudScore = document.getElementById("hudScore");
const hudLives = document.getElementById("hudLives");
const hudProgressFill = document.getElementById("hudProgressFill");
const hudProgressText = document.getElementById("hudProgressText");
const hudCheckpoint = document.getElementById("hudCheckpoint");
const balanceIndicator = document.getElementById("balanceIndicator");
const balanceAngleText = document.getElementById("balanceAngleText");

// Game State
let gameState = "menu"; // "menu", "playing", "paused", "complete", "howToPlay", "levelSelect", "settings", "exit"
let currentLevel = 1;
let unlockedLevel = 1;
const completedLevels = new Set();
let levelCompletedFlag = false;
let lastTime = 0;
let cameraX = 0;

// Level Tracks: straight, slope, narrow, gap, switchback, curve
const LEVEL_TRACKS = {
    1: {
        length: 2100,
        theme: "neon",
        segments: [
            { type: "straight", x1: 60, y1: 380, x2: 420, y2: 380 },
            { type: "curve", x1: 420, y1: 380, cx: 600, cy: 300, x2: 780, y2: 340 },
            { type: "straight", x1: 780, y1: 340, x2: 1080, y2: 340 },
            { type: "curve", x1: 1080, y1: 340, cx: 1260, cy: 390, x2: 1440, y2: 350 },
            { type: "straight", x1: 1440, y1: 350, x2: 1740, y2: 350 },
            { type: "curve", x1: 1740, y1: 350, cx: 1880, cy: 320, x2: 2020, y2: 360 }
        ],
        movingPlatforms: [
            { x: 930, y: 340, width: 100, rangeX: 45, rangeY: 0, speed: 1.2, phase: 0, currentX: 930, currentY: 340 },
            { x: 1590, y: 350, width: 100, rangeX: 0, rangeY: 30, speed: 1.2, phase: 0.8, currentX: 1590, currentY: 350 }
        ],
        obstacles: [
            { x: 600, y: 295, radius: 13 },
            { x: 1260, y: 325, radius: 13 }
        ],
        collectibles: [
            { x: 300, y: 345, radius: 10, collected: false },
            { x: 600, y: 255, radius: 10, collected: false },
            { x: 930, y: 300, radius: 10, collected: false },
            { x: 1260, y: 285, radius: 10, collected: false },
            { x: 1590, y: 300, radius: 10, collected: false }
        ],
        checkpoint: { x: 1080, y: 340 },
        hints: [
            { x: 200, y: 270, text: "Neon Training Zone — Wide Safe Zones" },
            { x: 600, y: 215, text: "Smooth Curves & Simple Obstacles" },
            { x: 1080, y: 250, text: "Checkpoint Saved — Press SPACE to Stabilize" }
        ]
    },
    2: {
        length: 2600,
        segments: [
            { type: "straight", x1: 60, y1: 360, x2: 260, y2: 360 },
            { type: "slope", x1: 260, y1: 360, x2: 580, y2: 210 },
            { type: "narrow", x1: 580, y1: 210, x2: 860, y2: 210 },
            { type: "switchback", points: [{ x: 860, y: 210 }, { x: 1120, y: 210 }, { x: 980, y: 340 }, { x: 1260, y: 340 }] },
            { type: "gap", x1: 1260, y1: 340, x2: 1420, y2: 340 },
            { type: "slope", x1: 1420, y1: 340, x2: 1740, y2: 450 },
            { type: "switchback", points: [{ x: 1740, y: 450 }, { x: 1980, y: 450 }, { x: 1880, y: 290 }, { x: 2180, y: 290 }] },
            { type: "narrow", x1: 2180, y1: 290, x2: 2380, y2: 290 },
            { type: "straight", x1: 2380, y1: 290, x2: 2520, y2: 290 }
        ],
        movingPlatforms: [
            { x: 1340, y: 340, width: 84, rangeX: 50, rangeY: 0, speed: 2.0, phase: 0, currentX: 1340, currentY: 340 },
            { x: 2040, y: 370, width: 84, rangeX: 0, rangeY: 55, speed: 2.2, phase: 1.2, currentX: 2040, currentY: 370 }
        ],
        obstacles: [
            { x: 420, y: 265, radius: 15 },
            { x: 740, y: 175, radius: 15 },
            { x: 1580, y: 375, radius: 15 },
            { x: 2280, y: 255, radius: 15 }
        ],
        collectibles: [
            { x: 400, y: 240, radius: 10, collected: false },
            { x: 720, y: 175, radius: 10, collected: false },
            { x: 1100, y: 280, radius: 10, collected: false },
            { x: 1340, y: 300, radius: 10, collected: false },
            { x: 1880, y: 350, radius: 10, collected: false },
            { x: 2280, y: 250, radius: 10, collected: false }
        ],
        voltageSurges: [
            { x: 800, y1: 150, y2: 270, cycle: 3.6, phase: 0, state: "safe" },
            { x: 1620, y1: 310, y2: 440, cycle: 3.6, phase: 1.5, state: "safe" }
        ],
        checkpoint: { x: 1420, y: 340 }
    },
    3: {
        length: 2800,
        segments: [
            // Entry
            { type: "straight", x1: 60, y1: 340, x2: 320, y2: 340 },
            // Split-lane: Upper Conduit (high, narrow, fast)
            { type: "slope", x1: 320, y1: 340, x2: 560, y2: 220 },
            { type: "narrow", x1: 560, y1: 220, x2: 1120, y2: 220 },
            { type: "curve", x1: 1120, y1: 220, cx: 1420, cy: 170, x2: 1720, y2: 240 },
            { type: "slope", x1: 1720, y1: 240, x2: 1960, y2: 340 },
            // Split-lane: Lower Conduit (low, steep, moving platform)
            { type: "slope", x1: 320, y1: 340, x2: 560, y2: 450 },
            { type: "straight", x1: 560, y1: 450, x2: 960, y2: 450 },
            { type: "gap", x1: 960, y1: 450, x2: 1180, y2: 450 },
            { type: "straight", x1: 1180, y1: 450, x2: 1720, y2: 450 },
            { type: "slope", x1: 1720, y1: 450, x2: 1960, y2: 340 },
            // Rejoined final gauntlet
            { type: "switchback", points: [{ x: 1960, y: 340 }, { x: 2220, y: 340 }, { x: 2120, y: 420 }, { x: 2420, y: 420 }] },
            { type: "narrow", x1: 2420, y1: 420, x2: 2620, y2: 340 },
            { type: "straight", x1: 2620, y1: 340, x2: 2720, y2: 340 }
        ],
        movingPlatforms: [
            { x: 1070, y: 450, width: 90, rangeX: 65, rangeY: 0, speed: 2.1, phase: 0, currentX: 1070, currentY: 450 }
        ],
        relayPlatforms: [
            { x: 900, y: 335, width: 76, rangeY: 110, speed: 1.6, phase: 0, currentY: 335 },
            { x: 1520, y: 335, width: 76, rangeY: 110, speed: 1.6, phase: Math.PI, currentY: 335 }
        ],
        voltageSurges: [
            { x: 840, y1: 170, y2: 270, cycle: 3.4, phase: 0.4, state: "safe" },
            { x: 1460, y1: 390, y2: 490, cycle: 3.4, phase: 1.8, state: "safe" }
        ],
        obstacles: [
            { x: 1320, y: 195, radius: 14 },
            { x: 760, y: 415, radius: 15 },
            { x: 2260, y: 385, radius: 15 }
        ],
        collectibles: [
            { x: 700, y: 185, radius: 10, collected: false },
            { x: 1420, y: 165, radius: 10, collected: false },
            { x: 760, y: 415, radius: 10, collected: false },
            { x: 1070, y: 410, radius: 10, collected: false },
            { x: 1580, y: 415, radius: 10, collected: false },
            { x: 2520, y: 340, radius: 10, collected: false }
        ],
        checkpoint: { x: 1960, y: 340 }
    },
    4: {
        length: 3000,
        segments: [
            { type: "straight", x1: 60, y1: 380, x2: 320, y2: 380 },
            { type: "curve", x1: 320, y1: 380, cx: 520, cy: 220, x2: 740, y2: 350 },
            { type: "gap", x1: 740, y1: 350, x2: 870, y2: 350 },
            { type: "narrow", x1: 870, y1: 350, x2: 1160, y2: 350 },
            { type: "switchback", points: [{ x: 1160, y: 350 }, { x: 1420, y: 350 }, { x: 1320, y: 240 }, { x: 1640, y: 240 }] },
            { type: "slope", x1: 1640, y1: 240, x2: 2040, y2: 410 },
            { type: "gap", x1: 2040, y1: 410, x2: 2170, y2: 410 },
            { type: "curve", x1: 2170, y1: 410, cx: 2390, cy: 310, x2: 2610, y2: 350 },
            { type: "straight", x1: 2610, y1: 350, x2: 2920, y2: 350 }
        ],
        checkpoint: { x: 1640, y: 240 }
    }
};

const hudState = {
    score: 0,
    lives: 3,
    progress: 0,
    checkpointReached: false,
    balanceAngle: 0 // -45 to +45 degrees
};

const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    space: false
};

const player = {
    x: 400,
    y: 340,
    vx: 0,
    vy: 0,
    radius: 22,
    accel: 1200,
    maxSpeed: 340,
    friction: 0.92,
    pulseTime: 0,
    pulseWave: 0,
    pulseCooldown: 0,
    invulnTime: 0,
    // Inclinometer & Plumb-bob physics
    tiltAngle: 0,       // -45 to +45 degrees
    tiltVel: 0,         // deg/s
    stability: 100,     // 0 to 100%
    bobAngle: 0,
    bobAngularVel: 0,
    bobLength: 44
};

const shadowHazard = {
    delay: 3.0,
    trail: [],
    x: 0,
    y: 0,
    visible: false
};

let savedCheckpoint = null;

// Web Audio API Synthesizer for Original SFX & Background Music
const audioEngine = {
    ctx: null,
    musicTimer: null,
    step: 0,
    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume();
        }
    },
    playTone(freq, duration, type = "sine", volume = 0.12, slideTo = null) {
        if (!settings.sfx || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
    },
    playSfx(name) {
        this.init();
        if (!settings.sfx) return;
        if (name === "pulse") this.playTone(320, 0.18, "triangle", 0.12, 640);
        else if (name === "collect") {
            this.playTone(587, 0.12, "sine", 0.12);
            setTimeout(() => this.playTone(880, 0.16, "sine", 0.12), 60);
        } else if (name === "checkpoint") {
            this.playTone(440, 0.14, "triangle", 0.12);
            setTimeout(() => this.playTone(660, 0.22, "triangle", 0.12), 80);
        } else if (name === "hit") {
            this.playTone(150, 0.25, "sawtooth", 0.14, 60);
        } else if (name === "complete") {
            [523, 659, 784, 1046].forEach((f, i) => {
                setTimeout(() => this.playTone(f, 0.22, "triangle", 0.12), i * 90);
            });
        }
    },
    startMusic() {
        this.init();
        if (this.musicTimer || !settings.music) return;
        const notes = [110, 130.8, 146.8, 130.8, 98, 110, 130.8, 164.8];
        this.musicTimer = setInterval(() => {
            if (!settings.music || !this.ctx || gameState !== "playing") return;
            const freq = notes[this.step % notes.length];
            this.step++;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.35);
        }, 420);
    },
    stopMusic() {
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
    }
};

// Particle System
const particles = [];

function spawnParticles(x, y, color, count = 10, speed = 120) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.3 + Math.random() * 0.7) * speed;
        particles.push({
            x,
            y,
            vx: Math.cos(angle) * mag,
            vy: Math.sin(angle) * mag,
            life: 0.4 + Math.random() * 0.35,
            maxLife: 0.75,
            size: 2 + Math.random() * 3,
            color
        });
    }
}

const settings = {
    sfx: true,
    music: true,
    sensitivity: "normal"
};

function showOverlay(overlayEl) {
    overlays.forEach((el) => el.classList.remove("active"));
    if (overlayEl) {
        overlayEl.classList.add("active");
    }
}

function updateHud() {
    hudLevelText.textContent = String(currentLevel).padStart(2, "0");
    hudScore.textContent = String(Math.floor(hudState.score)).padStart(4, "0");
    hudLives.textContent = "♥".repeat(Math.max(0, hudState.lives)) + "♡".repeat(Math.max(0, 3 - hudState.lives));

    const clampedProgress = Math.max(0, Math.min(100, hudState.progress));
    hudProgressFill.style.width = `${clampedProgress}%`;
    hudProgressText.textContent = `${Math.floor(clampedProgress)}%`;

    if (hudState.checkpointReached) {
        hudCheckpoint.textContent = "SAVED";
        hudCheckpoint.classList.add("saved");
    } else {
        hudCheckpoint.textContent = "NONE";
        hudCheckpoint.classList.remove("saved");
    }

    // Map -45..+45 degrees to 0%..100% on the balance track
    const percent = ((hudState.balanceAngle + 45) / 90) * 100;
    balanceIndicator.style.left = `${Math.max(2, Math.min(98, percent))}%`;
    balanceAngleText.textContent = `${hudState.balanceAngle.toFixed(1)}°`;

    if (Math.abs(hudState.balanceAngle) > 25) {
        balanceIndicator.classList.add("warning");
    } else {
        balanceIndicator.classList.remove("warning");
    }
}

function startGame(level = 1) {
    currentLevel = level;
    hudState.score = 0;
    hudState.lives = 3;
    hudState.progress = 0;
    hudState.checkpointReached = false;
    hudState.balanceAngle = 0;

    player.x = 140;
    player.y = 340;
    player.vx = 0;
    player.vy = 0;
    player.tiltAngle = 0;
    player.tiltVel = 0;
    player.stability = 100;
    player.pulseCooldown = 0;
    player.invulnTime = 0;
    player.bobAngle = 0;
    player.bobAngularVel = 0;
    cameraX = 0;

    shadowHazard.trail = [];
    shadowHazard.visible = false;
    savedCheckpoint = null;
    particles.length = 0;
    levelCompletedFlag = false;

    // Reset collectibles for the level
    const track = LEVEL_TRACKS[currentLevel];
    if (track && track.collectibles) {
        track.collectibles.forEach((c) => { c.collected = false; });
    }

    gameState = "playing";
    showOverlay(null);
    gameHud.classList.add("active");
    audioEngine.startMusic();
    updateHud();
}

function clearKeys() {
    keys.left = false;
    keys.right = false;
    keys.up = false;
    keys.down = false;
    keys.space = false;
}

function pauseGame() {
    if (gameState !== "playing") return;
    clearKeys();
    gameState = "paused";
    showOverlay(pausePanel);
}

function resumeGame() {
    if (gameState !== "paused") return;
    gameState = "playing";
    showOverlay(null);
}

function respawnFromFailure() {
    player.tiltAngle = 0;
    player.tiltVel = 0;
    player.vx = 0;
    player.vy = 0;
    player.stability = 100;
    player.invulnTime = 1.2;
    shadowHazard.trail = [];
    shadowHazard.visible = false;

    if (savedCheckpoint) {
        player.x = savedCheckpoint.x;
        player.y = savedCheckpoint.y;
        if (hudState.lives <= 0) {
            hudState.lives = 3;
            hudState.score = savedCheckpoint.score;
        }
    } else if (hudState.lives <= 0) {
        startGame(currentLevel);
    }
}

function completeLevel() {
    if (levelCompletedFlag) return;
    levelCompletedFlag = true;
    gameState = "complete";
    completedLevels.add(currentLevel);
    unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);
    hudState.progress = Math.max(98, hudState.progress);
    updateHud();
    audioEngine.playSfx("complete");
    spawnParticles(player.x, player.y, "#34d399", 28, 180);
    completeTitle.textContent = `LEVEL ${currentLevel} COMPLETED!`;
    const track = LEVEL_TRACKS[currentLevel];
    const totalOrbs = track && track.collectibles ? track.collectibles.length : 0;
    const collectedOrbs = track && track.collectibles ? track.collectibles.filter((c) => c.collected).length : 0;
    completeScoreText.textContent = `Status: Completed  |  Score: ${String(Math.floor(hudState.score)).padStart(4, "0")}  |  Orbs: ${collectedOrbs}/${totalOrbs}`;
    showOverlay(levelCompletePanel);
}

function returnToMainMenu() {
    clearKeys();
    gameState = "menu";
    gameHud.classList.remove("active");
    showOverlay(mainMenu);
}

// Button Event Listeners
document.getElementById("btnPlay").addEventListener("click", () => {
    startGame(currentLevel);
});

document.getElementById("btnHowToPlay").addEventListener("click", () => {
    gameState = "howToPlay";
    showOverlay(howToPlayPanel);
});

document.getElementById("btnLevelSelect").addEventListener("click", () => {
    gameState = "levelSelect";
    showOverlay(levelSelectPanel);
});

document.getElementById("btnSettings").addEventListener("click", () => {
    gameState = "settings";
    showOverlay(settingsPanel);
});

document.getElementById("btnExit").addEventListener("click", () => {
    gameState = "exit";
    showOverlay(exitPanel);
});

document.getElementById("btnPause").addEventListener("click", pauseGame);
document.getElementById("btnResume").addEventListener("click", resumeGame);
document.getElementById("btnRestart").addEventListener("click", () => startGame(currentLevel));
document.getElementById("btnPauseMainMenu").addEventListener("click", returnToMainMenu);

document.getElementById("btnNextLevel").addEventListener("click", () => {
    const next = currentLevel < 4 ? currentLevel + 1 : 1;
    startGame(next);
});
document.getElementById("btnReplayLevel").addEventListener("click", () => startGame(currentLevel));
document.getElementById("btnCompleteMainMenu").addEventListener("click", returnToMainMenu);

document.querySelectorAll(".back-btn").forEach((btn) => {
    btn.addEventListener("click", returnToMainMenu);
});

document.querySelectorAll(".level-card").forEach((card) => {
    card.addEventListener("click", () => {
        const level = parseInt(card.dataset.level, 10);
        startGame(level);
    });
});

// Settings Listeners
document.getElementById("toggleSfx").addEventListener("change", (e) => {
    settings.sfx = e.target.checked;
});

document.getElementById("toggleMusic").addEventListener("change", (e) => {
    settings.music = e.target.checked;
    if (settings.music) {
        audioEngine.startMusic();
    } else {
        audioEngine.stopMusic();
    }
});

document.getElementById("selectSensitivity").addEventListener("change", (e) => {
    settings.sensitivity = e.target.value;
});

function triggerPulse() {
    if (gameState !== "playing" || player.pulseCooldown > 0) return;
    player.pulseWave = 1;
    player.pulseCooldown = 0.45;
    audioEngine.playSfx("pulse");
    spawnParticles(player.x, player.y, "#38bdf8", 12, 140);
    // Stability control: dampen tilt & plumb-bob swing, recover stability
    player.tiltVel *= 0.25;
    player.tiltAngle *= 0.65;
    player.bobAngularVel *= 0.3;
    player.stability = Math.min(100, player.stability + 12);
}

// Keyboard Controls
window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = true;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = true;
    if (e.code === "Space" || e.key === " ") {
        e.preventDefault();
        if (!keys.space) {
            keys.space = true;
            triggerPulse();
        }
    }
    if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (gameState === "playing") pauseGame();
        else if (gameState === "paused") resumeGame();
    }
});

window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = false;
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = false;
    if (e.code === "Space" || e.key === " ") keys.space = false;
});

// Responsive Mobile Touch Controls
function bindTouchHold(el, keyName) {
    const start = (e) => {
        e.preventDefault();
        keys[keyName] = true;
        el.classList.add("pressed");
    };
    const end = (e) => {
        e.preventDefault();
        keys[keyName] = false;
        el.classList.remove("pressed");
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointerleave", end);
    el.addEventListener("pointercancel", end);
}

bindTouchHold(document.getElementById("touchLeft"), "left");
bindTouchHold(document.getElementById("touchRight"), "right");

const touchPulseBtn = document.getElementById("touchPulse");
touchPulseBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    touchPulseBtn.classList.add("pressed");
    triggerPulse();
});
touchPulseBtn.addEventListener("pointerup", () => touchPulseBtn.classList.remove("pressed"));
touchPulseBtn.addEventListener("pointerleave", () => touchPulseBtn.classList.remove("pressed"));
touchPulseBtn.addEventListener("pointercancel", () => touchPulseBtn.classList.remove("pressed"));

function init() {
    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    if (gameState !== "playing") return;

    const dt = Math.min(deltaTime, 0.05);
    player.pulseTime += dt;
    if (player.pulseWave > 0) {
        player.pulseWave = Math.max(0, player.pulseWave - dt * 2.5);
    }
    if (player.pulseCooldown > 0) {
        player.pulseCooldown = Math.max(0, player.pulseCooldown - dt);
    }
    if (player.invulnTime > 0) {
        player.invulnTime = Math.max(0, player.invulnTime - dt);
    }

    const sensMultiplier = settings.sensitivity === "high" ? 1.35 : settings.sensitivity === "low" ? 0.7 : 1.0;

    // 1. Tilt & Arcade Inclinometer Physics
    const tiltAccel = 110 * sensMultiplier;
    let tiltInput = 0;
    if (keys.left) tiltInput -= 1;
    if (keys.right) tiltInput += 1;

    // Subtle arcade instability scaled by level
    const drift = Math.sin(player.pulseTime * 1.7) * (6 + currentLevel * 2);
    player.tiltVel += (tiltInput * tiltAccel + drift) * dt;
    // Natural restoring torque toward center when no input
    if (tiltInput === 0) {
        player.tiltVel += (-player.tiltAngle * 1.8) * dt;
    }
    player.tiltVel *= Math.pow(0.9, dt * 60);
    player.tiltAngle += player.tiltVel * dt;
    player.tiltAngle = Math.max(-45, Math.min(45, player.tiltAngle));

    // 2. Gravity & Arcade Movement along the inclined conduit
    const tiltRad = (player.tiltAngle * Math.PI) / 180;
    const gravityForce = 680 * Math.sin(tiltRad);
    const inputForce = tiltInput * player.accel * 0.45 * sensMultiplier;

    let ay = 0;
    if (keys.up) ay -= player.accel * 0.7;
    if (keys.down) ay += player.accel * 0.7;

    player.vx += (gravityForce + inputForce) * dt;
    player.vy += ay * dt;

    // Smooth damping
    const damping = Math.pow(player.friction, dt * 60);
    player.vx *= damping;
    player.vy *= damping;

    // Clamp max speed
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > player.maxSpeed) {
        player.vx = (player.vx / speed) * player.maxSpeed;
        player.vy = (player.vy / speed) * player.maxSpeed;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Keep player within world bounds
    const track = LEVEL_TRACKS[currentLevel] || LEVEL_TRACKS[1];
    const marginX = player.radius + 16;
    const minY = 90 + player.radius;
    const maxY = canvas.height - 95 - player.bobLength;
    if (player.x < marginX) { player.x = marginX; player.vx *= -0.3; }
    if (player.x > track.length - marginX) { player.x = track.length - marginX; player.vx *= -0.3; }
    if (player.y < minY) { player.y = minY; player.vy = 0; }
    if (player.y > maxY) { player.y = maxY; player.vy = 0; }

    // Smooth camera follow
    const targetCamX = Math.max(0, Math.min(track.length - canvas.width, player.x - canvas.width * 0.35));
    cameraX += (targetCamX - cameraX) * Math.min(1, dt * 6);
    hudState.progress = Math.min(100, (player.x / track.length) * 100);

    // Trigger level completion immediately at 98% progress or above
    if (hudState.progress >= 98 && !levelCompletedFlag) {
        completeLevel();
        return;
    }

    // Update moving platforms
    if (track.movingPlatforms) {
        for (const plat of track.movingPlatforms) {
            plat.currentX = plat.x + Math.sin(player.pulseTime * plat.speed + plat.phase) * plat.rangeX;
            plat.currentY = plat.y + Math.sin(player.pulseTime * plat.speed + plat.phase) * plat.rangeY;
        }
    }

    // Update moving relay platforms (Level 3 safe lane-switching)
    if (track.relayPlatforms) {
        for (const relay of track.relayPlatforms) {
            relay.currentY = relay.y + Math.sin(player.pulseTime * relay.speed + relay.phase) * relay.rangeY;
            // Safe lane-switch assist when player is within relay x-range
            if (Math.abs(player.x - relay.x) < relay.width * 0.65 && Math.abs(player.y - relay.currentY) < 48) {
                player.y += (relay.currentY - 24 - player.y) * Math.min(1, dt * 8);
                player.vy = 0;
                player.stability = Math.min(100, player.stability + 8 * dt);
            }
        }
    }

    // Update voltage surges (safe -> warning -> active)
    if (track.voltageSurges) {
        for (const surge of track.voltageSurges) {
            const t = ((player.pulseTime + surge.phase) % surge.cycle) / surge.cycle;
            if (t < 0.5) surge.state = "safe";
            else if (t < 0.75) surge.state = "warning";
            else surge.state = "active";

            if (surge.state === "active" && player.invulnTime <= 0) {
                if (Math.abs(player.x - surge.x) < player.radius + 10 &&
                    player.y >= surge.y1 - player.radius &&
                    player.y <= surge.y2 + player.radius) {
                    hudState.lives -= 1;
                    player.vx = -Math.sign(player.vx || 1) * 180;
                    if (hudState.lives <= 0) {
                        respawnFromFailure();
                        return;
                    }
                    player.invulnTime = 1.2;
                }
            }
        }
    }

    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }

    // Subtle plasma trail when moving
    if (speed > 60 && Math.random() < 0.35) {
        spawnParticles(player.x, player.y, "#38bdf8", 1, 40);
    }

    // Collectibles
    if (track.collectibles) {
        for (const item of track.collectibles) {
            if (!item.collected && Math.hypot(player.x - item.x, player.y - item.y) < player.radius + item.radius) {
                item.collected = true;
                hudState.score += 100;
                audioEngine.playSfx("collect");
                spawnParticles(item.x, item.y, "#fbbf24", 12, 130);
            }
        }
    }

    // Checkpoint detection
    if (track.checkpoint && !hudState.checkpointReached && player.x >= track.checkpoint.x) {
        hudState.checkpointReached = true;
        hudState.score += 50;
        audioEngine.playSfx("checkpoint");
        spawnParticles(track.checkpoint.x, track.checkpoint.y - 20, "#34d399", 16, 150);
        savedCheckpoint = {
            x: track.checkpoint.x,
            y: track.checkpoint.y - 30,
            score: hudState.score
        };
    }

    // Shadow Hazard (Levels 2 and 3): retraces player's path after 3 seconds
    if (currentLevel === 2 || currentLevel === 3) {
        shadowHazard.trail.push({ t: player.pulseTime, x: player.x, y: player.y });
        const targetTime = player.pulseTime - shadowHazard.delay;
        while (shadowHazard.trail.length > 1 && shadowHazard.trail[1].t <= targetTime) {
            shadowHazard.trail.shift();
        }
        if (shadowHazard.trail.length > 0 && shadowHazard.trail[0].t <= targetTime) {
            shadowHazard.visible = true;
            shadowHazard.x = shadowHazard.trail[0].x;
            shadowHazard.y = shadowHazard.trail[0].y;

            if (player.invulnTime <= 0 && Math.hypot(player.x - shadowHazard.x, player.y - shadowHazard.y) < player.radius * 1.6) {
                hudState.lives -= 1;
                player.vx = -Math.sign(player.vx || 1) * 180;
                if (hudState.lives <= 0) {
                    respawnFromFailure();
                    return;
                }
                player.invulnTime = 1.2;
            }
        }
    }

    // Finish gate detection
    const lastSeg = track.segments[track.segments.length - 1];
    const gx = lastSeg.x2 || track.length - 80;
    const gy = lastSeg.y2 || 350;
    if (Math.hypot(player.x - gx, player.y - gy) < player.radius + 24) {
        completeLevel();
        return;
    }

    // Basic obstacle collision (gentle bounce)
    if (track.obstacles) {
        for (const obs of track.obstacles) {
            const dx = player.x - obs.x;
            const dy = player.y - obs.y;
            const dist = Math.hypot(dx, dy);
            const minDist = player.radius + obs.radius;
            if (dist < minDist && dist > 0) {
                const nx = dx / dist;
                const ny = dy / dist;
                player.x = obs.x + nx * minDist;
                player.y = obs.y + ny * minDist;
                player.vx = nx * 120;
                player.vy = ny * 120;
            }
        }
    }

    // 3. Plumb-bob pendulum physics driven by gravity & tilt
    const targetBobAngle = -tiltRad * 0.95;
    const gravityRestore = -22 * Math.sin(player.bobAngle - targetBobAngle);
    player.bobAngularVel += gravityRestore * dt;
    player.bobAngularVel *= Math.pow(0.92, dt * 60);
    player.bobAngle += player.bobAngularVel * dt;
    player.bobAngle = Math.max(-0.85, Math.min(0.85, player.bobAngle));

    // 4. Tilt Detection & Stability Control
    const absTilt = Math.abs(player.tiltAngle);
    if (currentLevel === 3) {
        // Dual balancing targets: -22 deg (upper lane) and +22 deg (lower lane)
        const nearUpper = Math.abs(player.tiltAngle - (-22)) <= 12;
        const nearLower = Math.abs(player.tiltAngle - 22) <= 12;
        if (nearUpper || nearLower) {
            player.stability = Math.min(100, player.stability + 14 * dt);
        } else {
            player.stability = Math.max(0, player.stability - 10 * dt);
        }
    } else if (absTilt > 25) {
        player.stability = Math.max(0, player.stability - (absTilt - 25) * 1.4 * dt);
    } else {
        player.stability = Math.min(100, player.stability + 12 * dt);
    }

    if (absTilt >= 43 || player.stability <= 0) {
        hudState.lives -= 1;
        audioEngine.playSfx("hit");
        spawnParticles(player.x, player.y, "#f87171", 16, 160);
        respawnFromFailure();
        if (!savedCheckpoint && hudState.lives <= 0) return;
    }

    hudState.balanceAngle = player.tiltAngle;
    updateHud();
}

function drawTrack() {
    const track = LEVEL_TRACKS[currentLevel] || LEVEL_TRACKS[1];

    ctx.save();
    ctx.translate(-cameraX, 0);

    for (const seg of track.segments) {
        if (seg.type === "gap") {
            // Draw gap hazard markers
            ctx.save();
            ctx.strokeStyle = "rgba(248, 113, 113, 0.5)";
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
            ctx.restore();
            continue;
        }

        const isNarrow = seg.type === "narrow";
        const outerWidth = isNarrow ? 12 : 20;
        const innerWidth = isNarrow ? 4 : 8;
        const innerColor = isNarrow ? "#fbbf24" : "#38bdf8";

        const drawPath = () => {
            ctx.beginPath();
            if (seg.type === "curve") {
                ctx.moveTo(seg.x1, seg.y1);
                ctx.quadraticCurveTo(seg.cx, seg.cy, seg.x2, seg.y2);
            } else if (seg.type === "switchback") {
                ctx.moveTo(seg.points[0].x, seg.points[0].y);
                for (let i = 1; i < seg.points.length; i++) {
                    ctx.lineTo(seg.points[i].x, seg.points[i].y);
                }
            } else {
                ctx.moveTo(seg.x1, seg.y1);
                ctx.lineTo(seg.x2, seg.y2);
            }
        };

        // Outer conduit casing
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#334155";
        ctx.lineWidth = outerWidth;
        drawPath();
        ctx.stroke();

        // Inner glowing energy channel
        ctx.strokeStyle = innerColor;
        ctx.lineWidth = innerWidth;
        ctx.shadowColor = innerColor;
        ctx.shadowBlur = 8;
        drawPath();
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // Moving platforms
    if (track.movingPlatforms) {
        for (const plat of track.movingPlatforms) {
            const px = plat.currentX ?? plat.x;
            const py = plat.currentY ?? plat.y;
            ctx.strokeStyle = "#a855f7";
            ctx.lineWidth = 10;
            ctx.lineCap = "round";
            ctx.shadowColor = "#a855f7";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(px - plat.width / 2, py);
            ctx.lineTo(px + plat.width / 2, py);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
    }

    // Moving relay platforms (Level 3 lane-switching)
    if (track.relayPlatforms) {
        for (const relay of track.relayPlatforms) {
            const ry = relay.currentY ?? relay.y;
            ctx.save();
            ctx.strokeStyle = "rgba(52, 211, 153, 0.25)";
            ctx.setLineDash([4, 4]);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(relay.x, relay.y - relay.rangeY);
            ctx.lineTo(relay.x, relay.y + relay.rangeY);
            ctx.stroke();

            ctx.setLineDash([]);
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 8;
            ctx.lineCap = "round";
            ctx.shadowColor = "#34d399";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.moveTo(relay.x - relay.width / 2, ry);
            ctx.lineTo(relay.x + relay.width / 2, ry);
            ctx.stroke();
            ctx.restore();
        }
    }

    // Voltage surges
    if (track.voltageSurges) {
        for (const surge of track.voltageSurges) {
            // Emitter nodes
            ctx.fillStyle = surge.state === "active" ? "#38bdf8" : surge.state === "warning" ? "#fbbf24" : "#475569";
            ctx.beginPath();
            ctx.arc(surge.x, surge.y1, 6, 0, Math.PI * 2);
            ctx.arc(surge.x, surge.y2, 6, 0, Math.PI * 2);
            ctx.fill();

            if (surge.state === "warning") {
                ctx.save();
                ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
                ctx.setLineDash([5, 5]);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(surge.x, surge.y1);
                ctx.lineTo(surge.x, surge.y2);
                ctx.stroke();
                ctx.restore();
            } else if (surge.state === "active") {
                ctx.save();
                ctx.strokeStyle = "#e0f2fe";
                ctx.shadowColor = "#38bdf8";
                ctx.shadowBlur = 14;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(surge.x, surge.y1);
                const steps = 6;
                for (let i = 1; i < steps; i++) {
                    const sy = surge.y1 + ((surge.y2 - surge.y1) * i) / steps;
                    const sx = surge.x + (Math.random() - 0.5) * 16;
                    ctx.lineTo(sx, sy);
                }
                ctx.lineTo(surge.x, surge.y2);
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    // Checkpoint flag
    if (track.checkpoint) {
        const cp = track.checkpoint;
        const saved = hudState.checkpointReached;
        ctx.strokeStyle = saved ? "#34d399" : "#94a3b8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(cp.x, cp.y - 44);
        ctx.stroke();

        ctx.fillStyle = saved ? "#34d399" : "#64748b";
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y - 44);
        ctx.lineTo(cp.x + 20, cp.y - 36);
        ctx.lineTo(cp.x, cp.y - 28);
        ctx.closePath();
        ctx.fill();
    }

    // Collectibles
    if (track.collectibles) {
        for (const item of track.collectibles) {
            if (item.collected) continue;
            ctx.fillStyle = "#fbbf24";
            ctx.shadowColor = "#fbbf24";
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    // Finish gate at end of track
    const lastSeg = track.segments[track.segments.length - 1];
    const gx = lastSeg.x2 || track.length - 80;
    const gy = lastSeg.y2 || 350;
    ctx.fillStyle = "rgba(16, 185, 129, 0.25)";
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Basic obstacles
    if (track.obstacles) {
        for (const obs of track.obstacles) {
            ctx.fillStyle = "rgba(248, 113, 113, 0.25)";
            ctx.strokeStyle = "#f87171";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }

    // Tutorial hints
    if (track.hints) {
        ctx.fillStyle = "rgba(226, 232, 240, 0.75)";
        ctx.font = "13px system-ui, sans-serif";
        ctx.textAlign = "center";
        for (const hint of track.hints) {
            ctx.fillText(hint.text, hint.x, hint.y);
        }
    }

    ctx.restore();
}

function drawShadow() {
    if (!shadowHazard.visible || (currentLevel !== 2 && currentLevel !== 3)) return;
    ctx.save();
    const grad = ctx.createRadialGradient(
        shadowHazard.x, shadowHazard.y, 4,
        shadowHazard.x, shadowHazard.y, player.radius * 1.5
    );
    grad.addColorStop(0, "rgba(192, 38, 211, 0.9)");
    grad.addColorStop(0.6, "rgba(126, 34, 206, 0.45)");
    grad.addColorStop(1, "rgba(88, 28, 135, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(shadowHazard.x, shadowHazard.y, player.radius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#1e1b4b";
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(shadowHazard.x, shadowHazard.y, player.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

function drawPlayer() {
    const { x, y, radius, pulseTime, bobAngle, bobLength } = player;
    const isWarning = Math.abs(hudState.balanceAngle) > 25;
    const primaryColor = isWarning ? "#f87171" : "#38bdf8";
    const coreColor = isWarning ? "#fecaca" : "#e0f2fe";

    // Plumb-bob pivot at bottom of plasma ball
    const pivotX = x;
    const pivotY = y + radius - 2;
    const bobX = pivotX + Math.sin(bobAngle) * bobLength;
    const bobY = pivotY + Math.cos(bobAngle) * bobLength;

    // Subtle inclinometer arc behind plumb-bob
    ctx.save();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, bobLength * 0.72, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();

    // Plumb-bob string
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();

    // Plumb-bob weight (brass/cyan diamond-cone)
    ctx.translate(bobX, bobY);
    ctx.rotate(-bobAngle);
    ctx.fillStyle = primaryColor;
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(-6, -4);
    ctx.lineTo(6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Outer plasma glow
    ctx.save();
    const pulse = 1 + Math.sin(pulseTime * 5) * 0.08;
    const glowGrad = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 1.9 * pulse);
    glowGrad.addColorStop(0, isWarning ? "rgba(248, 113, 113, 0.85)" : "rgba(56, 189, 248, 0.85)");
    glowGrad.addColorStop(0.5, isWarning ? "rgba(239, 68, 68, 0.28)" : "rgba(14, 165, 233, 0.28)");
    glowGrad.addColorStop(1, "rgba(14, 165, 233, 0)");

    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.9 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Plasma sphere body
    ctx.shadowColor = primaryColor;
    ctx.shadowBlur = 18;
    ctx.fillStyle = primaryColor;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Bright inner core
    ctx.shadowBlur = 0;
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(x, y, radius * 0.48 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Animated orbiting plasma arcs
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
        const startAngle = pulseTime * (2.5 + i) + i * Math.PI;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.75, startAngle, startAngle + Math.PI * 0.55);
        ctx.stroke();
    }

    // Spacebar / Touch Pulse Wave
    if (player.pulseWave > 0) {
        const waveRadius = radius + (1 - player.pulseWave) * 45;
        ctx.strokeStyle = `rgba(56, 189, 248, ${player.pulseWave})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, waveRadius, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = "#161925";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid (green-cyan neon theme for Level 1)
    ctx.strokeStyle = currentLevel === 1 && (gameState === "playing" || gameState === "paused")
        ? "rgba(16, 185, 129, 0.09)"
        : "rgba(56, 189, 248, 0.06)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x <= canvas.width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    if (gameState === "playing" || gameState === "paused") {
        drawTrack();

        ctx.save();
        ctx.translate(-cameraX, 0);

        // Draw tilted inclinometer conduit rail beneath the player
        ctx.save();
        ctx.translate(player.x, player.y + player.radius + 4);
        ctx.rotate((player.tiltAngle * Math.PI) / 180);
        ctx.strokeStyle = Math.abs(player.tiltAngle) > 25 ? "rgba(248, 113, 113, 0.55)" : "rgba(56, 189, 248, 0.45)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-70, 0);
        ctx.lineTo(70, 0);
        ctx.stroke();

        if (currentLevel === 3) {
            // Dual balancing target markers (-22° and +22°)
            ctx.fillStyle = "#34d399";
            ctx.beginPath();
            ctx.arc(-45, 0, 4, 0, Math.PI * 2);
            ctx.arc(45, 0, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        drawShadow();
        drawPlayer();

        // Draw particles
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
}

function gameLoop(timestamp) {
    const deltaTime = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    update(deltaTime);
    render();

    requestAnimationFrame(gameLoop);
}

init();
