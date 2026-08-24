VERSION = "0.6";

const ver = localStorage.getItem("gty-ver");
if (!ver || ver != VERSION) {
    if (confirm("Game has been updated and needs to reset. ")) {
        localStorage.clear();
        localStorage.setItem("gty-ver", VERSION);
        setTimeout(() => {
            GoTo("index.html");
        }, 1000);
    }
}
if (localStorage.getItem("lessGraphicsMode")) {
    const style = document.createElement("style");
    style.textContent = `
  * {
    box-shadow: none !important;
}
.hueRotate,.bg{
display:none;
}
.musicDisk{
    animation: none !important;
}
    .blur {
     backdrop-filter: brightness(0) !important;
    }
    .blur.show {
     backdrop-filter: none !important;
    }
.window{
background-color: black;
backdrop-filter: none;
}
`;
    document.head.appendChild(style);
    document.querySelector(".lessGraphicsMode").textContent = t("better_graphics");
    document.querySelector(".gp-hint").textContent = "";
}
if (localStorage.getItem("lightMode")) {
    const style = document.createElement("style");
    style.textContent = `
  html,
.player img:not(.perkicon),
.leaderboard img,
.images img,
video,
.musicDisk{
    filter:invert() hue-rotate(180deg);
}
.winner > img{
    filter: none !important;
    filter: invert() hue-rotate(180deg) !important;
}
`;
    document.head.appendChild(style);
}
