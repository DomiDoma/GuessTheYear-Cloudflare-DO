// GuessTheYear realtime endpoint.
// Production: the Worker and static site use the same origin, so no hardcoded
// server URL is necessary. Local development uses Wrangler on :8787 by default.
window.getGuessTheYearSocketUrl = function getGuessTheYearSocketUrl(roomCode) {
    const explicit = window.GUESS_THE_YEAR_SOCKET_URL;
    if (explicit) {
        const separator = explicit.includes("?") ? "&" : "?";
        return `${explicit}${separator}roomCode=${encodeURIComponent(roomCode)}`;
    }

    const isLocal = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const host = isLocal ? `${location.hostname}:8787` : location.host;
    return `${protocol}//${host}/__socket?roomCode=${encodeURIComponent(roomCode)}`;
};
