// WebSocket based realtime transport.
// The game logic still runs in the host browser for this first migration step,
// but phones no longer connect directly to the host with PeerJS/WebRTC.

let hostPeer;
let lobbyCode;
let hostSocket = null;
let hostSocketUrl;

const WS_OPEN = 1;

function getRealtimeServerUrl() {
    const code = String(lobbyCode || localStorage.getItem("permanentRoomCode") || "");
    return window.getGuessTheYearSocketUrl(code);
}

class EventConnection {
    constructor(peerId, sendFn, closeFn) {
        this.peer = peerId;
        this.open = true;
        this._handlers = { open: [], data: [], close: [], error: [] };
        this._sendFn = sendFn;
        this._closeFn = closeFn;
    }

    on(event, handler) {
        if (!this._handlers[event]) this._handlers[event] = [];
        this._handlers[event].push(handler);
        return this;
    }

    send(data) {
        if (!this.open) return false;
        try {
            this._sendFn(data);
            return true;
        } catch (err) {
            this._emit("error", err);
            return false;
        }
    }

    close() {
        if (!this.open) return;
        this.open = false;
        try { this._closeFn?.(); } catch (_) { }
        this._emit("close");
    }

    _emit(event, value) {
        (this._handlers[event] || []).slice().forEach(handler => {
            try { handler(value); } catch (err) { console.error(`Connection ${event} handler failed`, err); }
        });
    }
}

class HostRealtime {
    constructor() {
        this.open = false;
        this.destroyed = false;
        this.connections = {};
        this._handlers = { open: [], connection: [], disconnected: [], error: [] };
    }

    on(event, handler) {
        if (!this._handlers[event]) this._handlers[event] = [];
        this._handlers[event].push(handler);
        return this;
    }

    _emit(event, value) {
        (this._handlers[event] || []).slice().forEach(handler => {
            try { handler(value); } catch (err) { console.error(`Host ${event} handler failed`, err); }
        });
    }

    connect(clientId) {
        if (!hostSocket || hostSocket.readyState !== WS_OPEN) {
            throw new Error("Host realtime socket is not connected.");
        }

        let conn = this._getConnection(clientId);
        if (conn && conn.open) return conn;

        conn = this._createConnection(clientId);
        this.connections[clientId] = [conn];
        return conn;
    }

    _getConnection(clientId) {
        const list = this.connections[clientId] || [];
        return list.find(c => c && c.open) || null;
    }

    _createConnection(clientId) {
        const sendFn = (payload) => {
            if (!hostSocket || hostSocket.readyState !== WS_OPEN) throw new Error("Host socket is closed");
            hostSocket.send(JSON.stringify({
                action: "TO_CLIENT",
                clientId,
                payload,
            }));
        };

        return new EventConnection(
            clientId,
            sendFn,
            () => {
                try {
                    if (hostSocket?.readyState === WS_OPEN) {
                        hostSocket.send(JSON.stringify({ action: "DISCONNECT_CLIENT", clientId }));
                    }
                } catch (_) { }
            }
        );
    }

    _acceptClient(clientId, resume = false) {
        const old = this._getConnection(clientId);
        if (old) {
            return old;
        }

        const conn = this._createConnection(clientId);
        this.connections[clientId] = [conn];
        bindLobbyConnection(conn);
        this._emit("connection", conn);

        // The underlying WS connection already exists, so emulate PeerJS's open event.
        queueMicrotask(() => conn._emit("open"));

        if (resume) {
            // No special action needed here. The host's normal LOGIN flow will
            // re-associate the player with this new connection.
        }
        return conn;
    }

    _clientMessage(clientId, payload) {
        const conn = this._getConnection(clientId) || this._acceptClient(clientId, true);
        conn._emit("data", payload);
    }

    _clientDisconnected(clientId) {
        const list = this.connections[clientId] || [];
        list.forEach(conn => {
            if (conn.open) conn.close();
        });
        delete this.connections[clientId];
    }

    destroy() {
        this.destroyed = true;
        this.open = false;
        try { hostSocket?.close(); } catch (_) { }
        Object.values(this.connections).flat().forEach(c => c.close());
        this.connections = {};
    }
}

function initializeLobbyCode() {
    let storedCode = localStorage.getItem("permanentRoomCode");
    if (!storedCode) {
        storedCode = Math.floor(1000 + Math.random() * 9000);
        localStorage.setItem("permanentRoomCode", storedCode);
    }
    lobbyCode = storedCode;
    window.lobbyCode = lobbyCode;
}

function initHost() {
    if (hostPeer?.open && !hostPeer.destroyed && hostSocket?.readyState === WS_OPEN) return;

    if (hostPeer) {
        try { hostPeer.destroy(); } catch (_) { }
    }

    hostPeer = new HostRealtime();
    window.hostPeer = hostPeer;
    hostSocketUrl = getRealtimeServerUrl();

    connectHostSocket();
}

function connectHostSocket() {
    try {
        hostSocket = new WebSocket(hostSocketUrl);
    } catch (err) {
        console.error("WebSocket létrehozási hiba:", err);
        hostPeer._emit("error", err);
        setTimeout(connectHostSocket, 2000);
        return;
    }

    hostSocket.addEventListener("open", () => {
        hostPeer.open = true;
        console.log("Host realtime kapcsolat létrejött. Kód:", lobbyCode);

        hostSocket.send(JSON.stringify({
            action: "HELLO",
            role: "host",
            roomCode: String(lobbyCode),
        }));

        const codeDisplay = document.querySelector(".code-window");
        if (codeDisplay) {
            const clientUrl = `${location.origin}/client.html?roomCode=${encodeURIComponent(lobbyCode)}`;
            codeDisplay.innerHTML = `<div class="flex"><img onclick="openWindow('.qr')" id="qrKep" src="" alt="QR code loading..."><div>
            <h1 class="hostcode">${lobbyCode}</h1>
            <button onclick='generateNewCode()' class="refresh-code">↻</button>
            <p><b>Connect from device:</b><br><a href="${clientUrl}" target="_blank" rel="noopener">${location.host}</a></p></div>
            `;
            GenQR();
        }

        hostPeer._emit("open", String(lobbyCode));
    });

    hostSocket.addEventListener("message", (event) => {
        let message;
        try { message = JSON.parse(event.data); } catch (_) { return; }

        switch (message.type) {
            case "HOST_READY":
                // Server sends the currently connected controller client IDs so a
                // reloaded host can immediately restore connection objects.
                (message.clients || []).forEach(clientId => {
                    hostPeer._acceptClient(clientId, true);
                });
                break;
            case "CLIENT_CONNECTED":
                hostPeer._acceptClient(message.clientId, true);
                break;
            case "CLIENT_MESSAGE":
                hostPeer._clientMessage(message.clientId, message.payload);
                break;
            case "CLIENT_DISCONNECTED":
                hostPeer._clientDisconnected(message.clientId);
                break;
            case "SERVER_ERROR":
                console.error("Realtime szerver hiba:", message.message);
                hostPeer._emit("error", new Error(message.message));
                break;
        }
    });

    hostSocket.addEventListener("close", () => {
        hostPeer.open = false;
        hostPeer._emit("disconnected");
        // Exponential-ish retry while the host page remains open.
        setTimeout(() => {
            if (!hostPeer.destroyed) connectHostSocket();
        }, 1500);
    });

    hostSocket.addEventListener("error", (err) => {
        console.error("Host WebSocket hiba:", err);
        hostPeer._emit("error", err);
    });
}

function sendPlayerListTo(conn) {
    if (conn?.open) {
        const list = getPublicPlayerList();
        const gameInProgress = window.location.pathname.includes("game");
        conn.send({ type: "PLAYER_LIST", list, gameInProgress });
    }
}

function broadcastPlayerList() {
    const list = getPublicPlayerList();
    const gameInProgress = window.location.pathname.includes("game");
    let count = 0;

    if (!hostPeer?.connections) return;
    Object.values(hostPeer.connections).forEach((conns) => {
        conns.forEach((conn) => {
            if (!conn?.open) return;
            conn.send({ type: "PLAYER_LIST", list, gameInProgress });
            count++;
        });
    });
    console.log(`Lista kiküldve ${count} kliensnek.`);
}

function getPublicPlayerList() {
    return players.map((p) => ({
        name: p.name,
        img: p.img,
        taken: !!(p.connection && p.connection.open),
    }));
}

function handlePhoneLogin(playerName, connection) {
    const player = players.find((p) => p.name.toLowerCase() === playerName.toLowerCase());

    if (!player) {
        connection.send({ type: "WAIT", message: "No player with this name." });
        sendPlayerListTo(connection);
        return;
    }

    if (player.connection === connection) {
        if (typeof updateLobbyStatus === "function") updateLobbyStatus(player, true);
        if (typeof updateGameStatus === "function") updateGameStatus(player, true);
        connection.send({
            type: "WAIT",
            message: "Waiting for game...",
            playerData: { name: player.name, img: player.img, perks: player.perks },
        });
        if (window.location.pathname.includes("game")) {
            sendOptionsToPhone(player);
        }
        return;
    }

    if (player.connection && player.connection.open && player.connection !== connection) {
        player.connection.close();
    }

    player.connection = connection;
    player.mobileId = connection.peer;
    connection._sessionBound = true;

    if (typeof updateLobbyStatus === "function") updateLobbyStatus(player, true);
    if (typeof updateGameStatus === "function") updateGameStatus(player, true);

    setTimeout(() => broadcastPlayerList(), 100);

    connection.send({
        type: "WAIT",
        message: "Waiting for game...",
        playerData: { name: player.name, img: player.img, perks: player.perks },
    });

    setupHostConnection(connection, player);
}

function updateLobbyStatus(player, isOnline) {
    if (typeof LoadLobby === "function") {
        const index = players.indexOf(player);
        if (index === -1) return;
        const dot = document.getElementById(`lobby-dot-${index}`);
        if (dot) dot.classList.toggle("online", isOnline);
    }
}

function bindLobbyConnection(conn) {
    if (!conn || conn._lobbyHandlerBound) return;
    conn._lobbyHandlerBound = true;

    conn.on("data", (data) => {
        if (conn._sessionBound) return;

        if (data.type === "REQUEST_PLAYER_LIST") {
            sendPlayerListTo(conn);
            return;
        }

        if (data.type === "LOGIN") {
            handlePhoneLogin(data.name, conn);
            return;
        }

        if (data.type === "ADD_PLAYER") {
            try {
                addPlayer(data.img, data.name);
                if (typeof LoadLobby === "function") LoadLobby();
            } catch (e) {
                console.error("Error adding player:", e);
                conn.send({ type: "WAIT", message: "Could not add player." });
            }
            broadcastPlayerList();
            return;
        }

        if (data.type === "DELETE_PLAYER") {
            const index = players.findIndex((p) => p.name === data.name);
            if (index !== -1) {
                const target = players[index];
                if (target.connection?.open) {
                    target.connection.send({ type: "WAIT", message: "Player deleted." });
                    setTimeout(() => target.connection.close(), 500);
                }
                removePlayer(index);
                broadcastPlayerList();
            }
        }
    });
}

function initializeHost() {
    initializeLobbyCode();
    initHost();
}

function generateNewCode() {
    if (confirm("Biztosan új kódot generálsz? A jelenlegi játékosok kapcsolata megszakad.")) {
        const newCode = Math.floor(1000 + Math.random() * 9000);
        localStorage.setItem("permanentRoomCode", newCode);
        location.reload();
    }
}

function GenQR() {
    const randomKod = lobbyCode || localStorage.getItem("permanentRoomCode");
    if (!randomKod) return;
    const teljesUrl = `${location.origin}/client.html?roomCode=${randomKod}`;
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(teljesUrl)}`;
    const qrImg = document.getElementById("qrKep");
    if (qrImg) 
    {
        qrImg.src = qrApiUrl;
        document.getElementById("qrBig").src = qrApiUrl;
    }
}

function setupHostConnection(conn, player) {
    if (!player) return;

    const startSession = () => {
        player.connection = conn;
        updateGameStatus(player, true);

        if (window.location.pathname.includes("game")) {
            if (players[currentPlayer] && players[currentPlayer].name === player.name) {
                sendOptionsToPhone(players[currentPlayer]);
            } else if (!isWinner) {
                sendOptionsToPhone(player);
            } else {
                conn.send({ type: "WAIT", message: "Game End" });
            }
        }
    };

    if (conn.open) startSession();
    else conn.on("open", startSession);

    conn.on("data", (data) => {
        if (data.type === "REQUEST_PLAYER_LIST") {
            sendPlayerListTo(conn);
        } else if (data.type === "LOGIN") {
            handlePhoneLogin(data.name, conn);
        } else if (data.type === "ADD_PLAYER") {
            try {
                addPlayer(data.img, data.name);
                if (typeof LoadLobby === "function") LoadLobby();
            } catch (e) {
                console.error("Error adding player:", e);
            }
            broadcastPlayerList();
        } else if (data.type === "DELETE_PLAYER") {
            const index = players.findIndex((p) => p.name === data.name);
            if (index !== -1) {
                const target = players[index];
                if (target.connection?.open) {
                    target.connection.send({ type: "WAIT", message: "Player deleted." });
                    setTimeout(() => target.connection.close(), 500);
                }
                removePlayer(index);
                broadcastPlayerList();
            }
        }

        if (data.type === "ANSWER") {
            if (!timerElement.classList.contains("show") && difficulty > 0) return;
            const gapId = "g-" + data.answer;
            const gapElement = document.getElementById(gapId);
            if (player !== players[currentPlayer]) {
                if (gapElement && player.isThiefMode) {
                    const diffMult = difficulty < 2 ? 1 : 2;
                    const thiefCost = 3 * diffMult;
                    player.perks -= thiefCost;
                    player.isThiefMode = false;
                    PlaceAnswer(gapElement, true, player);
                }
            } else {
                conn.send({ type: "WAIT", message: "Waiting for game..." });
                if (gapElement) PlaceAnswer(gapElement, true, player);
            }
        }

        if (data.type === "USE_PERK") {
            if (data.id === "p4" && player !== players[currentPlayer]) {
                handleThiefAttempt(player);
                return;
            }
            const perkBtn = document.getElementById(data.id);
            if (perkBtn && !perkBtn.classList.contains("disabled")) {
                perkBtn.click();
                setTimeout(() => sendOptionsToPhone(player), 200);
            }
        }

        if (data.type === "PAUSE_GAME") {
            pauseBtn.click();
        }
        if (data.type === "CONTINUE_GAME") {
            const feedbackPanel = document.querySelector(".feedback");
            if (feedbackPanel && (feedbackPanel.style.transform === "translate(0px, 0px)" || feedbackPanel.style.transform === "translate(0, 0)")) {
                feedbackPanel.click();
            }
        }
    });

    conn.on("close", () => {
        if (player.connection === conn) {
            player.connection = null;
            if (typeof updateLobbyStatus === "function") updateLobbyStatus(player, false);
            if (typeof updateGameStatus === "function") updateGameStatus(player, false);
            broadcastPlayerList();
        }
    });

    conn.on("error", () => {
        if (player.connection === conn) {
            player.connection = null;
            if (typeof updateLobbyStatus === "function") updateLobbyStatus(player, false);
            if (typeof updateGameStatus === "function") updateGameStatus(player, false);
            broadcastPlayerList();
        }
    });
}

function showPopup(text, icon = "perk.svg") {
    const perkDiv = document.createElement("div");
    perkDiv.innerHTML += `<div class="perk-popup"><img src="../media/${icon}" alt=""><h1>${text}</h1><div class="animation ${icon == "perk.svg" ? "" : "thief"}"></div></div>`;
    document.body.appendChild(perkDiv);
    setTimeout(() => perkDiv.parentNode?.removeChild(perkDiv), 4000);
}

function handleThiefAttempt(thiefPlayer) {
    showPopup("Thief attempt!", "thief.svg");
    const activePlayer = players[currentPlayer];
    if (activePlayer.connection?.open) activePlayer.connection.send({ type: "THIEF_ALERT" });
    thiefPlayer.isThiefMode = true;
    sendOptionsToPhone(thiefPlayer);
    listPlayers();
}

function sendOptionsToPhone(player) {
    if (player.connection?.open && !isWinner) {
        const isActivePlayer = player === players[currentPlayer];
        const diffMult = difficulty < 2 ? 1 : 2;
        const thiefCost = 3 * diffMult;
        const canAffordThief = !isActivePlayer && player.perks >= thiefCost;
        const showGame = isActivePlayer || player.isThiefMode || canAffordThief;

        if (!showGame) {
            player.connection.send({ type: "WAIT", message: `${players[currentPlayer].name}'s turn` });
            return;
        }

        let timeline = [];
        if (isActivePlayer || player.isThiefMode) {
            const targetCards = players[currentPlayer].cards;
            for (let i = 0; i < targetCards.length; i++) {
                const item = targetCards[i];
                if (item === 0) timeline.push({ type: "gap", index: i });
                else timeline.push({ type: "card", year: item.year, song: item.song });
            }
        }

        let options = [];
        if (isActivePlayer) {
            options = [
                { id: "p1", cost: 1 * diffMult, label: "Memorizer", icon: "eye.svg" },
                { id: "p2", cost: 2 * diffMult, label: "Revealer", icon: "albums.svg" },
                { id: "p3", cost: 3 * diffMult, label: "Skipper", icon: "new.svg" },
            ];
        } else if (canAffordThief && !player.isThiefMode) {
            options.push({ id: "p4", cost: thiefCost, label: "Thief", icon: "thief.svg" });
        }

        player.connection.send({
            type: "GAME_DATA",
            currentSong: currentMusic ? currentMusic.albumArt : "",
            timelineData: timeline,
            playerData: { img: player.img, name: player.name },
            perkData: { points: player.perks, options },
        });

        if (player.isThiefMode) player.connection.send({ type: "THIEF_MODE_ACTIVE" });
    }
}

function updateGameStatus(player, isOnline) {
    const index = players.findIndex((p) => p.id === player.id);
    if (index === -1) return;

    const dot = document.getElementById(`game-dot-${index}`);
    if (dot) dot.classList.toggle("online", isOnline);

    if (player.id == players[currentPlayer].id && !isOnline) {
        if (!isPaused) pauseBtn.click();
    }
}
