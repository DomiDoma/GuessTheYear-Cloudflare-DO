//cursor
const customCursor = document.createElement("div");
customCursor.classList.add("custom-cursor");
document.querySelector("html").appendChild(customCursor);

document.addEventListener("mousemove", (e) => {
    const rect = customCursor.getBoundingClientRect();

    const x = e.clientX;
    const y = e.clientY;

    customCursor.style.left = x + "px";
    customCursor.style.top = y + "px";
});

document.querySelectorAll("button").forEach((button) => {
    button.addEventListener("mouseenter", () => {
        customCursor.classList.add("hover");
    });
    button.addEventListener("mouseleave", () => {
        customCursor.classList.remove("hover");
    });
});


//confetti
function confetti(amount = 80) {
    const colors = [
        "#ff4757",
        "#ffa502",
        "#2ed573",
        "#1e90ff",
        "#a55eea",
        "#ff6b81"
    ];

    for (let i = 0; i < amount; i++) {
        const piece = document.createElement("div");

        piece.className = "confetti";

        piece.style.left = Math.random() * 100 + "vw";
        piece.style.top = "-20px";

        piece.style.backgroundColor =
            colors[Math.floor(Math.random() * colors.length)];

        piece.style.setProperty(
            "--x",
            (Math.random() * 300 - 150) + "px"
        );

        piece.style.setProperty(
            "--rotation",
            (Math.random() * 720 - 360) + "deg"
        );

        piece.style.animationDuration =
            (2 + Math.random() * 2) + "s";

        document.body.appendChild(piece);

        piece.addEventListener("animationend", () => {
            piece.remove();
        });
    }
}