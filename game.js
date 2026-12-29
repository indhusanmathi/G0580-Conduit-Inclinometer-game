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
let gameState = "menu"; // "menu", "playing", "paused", "howToPlay", "levelSelect", "settings", "exit"
let currentLevel = 1;
let lastTime = 0;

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
    // Inclinometer & Plumb-bob physics
    tiltAngle: 0,       // -45 to +45 degrees
    tiltVel: 0,         // deg/s
    stability: 100,     // 0 to 100%
    bobAngle: 0,
    bobAngularVel: 0,
    bobLength: 44
};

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

    player.x = canvas.width / 2;
    player.y = canvas.height / 2 + 20;
    player.vx = 0;
    player.vy = 0;
    player.tiltAngle = 0;
    player.tiltVel = 0;
    player.stability = 100;
    player.pulseCooldown = 0;
    player.bobAngle = 0;
    player.bobAngularVel = 0;

    gameState = "playing";
    showOverlay(null);
    gameHud.classList.add("active");
    updateHud();
}

function pauseGame() {
    if (gameState !== "playing") return;
    gameState = "paused";
    showOverlay(pausePanel);
}

function resumeGame() {
    if (gameState !== "paused") return;
    gameState = "playing";
    showOverlay(null);
}

function returnToMainMenu() {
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
});

document.getElementById("selectSensitivity").addEventListener("change", (e) => {
    settings.sensitivity = e.target.value;
});

function triggerPulse() {
    if (gameState !== "playing" || player.pulseCooldown > 0) return;
    player.pulseWave = 1;
    player.pulseCooldown = 0.45;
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

    // Keep player within canvas bounds
    const marginX = player.radius + 16;
    const minY = 90 + player.radius;
    const maxY = canvas.height - 95 - player.bobLength;
    if (player.x < marginX) { player.x = marginX; player.vx *= -0.3; }
    if (player.x > canvas.width - marginX) { player.x = canvas.width - marginX; player.vx *= -0.3; }
    if (player.y < minY) { player.y = minY; player.vy = 0; }
    if (player.y > maxY) { player.y = maxY; player.vy = 0; }

    // 3. Plumb-bob pendulum physics driven by gravity & tilt
    const targetBobAngle = -tiltRad * 0.95;
    const gravityRestore = -22 * Math.sin(player.bobAngle - targetBobAngle);
    player.bobAngularVel += gravityRestore * dt;
    player.bobAngularVel *= Math.pow(0.92, dt * 60);
    player.bobAngle += player.bobAngularVel * dt;
    player.bobAngle = Math.max(-0.85, Math.min(0.85, player.bobAngle));

    // 4. Tilt Detection & Stability Control
    const absTilt = Math.abs(player.tiltAngle);
    if (absTilt > 25) {
        player.stability = Math.max(0, player.stability - (absTilt - 25) * 1.4 * dt);
    } else {
        player.stability = Math.min(100, player.stability + 12 * dt);
    }

    if (absTilt >= 43 || player.stability <= 0) {
        hudState.lives -= 1;
        player.tiltAngle = 0;
        player.tiltVel = 0;
        player.vx = 0;
        player.stability = 100;
        if (hudState.lives <= 0) {
            startGame(currentLevel);
            return;
        }
    }

    hudState.balanceAngle = player.tiltAngle;
    updateHud();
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

    // Subtle grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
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
        ctx.restore();

        drawPlayer();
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
