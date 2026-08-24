const fader = document.createElement("div");
fader.classList.add("faderbg");
fader.addEventListener("click", () => {
    document.querySelectorAll(".window.open").forEach((w) => {
        w.classList.remove("open");
        document.body.removeChild(fader);
    });
});
function openWindow(window) {
    document.querySelector(window).classList.add("open");
    document.body.appendChild(fader);
}
function closeWindow(window) {
    document.querySelector(window).classList.remove("open");
    document.body.removeChild(fader);
}
