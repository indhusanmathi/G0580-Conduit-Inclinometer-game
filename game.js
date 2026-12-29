const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const overlays = document.querySelectorAll(".overlay");
const mainMenu = document.getElementById("mainMenu");
const howToPlayPanel = document.getElementById("howToPlayPanel");
const levelSelectPanel = document.getElementById("levelSelectPanel");
const settingsPanel = document.getElementById("settingsPanel");
const exitPanel = document.getElementById("exitPanel");
const gameHud = document.getElementById("gameHud");
const hudLevelText = document.getElementById("hudLevelText");

// Game State
let gameState = "menu"; // "menu", "playing", "howToPlay", "levelSelect", "settings", "exit"
let currentLevel = 1;
let lastTime = 0;
let bgPulse = 0;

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

function startGame(level = 1) {
    currentLevel = level;
    gameState = "playing";
    showOverlay(null);
    hudLevelText.textContent = `Level ${currentLevel}`;
    gameHud.classList.add("active");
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

document.getElementById("btnBackToMenu").addEventListener("click", returnToMainMenu);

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

function init() {
    requestAnimationFrame(gameLoop);
}

function update(deltaTime) {
    bgPulse += deltaTime * 1.5;
}

function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = "#161925";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle animated grid in background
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

    if (gameState === "playing") {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`Level ${currentLevel} Active`, canvas.width / 2, canvas.height / 2);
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
