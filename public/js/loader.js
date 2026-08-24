document.querySelector(".loader").style.background = localStorage.getItem("loaderColor");
document.querySelector(".loader").classList.add("show");
function HideLoader() {
    document.body.style.display = "flex";
    try {
    document.querySelector(".loader").removeChild(failBtn);
    } catch (e) {
        console.log("no fail button");
    }
    setTimeout(() => {
        document.querySelector(".loader").classList.remove("show");
        log.innerHTML = "";
    }, 500);
}

const lang = localStorage.getItem("lang") || "en";
function GoTo(url) {
    if (lang == "hu") {
        url = `${url.split(".")[0]}-hu.html`;
    }
    const color = getRandomDarkGradient();
    document.querySelector(".loader").style.background = color;
    localStorage.setItem("loaderColor", color);
    document.querySelector(".loader").classList.add("show");
    if (url) {
        setTimeout(() => {
            location.href = url;
        }, 500);
    }
}
const failBtn = document.createElement("button");
failBtn.textContent = "Are You Stucked?";
failBtn.addEventListener("click", () => {
    GoTo("index.html");
});
document.querySelector(".loader").appendChild(failBtn);
function getRandomDarkColor() {
    const letters = "0123456789ABCDEF";
    let color = "#";

    // Generate each color component to be in the dark range (0–128)
    for (let i = 0; i < 3; i++) {
        const value = Math.floor(Math.random() * 128); // 0–127
        const hex = value.toString(16).padStart(2, "0");
        color += hex;
    }

    return color;
}
function getRandomDarkGradient() {
    const color1 = getRandomDarkColor();
    const color2 = getRandomDarkColor();
    const angle = Math.floor(Math.random() * 360); // Random direction
    return `linear-gradient(${angle}deg, ${color1}, ${color2})`;
}
