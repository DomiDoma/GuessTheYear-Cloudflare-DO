let selectedSongs = [];
let availableSongs = [];
let nextPlayerTimeout;
let sidePanelTimeout;
let currentYear;
let currentMusic;
let song;
const menuSong = new Audio("media/bgmusic.mp3");
menuSong.loop = true;
let isWinner = false;
let perkRound = false;
let VOLUME = localStorage.getItem("volume") || 0.5;
const difficulty = parseInt(localStorage.getItem("difficulty"));
let rounds = parseInt(localStorage.getItem("rounds")) || 5;
let gameProgress = parseInt(localStorage.getItem("progress")) || 1;
let log = document.querySelector(".loader p");
function random(length) {
    if (length === 0) {
        throw new Error("Array cannot be empty");
    }
    return Math.floor(Math.random() * length);
}
const hueBG = document.querySelector(".bg");
const musicDisk = document.querySelector(".musicDisk");
const musicTitle = document.querySelector(".musicTitle");
const timerElement = document.getElementById("timerContainer");
let countdown;
let isPlaying = false;
async function displayMusic(music) {
    song = new Audio(music.previewUrl);

    song.onerror = () => {
        console.warn("Hibás zenei link...");

        let deadLinks = JSON.parse(localStorage.getItem("deadLinks")) || [];

        if (!deadLinks.some(d => d.url === music.previewUrl)) {
            deadLinks.push({
                artist: music.artist,
                name: music.name,
                url: music.previewUrl,
                time: new Date().toLocaleString()
            });
            localStorage.setItem("deadLinks", JSON.stringify(deadLinks));
        }

        playRandomSong();
    };

    if (isWinner) song = new Audio("media/bgmusic.mp3");
    song.loop = true;
    musicDisk.style.backgroundImage = "url(" + music.albumArt + ")";
    hueBG.style.backgroundImage = "url(" + music.albumArt + ")";
    musicTitle.innerHTML = `<h1>${music.name}</h1><br><h2>${music.artist}<h2>`;
    PlaySong(song);

    listCards();

    HideLoader();
}
const progressCircle = document.getElementById("progressCircle");
const fullDash = 2 * Math.PI * 60; // Circumference = 2πr
progressCircle.style.strokeDasharray = fullDash;
progressCircle.style.strokeDashoffset = 0;
const getColor = (timeLeft, totalTime) => {
    const ratio = timeLeft / totalTime;
    const r = Math.floor(255 * (1 - ratio));
    const g = Math.floor(255 * ratio);
    return `rgb(${r},${g},0)`; // green → red
};

let totalTime = 30;
let timeLeft = totalTime;
function PlaySong(song) {
    isPlaying = true;
    song.volume = 0;
    song.play();
    const currentPlayerObj = players[currentPlayer];
    const fadeAudio = setInterval(() => {
        if (song.currentTime < 8) {
            song.volume += 0.1;
        }

        if (song.volume > VOLUME - 0.01) {
            clearInterval(fadeAudio);
        }
    }, 100);
    if (difficulty > 0) {
        timerElement.classList.add("show");
        if (!isWinner)
            countdown = setInterval(() => {
                if (isPlaying && song.currentTime > 0) {
                    timeLeft--;
                    const offset = fullDash * (1 - timeLeft / 30);
                    progressCircle.style.strokeDashoffset = offset;
                }
                progressCircle.style.stroke = getColor(timeLeft, totalTime);
                timerElement.querySelector("#timer").textContent = timeLeft;
                if (timeLeft < 20) {
                    perkRound = false;
                    currentCard.classList.remove("perk");
                }
                if (timeLeft < 6) {
                    timerElement.style.animation = "timerBlink 1s ease infinite";
                }
                if (timeLeft <= 0) {
                    clearInterval(countdown);

                    if (currentPlayerObj && currentPlayerObj.connection && currentPlayerObj.connection.open) {
                        currentPlayerObj.connection.send({ type: "WAIT", message: "Time is up!" });
                    }
                    PlaceAnswer(cardsContainer.querySelector(".gap"), false);
                    timerElement.style.animation = "";
                    timerElement.classList.remove("show");
                }
            }, 1000);
    }
    //IF FAIL
    const autoPlayFail = document.querySelector(".autoPlayFail");
    setTimeout(() => {
        if (!song.currentTime > 0) {
            autoPlayFail.style.transform = "translatex(-50%) scale(1)";
            setTimeout(() => {
                autoPlayFail.style.transform = " translatex(-50%) scale(0)";
            }, 10000);
            //isPlaying = false;
        }
    }, 10000);
}
async function displayMusic(music) {
    song = new Audio(music.previewUrl);
    if (isWinner) song = new Audio("media/bgmusic.mp3");
    song.loop = true;

    musicDisk.style.backgroundImage = "url(" + music.albumArt + ")";
    hueBG.style.backgroundImage = "url(" + music.albumArt + ")";
    musicTitle.innerHTML = `<h1>${music.name}</h1><br><h2>${music.artist}<h2>`;

    PlaySong(song);

    listCards();

    HideLoader();
}
async function loadImage(imageUrl) {
    let img;
    const imageLoadPromise = new Promise((resolve) => {
        img = new Image();
        img.onload = resolve;
        img.src = imageUrl;
    });

    await imageLoadPromise;
    return img;
}

// Load saved songs from localStorage
function loadSavedSongs() {
    selectedSongs = JSON.parse(localStorage.getItem("selectedSongs")) || [];
    if (selectedSongs.length === 0) {
        Log("No saved songs found. Loading default list.");
        fetchAndStorePrivateFile(fileUrl, "savedSongs");
        fetchAndStorePrivateFile(fileUrl, "selectedSongs");
    }

    availableSongs = JSON.parse(localStorage.getItem("availableSongs")) || [];
}
//default list download
const fileUrl = "/default_list.json";

async function fetchAndStorePrivateFile(url, storageKey) {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const fileContent = await response.text();
        localStorage.setItem(storageKey, fileContent);
        GoTo("game.html");
    } catch (error) {
        console.error("Failed to fetch and store the file:", error);
    }
}

// Function to select a random song
function playRandomSong() {
    if (selectedSongs.length === 0) {
        Log("No songs available.");
        return;
    }

    if (availableSongs.length === 0) {
        // Reset used songs if all have been used
        availableSongs = selectedSongs;
        Log("All songs have been played. Resetting list.");
    }

    // Choose a random song from available songs
    currentMusic = availableSongs[random(availableSongs.length)];
    availableSongs = availableSongs.filter((song) => song !== currentMusic);

    localStorage.setItem("availableSongs", JSON.stringify(availableSongs));

    currentYear = currentMusic.releaseDate;
    displayMusic(currentMusic);
}

// Handle player data and navigation
let players = [];
let currentPlayer = 0;
let isTransitioning = false;
function NextPlayer() {
    if (isTransitioning) return; // prevent double call
    isTransitioning = true;
    console.log(isTransitioning);

    if (!isDoubt) {
        currentPlayer = (currentPlayer + 1) % players.length;
        if (currentPlayer === 0) {
            gameProgress++; // Increase round only when all players finish their turns
        }
    }

    savePlayers();
    //GoTo("game.html");
    startNextRound();
}
function startNextRound() {
    clearTimeout(nextPlayerTimeout);
    clearTimeout(sidePanelTimeout);
    isTransitioning = false;
    isDoubt = false;
    perkRound = false;
    timeLeft = totalTime;
    isPlayerScored = false;

    // 1. Megállítjuk az előző zenét
    if (song) {
        song.pause();
        song.currentTime = 0;
    }

    // 2. UI alapállapotba állítása
    document.querySelector(".flexer").classList.remove("hide");
    document.querySelector(".perksPanel").style.transform = "scale(1)";
    document.querySelector(".sidePanel .active").scrollIntoView();

    musicSection.classList.remove("show");
    musicSection.querySelector(".blur").classList.remove("show");
    musicTitle.classList.remove("show");

    feedback.style.transform = "translate(0px, 10rem)";
    fbProgress.classList.remove("anim");

    doubtBtn.classList.remove("active");
    goToSongBtn.forEach((btn) => btn.classList.remove("active"));
    endBG.style.opacity = "0";

    // 3. Kártyák területének takarítása
    cardsContainer.innerHTML = "";
    cardsContainer.classList.remove("set");
    cardsContainer.style.pointerEvents = "all";

    currentCard.classList.remove("good", "wrong", "perk", "animateCard");
    currentCardText.classList.remove("animateText");
    currentCard.style.display = "flex";

    // 4. Állapotok és játékosadatok frissítése a Hoston
    CheckProgress();
    listPlayers();
    updatePerkPanel();

    // 5. Következő dal betöltése kaartyakkal
    playRandomSong();
    resetCurrentCardPos();

    // 6. KOMMUNIKÁCIÓ A KLIENSEKKEL
    players.forEach(p => {
        if (p.connection && p.connection.open) {
            // A sendOptionsToPhone automatikusan eldönti:
            // - Ha ő a soron lévő (currentPlayer), elküldi neki az új kártyákat 
            // - Ha más jön, átrakja őt a várakozó (WAIT) képernyőre
            sendOptionsToPhone(p);
        }
    });
}

function savePlayers() {
    const playersToSave = players.map((player) => {
        const copy = { ...player }; // Másolat készítése
        delete copy.connection; // A connection törlése a mentendő adatból
        delete copy.isThiefMode;
        return copy;
    });
    localStorage.setItem("players", JSON.stringify(playersToSave));
    localStorage.setItem("current", JSON.stringify(currentPlayer));
    localStorage.setItem("progress", JSON.stringify(gameProgress));
    localStorage.setItem("rounds", parseInt(rounds));
    Log("saving players");
}

function loadPlayers() {
    const storedPlayers = localStorage.getItem("players");
    if (storedPlayers) {
        players = JSON.parse(storedPlayers);
    } else Log("No players. Go to home screen or try to reload");
    currentPlayer = parseInt(localStorage.getItem("current")) || 0;
}

const playerList = document.querySelector(".sidePanel .players");
function listPlayers() {
    playerList.innerHTML = "";
    players.forEach((player, index) => {
        const playerItem = document.createElement("div");
        playerItem.classList.add("player");
        playerItem.classList.add("glow");
        if (player.id == currentPlayer) playerItem.classList.add("active");
        if (player.isThiefMode) playerItem.classList.add("thief");
        const isOnline = player.connection && player.connection.open;
        playerItem.innerHTML = `
    <img src="${player.img}" alt="${player.name}">
    <div class="player-info">
        <h3>${player.name}
        <span id="game-dot-${index}" class="status-dot ${isOnline ? "online" : ""}"></span>
        </h3>
        <p>
            <span class="score">${player.score} ${lang === "hu" ? "pont" : "points"}</span>
            ${player.perks > 0
                ? `
                <span class="perks">
                    <span>${player.perks}</span>
                    <img class="perkicon" src="../media/perk.svg" alt="">
                </span>
            `
                : ""
            }
        </p>
    </div>
`;

        console.log(`${player.id}-${player.name}`);
        playerList.appendChild(playerItem);
    });
}
//perks
function handlePerk(event) {
    const buttonId = event.target.id;
    const pp = players[currentPlayer];
    switch (buttonId) {
        case "p1":
            if (pp.score < 1) {
                return;
            }
            document.querySelectorAll(".card").forEach((item) => {
                item.classList.add("showSong");
            });
            pp.perks -= difficulty < 2 ? buttonId[1] : buttonId[1] * 2;
            event.target.classList.add("disabled");
            break;
        case "p2":
            musicSection.querySelector(".blur").classList.add("show");
            musicTitle.classList.add("show");
            pp.perks -= difficulty < 2 ? buttonId[1] : buttonId[1] * 2;
            event.target.classList.add("disabled");
            break;
        case "p3":
            pp.perks -= difficulty < 2 ? buttonId[1] : buttonId[1] * 2;
            event.target.classList.add("disabled");
            savePlayers();
            setTimeout(() => {
                startNextRound();
            }, 500);
            break;
        default:
    }
    //updatePerkPanel();
    listPlayers();
    savePlayers();
}

const perkBtns = document.querySelectorAll(".perkbtn");
function updatePerkPanel() {
    perkBtns.forEach((button) => {
        const cost = difficulty < 2 ? parseInt(button.id[1]) : parseInt(button.id[1]) * 2;

        button.querySelector(".info .perk-amount").textContent = cost;

        if (players[currentPlayer].perks < cost) {
            button.classList.add("disabled");
        } else {
            button.classList.remove("disabled");
        }

        button.addEventListener("click", handlePerk);
    });
}

const musicSection = document.querySelector(".musicSection");
const cardsSection = document.querySelector(".cardSection");
const cardsContainer = document.querySelector(".cards");
const currentCard = document.createElement("div");
const currentCardText = document.createElement("div");
const body = document.querySelector("body");
currentCard.classList.add("card");
currentCard.classList.add("current");
currentCard.appendChild(currentCardText);

function listCards() {
    //perk card
    if (isPerkRound()) {
        perkRound = true;
        currentCard.classList.add("perk");
    }
    //
    currentCardText.textContent = currentYear;
    const cp = players[currentPlayer];
    let i = 0;
    let cardCount = 0;
    cp.cards.forEach((item) => {
        if (item === 0) {
            const gap = document.createElement("div");
            gap.textContent = "•";
            gap.classList.add("gap");
            gap.id = "g-" + i;
            cardsContainer.appendChild(gap);
            i += 2;
        } else if (typeof item === "object" && item.year) {
            const card = document.createElement("div");
            card.classList.add("card");
            card.classList.add("glow");
            card.innerHTML = `<p>${item.year}</p><p class="data">${item.song.split(";")[0]}</p><p class="data">${item.song.split(";")[1]}</p>`;

            //
            card.dataset.songInfo = item.song || "";

            cardsContainer.appendChild(card);
            cardCount++;
        }
    });

    cardsContainer.appendChild(currentCard);

    document.querySelectorAll(".gap").forEach((gap) => {
        gap.addEventListener("click", () => {
            PlaceAnswer(gap, true);
        });
    });

    cardsSection.addEventListener("mouseleave", () => {
        resetCurrentCardPos();
    });

    cardsSection.addEventListener("mousemove", (event) => {
        currentCard.style.transition = "none";
        const mouseX = event.clientX;
        const mouseY = event.clientY;
        currentCard.style.left = `${mouseX - currentCard.offsetWidth / 2}px`;
        currentCard.style.top = `${mouseY - currentCard.offsetHeight / 2}px`;
    });

}
function isPerkRound() {
    return players[currentPlayer].isScoredPrev && players[currentPlayer].availPerks > 0;
}

function PlaceAnswer(gap, isAnswered, answerer = players[currentPlayer]) {
    gap.style.transition = "none";
    gap.style.width = "1rem";
    cardsContainer.style.pointerEvents = "none";
    const rect = gap.getBoundingClientRect();
    currentCard.style.left = rect.left + 15 + "px";
    currentCard.style.top = rect.top + "px";
    currentCardText.classList.add("animateText");
    currentCard.classList.add("animateCard");
    cardsContainer.insertBefore(currentCard, gap.nextElementSibling);
    cardsContainer.classList.add("set");
    clearInterval(countdown);
    timerElement.classList.remove("show");
    checkYear(parseInt(gap.id.split("-")[1]), players[currentPlayer], isAnswered, answerer);
}

function resetCurrentCardPos() {
    currentCard.style.transition = ".2s ease";
    const rect = cardsSection.getBoundingClientRect();
    currentCard.style.left = rect.left + rect.width / 2 - currentCard.offsetWidth / 2 + "px";
    currentCard.style.top = rect.top + rect.height / 2 - currentCard.offsetHeight / 2 + "px";
}

const feedback = document.querySelector(".feedback");
const fbProgress = document.querySelector(".feedback .progress");

feedback.addEventListener("click", () => {
    NextPlayer();
});
let isPlayerScored = false;
function checkYear(id, cp, isAnswered, answerer) {
    players.forEach((p) => (p.isThiefMode = false));
    currentCard.classList.remove("perk");
    const before = cp.cards[id - 1]?.year ?? null;
    const after = cp.cards[id + 1]?.year ?? null;
    const nextplayer = currentPlayer == players.length - 1 || players.length == 1 ? players[0] : players[currentPlayer + 1];
    feedback.querySelector(".player").innerHTML = `<img src="${nextplayer.img}"><h2>${nextplayer.name}${lang == "hu" ? " jön" : "'s turn"}</h2>`;

    if (isAnswered) {
        if ((!before && currentYear <= after) || (!after && currentYear >= before) || (currentYear <= after && currentYear >= before)) {
            GoodAnswer(answerer);
        } else WrongAnswer(answerer);
    } else NoAnswer();
    let scoreboard = [...players].sort((a, b) => b.score - a.score);
    if (gameProgress >= rounds && currentPlayer === players.length - 1) {
        if (scoreboard[0].score > scoreboard[1].score) {
            feedback.querySelector(".player").innerHTML = `<img src="${scoreboard[0].img}"><h2>${lang == "hu" ? "Győztes hírdetés" : "Announce Winner"}</h2>`;
            players.forEach((p) => {
                if (p.connection && p.connection.open) {
                    p.connection.send({ type: "WAIT", message: `Announce Winner` });
                }
            });
        }
    }

    //show disk
    musicSection.classList.add("show");
    musicSection.querySelector(".blur").classList.add("show");
    musicTitle.classList.add("show");
    feedback.style.transform = "translate(0,0)";
    fbProgress.classList.add("anim");
    if (isAnswered) doubtBtn.classList.add("active");
    goToSongBtn.forEach((btn) => btn.classList.add("active"));

    players.forEach(p => {
        if (p.connection && p.connection.open) {
            p.connection.send({ type: "SHOW_CONTINUE" });
        }
    });

    //sidepanel hide
    clearTimeout(sidePanelTimeout);
    sidePanelTimeout = setTimeout(() => {
        document.querySelector(".flexer").classList.add("hide");
        document.querySelector(".perksPanel").style.transform = "scale(0)";
    }, 2000);
    clearTimeout(nextPlayerTimeout);
    nextPlayerTimeout = setTimeout(() => {
        if (!isDoubt && !isPaused) NextPlayer();
    }, 10000);
}
const endBG = document.querySelector(".endbg");
function GoodAnswer(winnerPlayer = players[currentPlayer]) {
    isPlayerScored = true;
    currentCard.classList.add("good");
    currentCard.dataset.songInfo = currentMusic.artist + ";" + currentMusic.name;
    const player = players[currentPlayer];
    //player.score++;
    winnerPlayer.score++;
    players.forEach((p) => {
        if (p.connection && p.connection.open) {
            if (p.id !== currentPlayer) {
                p.connection.send({ type: "WAIT", message: `${winnerPlayer.name} was correct`, color: "green" });
            } else {
                p.connection.send({ type: "WAIT", message: `Correct!`, color: "green" });
            }
        }
    });

    /* if (winnerPlayer !== players[currentPlayer]) {
        winnerPlayer.perks -= 4 * difficulty;
    } */

    if (winnerPlayer.bestScore < winnerPlayer.score) {
        winnerPlayer.bestScore = winnerPlayer.score;
    }

    winnerPlayer.isScoredPrev = true;
    if (perkRound) {
        winnerPlayer.perks++;
        if (winnerPlayer.availPerks > 0) winnerPlayer.availPerks--;
        const perkDiv = document.createElement("div");
        perkDiv.innerHTML += `<div class="perk-popup">
            <img src="../media/perk.svg" alt="">
            <h1>Perk Gained</h1>
            <div class="animation"></div>
        </div>`;
        body.appendChild(perkDiv);
    }
    listPlayers();
    //player.cards = [];

    if (winnerPlayer === players[currentPlayer]) {
        winnerPlayer.cards = []; // Törlés CSAK itt, a feltételen belül!

        let arr = [];
        cardsContainer.querySelectorAll(".card").forEach((div) => {
            arr.push({
                year: parseInt(div.textContent.slice(0, 4)),
                song: div.dataset.songInfo || "",
            });
        });

        arr.sort((a, b) => a.year - b.year);

        arr.forEach((entry) => {
            winnerPlayer.cards.push(0);
            winnerPlayer.cards.push(entry);
        });
        winnerPlayer.cards.push(0);
    }

    document.querySelector(".sidePanel .active").classList.add("blink");
    if (winnerPlayer !== players[currentPlayer]) {
        feedback.querySelector("h1").textContent = `${winnerPlayer.name} stole!`;
        players.forEach((p) => {
            if (p.connection && p.connection.open) {
                if (p.id == currentPlayer) {
                    p.connection.send({ type: "WAIT", message: `${winnerPlayer.name} stole!`, color: "red" });
                } else {
                    p.connection.send({ type: "WAIT", message: `Correct!`, color: "green" });
                }
            }
        });
    } else {
        feedback.querySelector("h1").textContent = lang == "hu" ? "Helyes" : "Correct";

        players.forEach((p) => {
            if (p.connection && p.connection.open) {
                p.connection.send({ type: "WAIT", message: `Correct!`, color: "green" });
            }
        });
    }
    endBG.style.background = "rgba(0, 255, 123, 0.5)";
    endBG.style.opacity = "1";
}

function WrongAnswer(answerer) {
    players[currentPlayer].isScoredPrev = false;
    currentCard.classList.add("wrong");
    feedback.querySelector("h1").textContent = lang == "hu" ? "Helytelen" : "Incorrect";
    endBG.style.background = "rgba(255, 89, 0, 0.3)";
    endBG.style.opacity = "1";
    players.forEach((p) => {
        if (p.connection && p.connection.open) {
            if (p.id !== currentPlayer) {
                p.connection.send({ type: "WAIT", message: `${answerer.name} was wrong`, color: "red" });
            } else {
                p.connection.send({ type: "WAIT", message: `Wrong!`, color: "red" });
            }
        }
    });
    if (answerer !== players[currentPlayer]) {
        feedback.querySelector("h1").textContent = "Thief failed!";
        players[currentPlayer].score++;
        players.forEach((p) => {
            if (p.connection && p.connection.open) {
                if (p.id !== currentPlayer) {
                    p.connection.send({ type: "WAIT", message: `Wrong!`, color: "red" });
                } else {
                    p.connection.send({ type: "WAIT", message: `Thief failed! ${players[currentPlayer].name} gets a point.`, color: "yellow" });
                }
            }
        });
    }
}
function NoAnswer() {
    players[currentPlayer].isScoredPrev = false;
    currentCard.style.display = "none";
    feedback.querySelector("h1").textContent = lang == "hu" ? "Lejárt" : "Time's up";
    endBG.style.background = "rgba(255, 89, 0, 0.3)";
    endBG.style.opacity = "1";
    if (difficulty == 2) {
        if (players[currentPlayer].score > 0) players[currentPlayer].score--;
        listPlayers();
        document.querySelector(".sidePanel .active").classList.add("redblink");
    }
}

document.querySelector(".exitBtn").addEventListener("click", () => {
    GoTo("index.html");
});
const pauseBtn = document.querySelector(".pauseBtn");
const pauseMenu = document.querySelector(".pauseMenu");
let isPaused = false;
let remainingTime;

pauseBtn.addEventListener("click", () => {
    if (isWinner) return;
    if (!isPaused) {
        song.pause();
        setTimeout(() => {
            if (isPaused) {
                menuSong.play();
                menuSong.volume = 0;
                const fadeAudio = setInterval(() => {
                    menuSong.volume += 0.01;
                    console.log(menuSong.volume);
                    if (menuSong.volume > VOLUME - 0.01) {
                        clearInterval(fadeAudio);
                    }
                }, 100);
            }
        }, 2000);
        clearInterval(countdown);
        remainingTime = parseInt(timerElement.querySelector("#timer").textContent);
        openWindow(".pauseMenu");
        startPauseLogoAnimation();
        pauseBtn.innerHTML = `<img src="../media/continue.svg" alt="">${lang == "hu" ? "Folytat" : "Resume"}`;
    } else {
        song.play();
        menuSong.pause();
        if (difficulty > 0 && !isWinner) {
            countdown = setInterval(() => {
                if (remainingTime > 0) {
                    remainingTime--;
                    const offset = fullDash * (1 - remainingTime / 30);
                    progressCircle.style.strokeDashoffset = offset;
                    timerElement.querySelector("#timer").textContent = remainingTime;
                    progressCircle.style.stroke = getColor(remainingTime, totalTime);
                    if (remainingTime < 6) {
                        timerElement.style.animation = "timerBlink 1s ease infinite";
                    }
                    if (remainingTime < 20) {
                        perkRound = false;
                        currentCard.classList.remove("perk");
                    }

                    if (remainingTime <= 0) {
                        clearInterval(countdown);
                        PlaceAnswer(cardsContainer.querySelector(".gap"), false);
                        timerElement.style.animation = "";
                        timerElement.classList.remove("show");
                    }
                }
            }, 1000);
        }
        closeWindow(".pauseMenu");
        stopPauseLogoAnimation();
        pauseBtn.innerHTML = `<img src="../media/pauseb.svg" alt="">${lang == "hu" ? "Szünet" : "Pause"}`;
    }
    isPaused = !isPaused;
});
document.addEventListener("keydown", (e) => {
    if (e.code=== "Space") {
        pauseBtn.click();
        console.log("Space pressed");
    }
});

function Log(text) {
    log.innerHTML += "<br>" + text;
}

const doubtBtn = document.querySelector(".doubt-btn");
let isDoubt = false;
doubtBtn.addEventListener("click", () => {
    isDoubt = true;
    const query = currentMusic.artist + " " + currentMusic.name + " release year";
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
    openWindow(".doubt-panel");
    document.querySelector(".doubt-panel .doubt-yes").addEventListener("click", () => {
        const input = document.querySelector(".doubt-panel .doubt-input").value;

        if (input && input !== currentYear) {
            if (isPlayerScored) {
                const player = players.find((player) => player.id === currentPlayer);
                player.cards = player.cards.filter((a) => a !== currentCard);
                if (player.score > 0) {
                    player.score--;
                }
            }
            selectedSongs.find((song) => song.name === currentMusic.name).releaseDate = input;
            selectedSongs.find((song) => song.name === currentMusic.name).isWrong = true;
            currentMusic.releaseDate = input;
            currentCard.style.display = "none";
            feedback.querySelector(".player").innerHTML = `
                <img src="${players[currentPlayer].img}">
                <h2>${lang == "hu" ? "Új dal neki: " : "New Song for"} ${players[currentPlayer].name}</h2>`;
            feedback.querySelector("h1").textContent = lang == "hu" ? "Mentve" : "Year Saved";
            endBG.style.background = "rgba( 0, 0, 255, 0.5)";
            localStorage.setItem("selectedSongs", JSON.stringify(selectedSongs));
            closeWindow(".doubt-panel");
        }
    });
    document.querySelector(".doubt-panel .doubt-no").addEventListener("click", () => {
        closeWindow(".doubt-panel");
        isDoubt = false;
    });
    window.open(url, "_blank");
});
const goToSongBtn = document.querySelectorAll(".go-to-song-btn");
goToSongBtn.forEach((btn) => {
    btn.addEventListener("click", (e) => {
        const query = currentMusic.artist + " " + currentMusic.name;
        let url = `https://music.apple.com/us/search?term=${encodeURIComponent(query)}`;
        if (btn.classList.contains("yt")) url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
        window.open(url);
    });
});
function CheckProgress() {
    if (gameProgress > rounds) {
        document.querySelector(".gameProgress").innerHTML = lang == "hu" ? "Döntetlen" : `Was a Tie`;
    } else if (gameProgress == rounds) {
        document.querySelector(".gameProgress").innerHTML = lang == "hu" ? "Döntő" : `Final Round`;
    } else {
        document.querySelector(".gameProgress").innerHTML = `${lang == "hu" ? "Kör:" : "Round"} ${gameProgress} <span style="opacity:0.5">/ ${rounds}</span>`;
    }
    if (gameProgress == 1) {
        cardsContainer.innerHTML += lang == "hu" ? `<h2 class='hint'>Kattints valamelyik pöttyre a kártya elhelyezéséhez</h2>` : `<h2 class='hint'>Move or click above one of the dots</h2>`;
    }
    if (gameProgress == rounds + 1 && currentPlayer == 0) {
        cardsContainer.innerHTML += lang == "hu" ? `<h2 class='hint'>Extra kör amíg döntetlen</h2>` : "<h2 class='hint'>Extra rounds until there is one winner</h2>";
    }
    if (gameProgress > rounds && currentPlayer === 0) {
        HandleWinner();
    }
}

function HandleWinner() {
    let scoreboard = [...players].sort((a, b) => b.score - a.score);
    if (scoreboard[0].score > scoreboard[1].score) {
        isWinner = true;

        const winner = scoreboard[0];
        scoreboard.splice(0, 1);
        document.querySelector(".winner img").src = winner.img;
        document.querySelector(".winner .name").textContent = winner.name;
        document.querySelector(".winner .score").textContent = winner.score + ` ${lang == "hu" ? "pont" : "points"}`;
        const playersDiv = document.querySelector(".winnerPanel .players");
        let counter = 2;

        let prevScore = scoreboard[0].score;
        scoreboard.forEach((player) => {
            if (player.score < prevScore) {
                counter++;
                prevScore = player.score;
            }
            const playerItem = document.createElement("div");
            playerItem.classList.add("player");
            playerItem.innerHTML = `
                    <div class="topbanner">#${counter}</div>
                        <img src="${player.img}" alt="${player.name}">
                        <div class="player-info">
                            <h3>${player.name}</h3>
                            <h3 style="opacity:0.5">${player.score} ${lang == "hu" ? "pont" : "points"}</h3>
                        </div>
                    `;
            playersDiv.appendChild(playerItem);
        });
        //
        document.querySelector(".winnerPanel").classList.add("show");
        document.querySelector(".winnerPanel").onclick = () => {
            confetti(100);
        };
        document.querySelectorAll(".winnerPanel .winner *").forEach(e => {
            e.classList.add("anim");
        });
        setTimeout(() => {
            if (!localStorage.getItem("lessGraphicsMode"))confetti(100);
        }, 1000);
        pauseBtn.style.display = "none";
        gameProgress = 1;
        let allGameProgress = parseInt(localStorage.getItem("allGameProgress")) || 0;
        allGameProgress++;
        localStorage.setItem("allGameProgress", allGameProgress);
        localStorage.setItem("progress", parseInt(gameProgress));
    }
}
//new game btn
document.querySelectorAll(".newGame").forEach((btn) =>
    btn.addEventListener("click", () => {
        if (difficulty < 2) {
            players.forEach((player) => {
                player.score = 0;
                let years = [getRandomYear(), getRandomYear(), getRandomYear()];
                years = years.sort((a, b) => a - b);
                player.cards = [0, { year: years[0], song: "Starter;Card" }, 0, { year: years[1], song: "Starter;Card" }, 0, { year: years[2], song: "Starter;Card" }, 0];
                player.availPerks = 6;
                player.isScoredPrev = false;
            });
        } else {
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
                player.availPerks = 3;
                player.isScoredPrev = false;
            });
        }
        gameProgress = 1;
        currentPlayer = 0;
        savePlayers();
        GoTo("game.html");
    })
);

function getRandomYear() {
    const y = new Date().getFullYear();
    return (randomYear = Math.floor(Math.random() * (y - 1980 + 1)) + 1980);
}

/* function updatePhoneDisplay(playerIndex) {
    players.forEach((p) => {
        if (p.connection && p.connection.open) {
            p.connection.send({ type: "WAIT", message: `${players[playerIndex].name}'s turn.` });
        }
    });

    const currentPlayer = players[playerIndex];

    const yearButtons = Array.from(document.querySelectorAll(".guess-btn, .year-btn"));
    const currentOptions = yearButtons.map((btn) => btn.innerText);

    if (currentPlayer.connection && currentPlayer.connection.open && currentOptions.length > 0) {
        currentPlayer.connection.send({
            type: "SHOW_CARDS",
            years: currentOptions,
        });
    }
} */

// Ezt hívja meg a Lobby.js, amikor adat jön a PeerJS-en
function handlePhoneAnswer(peerId, answerYear) {
    const player = players.find((p) => p.connection && p.connection.peer === peerId);

    if (player) {
        const buttons = Array.from(document.querySelectorAll("button"));
        const targetBtn = buttons.find((b) => b.innerText.includes(answerYear));

        if (targetBtn) {
            targetBtn.click();
        }
    }
}

//pause menu dvd alike
const pauseLogo = document.querySelector(".pause-logo");
const pauseArea = document.querySelector(".pause-logo-container");

let logoX = 20;
let logoY = 20;

let velocityX = 1.5;
let velocityY = 1.2;

let animationFrame = null;

function animatePauseLogo() {
    if (!pauseMenu || !pauseLogo || !pauseArea) return;

    // end anim
    if (getComputedStyle(pauseMenu).display === "none") {
        animationFrame = null;
        pauseLogo.style.visibility = "hidden";
        return;
    }

    pauseLogo.style.visibility = "visible";

    const areaWidth = pauseArea.clientWidth;
    const areaHeight = pauseArea.clientHeight;

    const logoWidth = pauseLogo.offsetWidth;
    const logoHeight = pauseLogo.offsetHeight;

    logoX += velocityX;
    logoY += velocityY;

    // Bal / jobb fal
    if (logoX <= 0) {
        logoX = 0;
        velocityX *= -1;
        changeLogoColor();
    }

    if (logoX + logoWidth >= areaWidth) {
        logoX = areaWidth - logoWidth;
        velocityX *= -1;
        changeLogoColor();
    }

    // Felső / alsó fal
    if (logoY <= 0) {
        logoY = 0;
        velocityY *= -1;
        changeLogoColor();
    }

    if (logoY + logoHeight >= areaHeight) {
        logoY = areaHeight - logoHeight;
        velocityY *= -1;
        changeLogoColor();
    }

    pauseLogo.style.transform = `translate(${logoX}px, ${logoY}px)`;

    animationFrame = requestAnimationFrame(animatePauseLogo);
}

function startPauseLogoAnimation() {
    if (animationFrame !== null) return;

    pauseLogo.style.visibility = "visible";
    animationFrame = requestAnimationFrame(animatePauseLogo);
}

function stopPauseLogoAnimation() {
    if (animationFrame !== null) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }

    pauseLogo.style.visibility = "hidden";
}
function changeLogoColor() {
    const hue = Math.floor(Math.random() * 360);
    pauseLogo.style.filter = `hue-rotate(${hue}deg)`;
}



window.onload = async function () {
    loadSavedSongs(); // Load songs from localStorage
    loadPlayers(); // Load players
    initializeHost(); // Initialize the persistent PeerJS connection
    listPlayers(); // List players
    updatePerkPanel();
    CheckProgress();
    Log("players loaded");
    playRandomSong(); // Load a random music track
    Log("song loaded");
    Log("cards loaded");
    resetCurrentCardPos();

    console.log(localStorage.getItem("difficulty"));
    HideLoader();
};
