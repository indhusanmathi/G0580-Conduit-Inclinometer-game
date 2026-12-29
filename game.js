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
    right: false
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

// Keyboard Controls
window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = true;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = true;
    if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        if (gameState === "playing") pauseGame();
        else if (gameState === "paused") resumeGame();
    }
});

window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
});

function init() {
    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    if (gameState !== "playing") return;

    const tiltSpeed = settings.sensitivity === "high" ? 60 : settings.sensitivity === "low" ? 25 : 40;
    if (keys.left) hudState.balanceAngle = Math.max(-45, hudState.balanceAngle - tiltSpeed * deltaTime);
    if (keys.right) hudState.balanceAngle = Math.min(45, hudState.balanceAngle + tiltSpeed * deltaTime);

    updateHud();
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
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Level ${currentLevel} — Use A/D or Arrows to test Balance Meter`, canvas.width / 2, canvas.height / 2);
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
