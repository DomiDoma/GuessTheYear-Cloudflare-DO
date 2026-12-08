class Player {
    constructor(img, name) {
        this.id = players.length;
        this.img = img;
        this.name = name;
        this.score = 0;
        this.bestScore = 0;
        this.cards = [
            /* 0, getRandomYear(), 0 */
        ];
        this.perks = 0;
        this.availPerks = 6;
        this.isScoredPrev = false;
    }
}
const animmals = [
    "Lion Leo",
    "Cat Chloe",
    "Tiger Toby",
    "Dog David",
    "Parrot Polly",
    "Crab Carl",
    "Clownfish Coco",
    "Capybara Charlie",
    "Owl Oliver",
    "Lemur Luna",
    "Zebra Zane",
    "Gnu Greg",
    "Sloth Sam",
    "Shark Sarah",
    "Penguin Penny",
    "Platypus Peter",
    "Axolotl Alex",
    "Fox Felix",
    "Tapir Tommy",
    "Rhino Ricky",
    "Whale Walter",
    "Wolf Wesley",
    "Hedgehog Henry",
];
const allatnevek = [
    "Oroszlán Olivér",
    "Macska Mici",
    "Tigris Tibor",
    "Kutya Károly",
    "Papagáj Panka",
    "Rák Roland",
    "Bohóchal Bence",
    "Kapibara Kristóf",
    "Bagoly Bálint",
    "Maki Maja",
    "Zebra Zénó",
    "Gnú Gergő",
    "Lajhár László",
    "Cápa Cecil",
    "Pingvin Petra",
    "Kacsacsőrű Kázmér",
    "Axolotl Álmos",
    "Róka Róbert",
    "Tapír Tamás",
    "Orrszarvú Ottó",
    "Bálna Balázs",
    "Farkas Feri",
    "Sün Soma",
];
const lobby = document.querySelector(".lobby");
let log = document.querySelector(".loader p");
let VOLUME = localStorage.getItem("volume") || 0.5;
// Array to store player data
let players = [];
let archivedPlayers = [];

let currentPlayer = 0;
// Function to load players from localStorage
function loadPlayers() {
    const storedPlayers = localStorage.getItem("players");
    const arcplayers = localStorage.getItem("archivedPlayers");
    if (storedPlayers) {
        players = JSON.parse(storedPlayers);
    } else {
        lobby.querySelector(".noPlayers").innerHTML = "No Players Added";
        setTimeout(() => {
            openWindow(".players-panel");
        }, 2000);
    }
    if (arcplayers) {
        archivedPlayers = JSON.parse(arcplayers);
    } else {
        lobby.querySelector(".noPlayers").innerHTML = "No Players Added";
    }
    currentPlayer = localStorage.getItem("current") || 0;
    LoadLobby();
}
function getRandomYear() {
    const y = new Date().getFullYear();
    return (randomYear = Math.floor(Math.random() * (y - 1980 + 1)) + 1980);
}
function Log(text) {
    log.innerHTML += "<br>" + text;
}
// Function to add a new player
function addPlayer(img, name) {
    const player = new Player(img, name);
    players.push(player);
    savePlayers();
}
function savePlayers() {
    // Készítünk egy "tiszta" másolatot a játékosokról, kapcsolat nélkül
    const playersToSave = players.map((player) => {
        const copy = { ...player }; // Másolat készítése
        delete copy.connection; // A connection törlése a mentendő adatból
        return copy;
    });
    const archivedplayersToSave = archivedPlayers.map((archivedPlayer) => {
        const copy = { ...archivedPlayer }; // Másolat készítése
        delete copy.connection; // A connection törlése a mentendő adatból
        return copy;
    });

    localStorage.setItem("players", JSON.stringify(playersToSave));
    localStorage.setItem("archivedPlayers", JSON.stringify(archivedplayersToSave));
    localStorage.setItem("current", currentPlayer);

    // Mentsük el a szobakódot is, hogy a game.html-en is ugyanaz legyen!
    if (window.lobbyCode) {
        localStorage.setItem("gameRoomCode", window.lobbyCode);
    }

    Log("saving players");
}
const playersPanel = document.querySelector(".players-panel");

//profile images load
const avatarCont = playersPanel.querySelector(".images");
const playerNameInput = playersPanel.querySelector("#playerName");
avatarCont.addEventListener("click", (e) => {
    playerNameInput.value = avatarCont.querySelector("input:checked").parentElement.alt || "Anonymus";
    playerNameInput.focus();
    playerNameInput.select();
});
for (let i = 1; i < 24; i++) {
    const element = document.createElement("label");
    element.alt = lang == "hu" ? `${allatnevek[i - 1]}` : `${animmals[i - 1]}`;
    element.innerHTML = `
            <input type="radio" name="image-select" value="../media/profile/an${i}.png">
            <img src="../media/profile/an${i}.png" alt="${animmals[i - 1]}">
    `;
    avatarCont.appendChild(element);
}
avatarCont.querySelector("input").checked = true;
//CAMERA
const cameraAvatar = document.createElement("label");
cameraAvatar.innerHTML = `
            <input class="cam" type="radio" name="image-select" value="../media/profile/cam.svg">
            <img class="camImg" src="../media/profile/cam.svg" alt="BRUH">
    `;
cameraAvatar.addEventListener("click", () => {
    openWindow(".camera");
    initCamera();
});
avatarCont.appendChild(cameraAvatar);
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
    } catch (err) {
        alert("Camera access denied or not available.");
        console.error(err);
    }
}
captureBtn.addEventListener("click", () => {
    const context = canvas.getContext("2d");
    // Ensure the video metadata is ready
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    // Determine the square crop area (centered)
    const sideLength = Math.min(videoWidth, videoHeight);
    const startX = (videoWidth - sideLength) / 2;
    const startY = (videoHeight - sideLength) / 2;

    // Set canvas size to output square size (e.g., 300x300)
    const outputSize = 300;
    canvas.width = outputSize;
    canvas.height = outputSize;

    // Draw the square crop from video onto canvas, scaled to outputSize
    context.drawImage(
        video,
        startX,
        startY,
        sideLength,
        sideLength, // source crop
        0,
        0,
        outputSize,
        outputSize // destination size
    );
    // Export as JPEG with quality 0. (%)
    const imageData = canvas.toDataURL("image/jpeg", 0.2);
    avatarCont.querySelector(".cam").value = imageData;
    avatarCont.querySelector(".camImg").src = imageData;
    closeWindow(".camera");
});
//

function capitalize(text) {
    return String(text).charAt(0).toUpperCase() + String(text).slice(1);
}
// Save the new player
document.getElementById("savePlayerBtn").addEventListener("click", () => {
    movePlayer();
});
// Add Enter key listener for player name input
playerNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        movePlayer();
    }
});
function movePlayer() {
    const checkbox = document.querySelector(".players-panel .images input:checked");
    if (playerNameInput.value.length < 1) {
        playerNameInput.value = checkbox.parentElement.alt;
    }
    const img = checkbox.value;
    const name = capitalize(playerNameInput.value);
    addPlayer(img, name);
    LoadLobby();
    playerNameInput.value = "";
}

//load lobby
function LoadLobby() {
    lobby.querySelector(".players").innerHTML = "";

    if (players.length > 0) {
        lobby.querySelector(".noPlayers").innerHTML = "";
    } else {
        startGameBtn.style.display = "none";
        lobby.querySelector(".noPlayers").innerHTML = "No Players Added";
    }

    players.forEach((player, index) => {
        const element = document.createElement("div");
        element.classList.add("player");
        element.classList.add("glow");
        element.innerHTML = `
            <img src="${player.img}" alt="${player.name}">
            <div class="player-info">
                <h3>${player.name}
                <span id="lobby-dot-${index}" class="status-dot ${player.connection && player.connection.open ? "online" : ""}"></span>
                </h3>
                <p style="opacity: 0.5">${lang == "hu" ? "Legtöbb" : "Best"}: ${player.bestScore}</p>
            </div>
            <button class="remove-btn small" data-index="${index}">－</button>
        `;

        getMainColor(player.img).then((mainColor) => {
            element.style.outline = `1px solid ${mainColor}`;
            element.style.boxShadow = `inset .5rem .5rem 3rem ${mainColor}, 0 0 1rem ${mainColor}`;
        });
        lobby.querySelector(".players").appendChild(element);
    });
    if (window.hostPeer) broadcastPlayerList();

    // Add Remove All button
    const removeAllButton = document.querySelector(".remove-all-btn");
    removeAllButton.addEventListener("click", removeAllPlayers);

    // Attach event listeners to remove buttons
    lobby.querySelectorAll(".remove-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const index = parseInt(e.target.getAttribute("data-index"), 10);
            removePlayer(index);
        });
    });
}
function loadLeaderBoard() {
    let scoreboard = [...players, ...archivedPlayers].sort((a, b) => b.bestScore - a.bestScore);
    const playersDiv = document.querySelector(".leaderboard .players");
    try {
        for (let i = 0; i < 3; i++) {
            const player = scoreboard[i];
            if (player.bestScore > 0) {
                const playerItem = document.createElement("div");
                playerItem.classList.add("plyr");
                playerItem.innerHTML = `
                <img src="${player.img}" alt="${player.name}">
                <div class="player-info">
                <h4>${player.name}</h4>
                <p style="opacity:0.5">${lang == "hu" ? "" : "Best:"} ${player.bestScore}</p>
                </div>
                `;
                playersDiv.appendChild(playerItem);
            } else playersDiv.textContent = "Leaderboard will appear here";
        }
    } catch (error) {
        playersDiv.textContent = "Leaderboard will appear here";
    }
}
const archivedList = document.querySelector(".players-container");
function LoadArchived() {
    archivedList.querySelector(".players").innerHTML = "";

    if (archivedPlayers.length > 0) {
        archivedList.querySelector(".noPlayers").innerHTML = "";
    } else {
        archivedList.querySelector(".noPlayers").innerHTML = "No Archived Players";
    }
    archivedPlayers.forEach((player, index) => {
        const element = document.createElement("div");
        element.classList.add("player");
        element.innerHTML = `
            <img src="${player.img}" alt="${player.name}">
            <div class="player-info">
                <h3>${player.name}</h3>
                <p style="opacity: 0.5">${lang == "hu" ? "Legtöbb" : "Best"}: ${player.bestScore}</p>
            </div>
            <button class="addback-btn small" data-index="${index}">+</button>
            <button class="remove-btn small danger" data-index="${index}">x</button>
        `;
        getMainColor(player.img).then((mainColor) => {
            element.style.outline = `1px solid ${mainColor}`;
            element.style.boxShadow = `inset .5rem .5rem 3rem ${mainColor}, 0 0 1rem ${mainColor}`;
        });
        archivedList.querySelector(".players").appendChild(element);
    });

    // Attach event listeners to remove buttons
    archivedList.querySelectorAll(".remove-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const index = parseInt(e.target.getAttribute("data-index"), 10);
            removeArchivedPlayer(index);
        });
    });
    archivedList.querySelectorAll(".addback-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
            const index = parseInt(e.target.getAttribute("data-index"), 10);
            addBackArchivedPlayer(index);
        });
    });
}
function removePlayer(index) {
    // Remove player from array
    const removed = players.splice(index, 1)[0];
    archivedPlayers.push(removed);
    // Update IDs for consistency
    players.forEach((player, idx) => (player.id = idx));
    savePlayers();
    LoadLobby();
    LoadArchived();
}
function removeArchivedPlayer(index) {
    // Remove player from array
    archivedPlayers.splice(index, 1);
    savePlayers();
    LoadLobby();
    LoadArchived();
}
function addBackArchivedPlayer(index) {
    const pl = archivedPlayers.splice(index, 1)[0];
    players.push(pl);
    players.forEach((player, idx) => (player.id = idx));
    savePlayers();
    LoadLobby();
    LoadArchived();
}

function removeAllPlayers() {
    const res = confirm("Are you sure?");
    if (res) {
        archivedPlayers = [];
        players = [];
        savePlayers();
        LoadLobby();
        LoadArchived();
    }
}

//get an avg rgb of an image
async function getMainColor(imageUrl) {
    // Create an image element
    const img = new Image();

    // Set up CORS to avoid cross-origin issues
    img.crossOrigin = "Anonymous";

    return new Promise((resolve) => {
        img.onload = () => {
            // Create a canvas element to analyze the image
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            canvas.width = img.width;
            canvas.height = img.height;

            // Draw the image onto the canvas
            ctx.drawImage(img, 0, 0, img.width, img.height);

            // Get the image data from the canvas
            const imageData = ctx.getImageData(0, 0, img.width, img.height);
            const data = imageData.data;

            // Variables to store the sum of RGB values
            let r = 0,
                g = 0,
                b = 0;
            const totalPixels = img.width * img.height;

            // Loop through all pixels to calculate the average color
            for (let i = 0; i < data.length; i += 4) {
                r += data[i]; // Red channel
                g += data[i + 1]; // Green channel
                b += data[i + 2]; // Blue channel
            }

            // Calculate the average RGB values
            r = Math.floor(r / totalPixels);
            g = Math.floor(g / totalPixels);
            b = Math.floor(b / totalPixels);

            // Return the main color as an RGB string
            resolve(`rgba(${r}, ${g}, ${b}, .8)`);
        };

        // Set the image URL
        img.src = imageUrl;
    });
}

//difficulty
const difficultyOptions = document.querySelectorAll(".difficulty-option");
const savedDifficultyText = document.getElementById("savedDifficulty");
let savedDifficulty = localStorage.getItem("difficulty");
// Load saved difficulty
if (!localStorage.getItem("difficulty")) {
 savedDifficulty= 1
localStorage.setItem("difficulty", savedDifficulty);
}
document.querySelector(`.difficulty-option[data-value="${savedDifficulty}"]`).classList.add("selected");

difficultyOptions.forEach((option) => {
    option.addEventListener("click", () => {
        const selectedDifficulty = option.getAttribute("data-value");
        let prog = false;
        players.forEach((player) => {
        if (player.score > 0) {
            prog = true;
        }
    });
                difficultyOptions.forEach((opt) => opt.classList.remove("selected"));
                option.classList.add("selected");
                localStorage.setItem("difficulty", selectedDifficulty);
                startGameBtn.style.display = "none";
            
    });
});

//resume etc
const startGameBtn = document.querySelector(".startGame");

startGameBtn.addEventListener("click", () => {
    savePlayers();
    GoTo("game.html");
});
//new game btn

document.querySelector(".newGame").addEventListener("click", () => {
    const difficulty = parseInt(localStorage.getItem("difficulty")) || 0;
    if (players.length < 2) {
        alert("Add at least 2 players to start the game");
        openWindow(".players-panel");
        return;
    }

    // Perk handling logic based on localStorage
    const perksBackup = localStorage.getItem("perksBeforeCrazy");

    if (difficulty === 3) {
        // --- STARTING CRAZY MODE ---
        // If there's no backup, create one from the current perks
        if (!perksBackup) {
            const currentPerks = {};
            players.forEach((p) => {
                currentPerks[p.id] = p.perks;
            });
            localStorage.setItem("perksBeforeCrazy", JSON.stringify(currentPerks));
        }
    } else {
        // --- STARTING NORMAL MODE ---
        // If a backup exists, it means we're switching back from crazy mode
        if (perksBackup) {
            const restoredPerks = JSON.parse(perksBackup);
            players.forEach((player) => {
                if (restoredPerks.hasOwnProperty(player.id)) {
                    player.perks = restoredPerks[player.id];
                }
            });
            // Clean up the backup, as we are now back to a normal state
            localStorage.removeItem("perksBeforeCrazy");
        }
    }

    if (difficulty < 2) {
        players.forEach((player) => {
            player.score = 0;
            let years = [getRandomYear(), getRandomYear(), getRandomYear()];
            years = years.sort((a, b) => a - b);
            player.cards = [0, { year: years[0], song: "Starter;Card" }, 0, { year: years[1], song: "Starter;Card" }, 0, { year: years[2], song: "Starter;Card" }, 0];

            player.availPerks = 12;
            player.isScoredPrev = false;
        });
    } else if (difficulty == 2) {
        players.forEach((player) => {
            player.score = 0;
            let years = [getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear()];
            years = years.sort((a, b) => a - b);
            player.cards = [
                0,
                { year: years[0], song: "Starter;Card" },
                0,
                { year: years[1], song: "Starter;Card" },
                0,
                { year: years[2], song: "Starter;Card" },
                0,
                { year: years[3], song: "Starter;Card" },
                0,
                { year: years[4], song: "Starter;Card" },
                0,
                { year: years[5], song: "Starter;Card" },
                0,
            ];
            player.availPerks = 6;
            player.isScoredPrev = false;
        });
    } else if (difficulty == 3) {
        players.forEach((player) => {
            player.perks = 100; // Set perks to 100 for crazy mode
            player.score = 0;
            let years = [getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear(), getRandomYear()];
            years = years.sort((a, b) => a - b);
            player.cards = [
                0,
                { year: years[0], song: "Starter;Card" },
                0,
                { year: years[1], song: "Starter;Card" },
                0,
                { year: years[2], song: "Starter;Card" },
                0,
                { year: years[3], song: "Starter;Card" },
                0,
                { year: years[4], song: "Starter;Card" },
                0,
                { year: years[5], song: "Starter;Card" },
                0,
            ];
            player.availPerks = 6;
            player.isScoredPrev = false;
        });
    }
    currentPlayer = 0;
    localStorage.setItem("progress", parseInt(1));
    savePlayers();
    GoTo("game.html");
});
document.querySelector(".resetGame").addEventListener("click", () => {
    const res = confirm("Are you sure?");
    if (res) localStorage.clear();
    else return;
    GoTo("index.html");
});

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (file) {
        readFileAndFetchQueries(file);
    }
}
//get data from file
async function readFileAndFetchQueries(file) {
    const fileContent = await file.text();
    const queries = fileContent
        .split("\n")
        .map((query) => query.trim())
        .filter((query) => query.length > 0);

    //save to local
    localStorage.setItem("selectedQueries", JSON.stringify(queries));
}

document.querySelector(".songsBtn").addEventListener("click", () => {
    GoTo("songlist.html");
});
document.querySelector("#rounds").addEventListener("change", (e) => {
    localStorage.setItem("rounds", parseInt(e.target.value));
});
function lessGraphicsMode() {
    if (!localStorage.getItem("lessGraphicsMode")) {
        localStorage.setItem("lessGraphicsMode", "true");
    } else localStorage.removeItem("lessGraphicsMode");
    GoTo("index.html");
}
function lightMode() {
    if (!localStorage.getItem("lightMode")) {
        localStorage.setItem("lightMode", "true");
    } else localStorage.removeItem("lightMode");
    GoTo("index.html");
}

//import,export
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");

exportBtn.addEventListener("click", () => {
    const data = { ...localStorage };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "localStorage-backup.json";
    a.click();

    URL.revokeObjectURL(url);
});

importBtn.addEventListener("click", () => {
    importFile.click();
});

importFile.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (typeof data === "object" && data !== null) {
                Object.keys(data).forEach((key) => {
                    localStorage.setItem(key, data[key]);
                });
                alert("LocalStorage imported! Reloading...");
                location.reload();
            } else {
                alert("Invalid JSON format.");
            }
        } catch (err) {
            alert("Error parsing JSON: " + err.message);
        }
    };
    reader.readAsText(file);
});
function RedirectMobile() {
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
        if (confirm("Do you want to connect from this device?")) {
            window.location.href = "/client.html";
        }
    }
}

function CheckAllGameProgress() {
    if (parseInt(localStorage.getItem("allGameProgress")) > 5) {
        document.querySelector("button.gift").classList.remove("hidden");
    }
}
//show fun mode
document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() === "f") {
        document.querySelector("button.gift").classList.remove("hidden");
    }
});

function loadInfo() {
    document.querySelector(".info-panel .inner").innerHTML = `
    <p>All fully played rounds: ${localStorage.getItem("allGameProgress")}</p>
            <p>Songs until repeats: ${JSON.parse(localStorage.getItem("availableSongs") || 0).length}</p>
            <p>Songs saved: ${JSON.parse(localStorage.getItem("savedSongs") || 0).length}</p>
            <p>Songs in game: ${JSON.parse(localStorage.getItem("selectedSongs") ||0).length}</p>
            <p>Saved players: ${JSON.parse(localStorage.getItem("archivedPlayers")||0).length + JSON.parse(localStorage.getItem("players")).length}</p>
            <p>Game version: ${localStorage.getItem("gty-ver")}</p>
            <p></p>
    `;
}

// Load players on page load
const menuSong = new Audio("media/bgmusic.mp3");
window.onload = function () {
    loadPlayers();
    LoadArchived();
    loadLeaderBoard();
    startGameBtn.style.display = "none";
    players.forEach((player) => {
        if (player.score > 0) {
            startGameBtn.style.display = "flex";
        }
    });
    Log("players loaded");
    menuSong.volume = 0;
    menuSong.loop = true;
    menuSong.play();
    const fadeAudio = setInterval(() => {
        if (menuSong.currentTime <= 5) {
            menuSong.volume += 0.1;
        }

        if (menuSong.volume > VOLUME - 0.01) {
            clearInterval(fadeAudio);
        }
    }, 100);
    initializeHost();
    RedirectMobile();
    CheckAllGameProgress();

    HideLoader();
};
