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
