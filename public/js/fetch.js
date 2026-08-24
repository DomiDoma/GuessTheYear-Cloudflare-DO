document.addEventListener("DOMContentLoaded", () => {
    const searchBox = document.getElementById("searchBox");
    const searchButton = document.getElementById("searchButton");
    const resultsContainer = document.getElementById("results");
    const savedSongsContainer = document.getElementById("savedResultsContainer");
    /* const saveAllButton = document.getElementById("saveAllButton"); */
    const decadeCounterDisplay = document.getElementById("decadeCounterDisplay");
    const loadingIndicator = document.getElementById("loadingIndicator");

    const exportFilteredButton = document.getElementById("exportFilteredButton");
    let savedSongs = [];
    let filteredSongs = [];
    let selectedSongs = JSON.parse(localStorage.getItem("selectedSongs")) || [];
    let availableSongs = JSON.parse(localStorage.getItem("availableSongs")) || [];
    let fetchResults = [];
    const LOCAL_STORAGE_KEY = "savedSongs";
    const FILTER_STORAGE_KEYS = {
        genres: "genreFilters",
        decades: "decadeFilters",
    };
    let currentAudio = null;

    let decadeCounter = {
        "1910s": 0,
        "1920s": 0,
        "1930s": 0,
        "1940s": 0,
        "1950s": 0,
        "1960s": 0,
        "1970s": 0,
        "1980s": 0,
        "1990s": 0,
        "2000s": 0,
        "2010s": 0,
        "2020s": 0,
    };
    const songStats = document.querySelector(".song-stats");

    function loadSongs() {
        Log("Loading songs");
        savedSongs = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY)) || [];
        filteredSongs = [...savedSongs];
        savedSongsContainer.innerHTML = "";

        decadeCounter = {
            "1910s": 0,
            "1920s": 0,
            "1930s": 0,
            "1940s": 0,
            "1950s": 0,
            "1960s": 0,
            "1970s": 0,
            "1980s": 0,
            "1990s": 0,
            "2000s": 0,
            "2010s": 0,
            "2020s": 0,
        };

        savedSongs.forEach((result) => {
            appendSong(result, true, savedSongsContainer);
            updateDecadeCounter(result.releaseDate);
        });

        displayDecadeCounters();
        updateSelectedSongs();
    }

    function appendSong({ name, artist, albumArt, previewUrl, releaseDate, genre, isWrong }, isSaved = false, container = resultsContainer) {
        const li = document.createElement("li");
        const img = document.createElement("img");
        const info = document.createElement("div");
        const playButton = document.createElement("button");
        const actionButton = document.createElement("button");

        img.src = albumArt;
        img.alt = `${name} cover`;
        img.classList.add("album-art");

        info.classList.add("info");
        info.innerHTML = `
            <strong>${name}</strong>
            <p>${artist} <span> - </span><span class="year" contenteditable="true">${releaseDate}</span></p>
            `;

        info.querySelector("p .year").addEventListener("input", (e) => {
            savedSongs.find((song) => song.name === name).releaseDate = e.target.textContent;
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedSongs));
        });

        playButton.textContent = "▶";
        playButton.classList.add("play-btn", "small");
        playButton.addEventListener("click", () => {
            if (currentAudio) {
                currentAudio.pause();
                currentAudio = null;
                playButton.textContent = "▶";
            } else {
                currentAudio = new Audio(previewUrl);
                currentAudio.play();
                playButton.textContent = "⏸";
                currentAudio.addEventListener("ended", () => {
                    playButton.textContent = "▶";
                    currentAudio = null;
                });
            }
        });

        actionButton.textContent = isSaved ? "-" : "+";
        actionButton.classList.add("action-btn", "small");
        actionButton.addEventListener("click", () => {
            if (isSaved) {
                removeSong(name);
                savedSongsContainer.innerHTML = "";
                loadSongs();
            } else {
                saveSong({ name, artist, albumArt, previewUrl, releaseDate, genre });
            }
        });

        li.appendChild(img);
        li.appendChild(info);
        li.appendChild(playButton);
        li.appendChild(actionButton);
        if (isWrong) li.classList.add("wrong");
        container.appendChild(li);
    }

    function saveSong({ name, artist, albumArt, previewUrl, releaseDate, genre }) {
        const songExists = savedSongs.some((result) => result.name === name && result.artist === artist);
        if (!songExists) {
            savedSongs.push({ name, artist, albumArt, previewUrl, releaseDate, genre });
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(savedSongs));
            updateDecadeCounter(releaseDate);
            appendSong({ name, artist, albumArt, previewUrl, releaseDate, genre }, true, savedSongsContainer);
            displayDecadeCounters();
            updateSelectedSongs();
        }
    }

    function removeSong(name) {
        const updatedSongs = savedSongs.filter((result) => result.name !== name);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedSongs));

        decadeCounter = {
            "1910s": 0,
            "1920s": 0,
            "1930s": 0,
            "1940s": 0,
            "1950s": 0,
            "1960s": 0,
            "1970s": 0,
            "1980s": 0,
            "1990s": 0,
            "2000s": 0,
            "2010s": 0,
            "2020s": 0,
        };

        updatedSongs.forEach((song) => updateDecadeCounter(song.releaseDate));
        savedSongs = updatedSongs;

        savedSongsContainer.innerHTML = "";
        loadSongs();
        displayDecadeCounters();
    }

    function updateDecadeCounter(releaseDate) {
        const decadeLabel = getSongDecadeLabel(releaseDate);
        if (decadeCounter[decadeLabel]) {
            decadeCounter[decadeLabel]++;
        } else {
            decadeCounter[decadeLabel] = 1;
        }
    }

    function displayDecadeCounters() {
        decadeCounterDisplay.innerHTML = "";

        const savedGenreFilters = JSON.parse(localStorage.getItem(FILTER_STORAGE_KEYS.genres)) || [];
        const savedDecadeFilters = JSON.parse(localStorage.getItem(FILTER_STORAGE_KEYS.decades)) || [];

        // --- Decades ---
        const decadeContainer = document.createElement("div");
        decadeContainer.classList.add("decadeContainer");

        const selectAllDecades = document.createElement("label");
        selectAllDecades.innerHTML = `<input type="checkbox" id="selectAllDecades"> Select All`;
        decadeContainer.appendChild(selectAllDecades);

        const allDecades = ["Other", "1920s", "1930s", "1940s", "1950s", "1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s", "2030s"];

        allDecades.forEach((decade) => {
            const count = decadeCounter[decade] || 0;
            const checked = savedDecadeFilters.length === 0 || savedDecadeFilters.includes(decade);
            const label = document.createElement("label");
            label.innerHTML = `<input type="checkbox" class="decade-filter" value="${decade}" ${checked ? "checked" : ""}> ${decade} (${count})`;
            decadeContainer.appendChild(label);
        });

        decadeCounterDisplay.appendChild(decadeContainer);

        // --- Genres ---
        const genres = [...new Set(savedSongs.map((song) => song.genre).filter(Boolean))].sort();
        const genreCounts = genres.reduce((acc, genre) => {
            acc[genre] = savedSongs.filter((song) => song.genre === genre).length;
            return acc;
        }, {});

        const genreContainer = document.createElement("div");
        genreContainer.classList.add("genreContainer");

        const selectAllGenres = document.createElement("label");
        selectAllGenres.innerHTML = `<input type="checkbox" id="selectAllGenres"> Select All`;
        genreContainer.appendChild(selectAllGenres);

        genres.forEach((genre) => {
            const count = genreCounts[genre] || 0;
            const checked = savedGenreFilters.length === 0 || savedGenreFilters.includes(genre);
            const label = document.createElement("label");
            label.innerHTML = `<input type="checkbox" class="genre-filter" value="${genre}" ${checked ? "checked" : ""}> ${genre} (${count})`;
            genreContainer.appendChild(label);
        });

        decadeCounterDisplay.appendChild(genreContainer);

        updateStats();

        // Re-add event listeners
        document.querySelectorAll(".decade-filter, .genre-filter").forEach((cb) => {
            cb.addEventListener("change", () => {
                saveFilterStates();
                updateSelectedSongs();
            });
        });

        // Select All logic
        document.getElementById("selectAllDecades").addEventListener("change", (e) => {
            const checked = e.target.checked;
            document.querySelectorAll(".decade-filter").forEach((cb) => (cb.checked = checked));
            saveFilterStates();
            updateSelectedSongs();
        });

        document.getElementById("selectAllGenres").addEventListener("change", (e) => {
            const checked = e.target.checked;
            document.querySelectorAll(".genre-filter").forEach((cb) => (cb.checked = checked));
            saveFilterStates();
            updateSelectedSongs();
        });

        syncSelectAllCheckbox("decade-filter", "selectAllDecades");
        syncSelectAllCheckbox("genre-filter", "selectAllGenres");
    }

    function updateStats() {
        let used = 0;
        if (availableSongs.length) {
            used = savedSongs.length - availableSongs.length;
        }
        songStats.innerHTML = `${lang == "hu" ? "Összes Zene" : "All Added songs"}: ${savedSongs.length} <br>${lang == "hu" ? "Kiválasztott Zenék" : "Selected Songs"}: ${selectedSongs.length}<br>${
            lang == "hu" ? "Ebből Elhangzott" : "Used songs"
        }: ${used}`;
    }

    function updateSelectedSongs() {
        const selectedDecades = [...document.querySelectorAll(".decade-filter:checked")].map((cb) => cb.value);
        const selectedGenres = [...document.querySelectorAll(".genre-filter:checked")].map((cb) => cb.value);

        selectedSongs = savedSongs.filter((song) => {
            const decade = getSongDecadeLabel(song.releaseDate);

            return selectedDecades.includes(decade) && selectedGenres.includes(song.genre);
        });

        savedSongsContainer.innerHTML = "";
        selectedSongs.forEach((song) => appendSong(song, true, savedSongsContainer));
        updateStats();
        localStorage.setItem("selectedSongs", JSON.stringify(selectedSongs));
    }
    function getSongDecadeLabel(releaseDate) {
        const decade = Math.floor(releaseDate / 10) * 10;
        return decade < 1920 ? "Other" : `${decade}s`;
    }

    function saveFilterStates() {
        const selectedGenres = [...document.querySelectorAll(".genre-filter:checked")].map((cb) => cb.value);
        const selectedDecades = [...document.querySelectorAll(".decade-filter:checked")].map((cb) => cb.value);
        localStorage.setItem(FILTER_STORAGE_KEYS.genres, JSON.stringify(selectedGenres));
        localStorage.setItem(FILTER_STORAGE_KEYS.decades, JSON.stringify(selectedDecades));
        localStorage.removeItem("availableSongs");
    }

    function syncSelectAllCheckbox(childClass, selectAllId) {
        const checkboxes = [...document.querySelectorAll(`.${childClass}`)];
        const allChecked = checkboxes.every((cb) => cb.checked);
        const selectAll = document.getElementById(selectAllId);
        if (selectAll) selectAll.checked = allChecked;

        // Re-sync if user manually changes any checkbox
        checkboxes.forEach((cb) => {
            cb.addEventListener("change", () => {
                const allChecked = checkboxes.every((box) => box.checked);
                selectAll.checked = allChecked;
            });
        });
    }

    async function fetchSongs(query, limit = 50) {
        try {
            let results = [];
            let offset = 0;
            const unwantedWords = ["mashup", "mix", "cover", "instrumental", "karaoke", "acoustic", "live"];

            // Deduplikáció: Előadó + Cím kombináció követése
            const seenSongs = new Set();

            // Biztonsági korlát (maximum ennyi dalt nézünk át összesen)
            const maxOffset = 600;

            // DÖNTÉS: Melyik boltban keressünk?
            // Ha a játék nyelve magyar ('hu'), akkor a MAGYAR boltot (HU) használjuk.
            // (Ez tartalmazza a nemzetközi zenéket ÉS a magyarokat is.)
            // Ha más nyelv van, akkor az AMERIKAI (US) boltot, ami a legnagyobb nemzetközi adatbázis.
            const countryCode = "HU";

            // Logoljuk ki a konzolra, hogy lássuk, mi történik
            console.log(`Searching iTunes in store: ${countryCode} for query: ${query}`);

            while (results.length < limit && offset < maxOffset) {
                // Egy kéréssel 200 adatot kérünk le (ez a leghatékonyabb)
                const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=200&offset=${offset}&country=${countryCode}`;

                const response = await fetch(url);
                const data = await response.json();

                if (data.results.length === 0) break;

                for (const result of data.results) {
                    if (results.length >= limit) break;

                    const songName = result.trackName;
                    const artistName = result.artistName;

                    // Egyedi azonosító generálása
                    const uniqueId = `${artistName.toLowerCase()}|${songName.toLowerCase()}`;

                    // Tiltott szavak ellenőrzése
                    const isUnwanted = unwantedWords.some((word) => songName.toLowerCase().includes(word));

                    if (!seenSongs.has(uniqueId) && !isUnwanted) {
                        seenSongs.add(uniqueId);

                        results.push({
                            name: songName,
                            artist: artistName,
                            albumArt: result.artworkUrl100.replace("100x100bb", "1000x1000bb"), // Nagy felbontású kép
                            previewUrl: result.previewUrl,
                            releaseDate: result.releaseDate.split("-")[0],
                            genre: result.primaryGenreName || "Unknown",
                        });
                    }
                }

                offset += 200;
            }

            // Rendezés kiadási év szerint
            results.sort((a, b) => a.releaseDate - b.releaseDate);
            return results;
        } catch (error) {
            console.error("Error fetching songs:", error);
            return [];
        }
    }

    searchButton.addEventListener("click", () => {
        SearchFunction();
    });
    searchBox.addEventListener("keydown", (e) => {
        if (e.key === "Enter") SearchFunction();
    });

    async function SearchFunction() {
        const query = searchBox.value.trim();
        if (query === "") return;
        resultsContainer.innerHTML = "";
        loadingIndicator.querySelector("p").innerHTML = "";
        loadingIndicator.style.display = "block";

        fetchResults = await fetchSongs(query, 50);
        Log("Fetching songs");

        if (fetchResults.length === 0) {
            loadingIndicator.querySelector("p").innerHTML = lang == "hu" ? "Nincs találat" : "No results found.";
        } else {
            fetchResults.forEach((result) => {
                appendSong(result, false, resultsContainer);
            });
            loadingIndicator.style.display = "none";
        }
    }

    /* saveAllButton.addEventListener("click", () => {
        fetchResults.forEach((song) => {
            saveSong(song);
        });
    }); */

    loadSongs();

    document.getElementById("sortAZ").addEventListener("click", () => {
        savedSongs.sort((a, b) => a.name.localeCompare(b.name));
        refreshSavedSongs();
    });

    document.getElementById("sortYear").addEventListener("click", () => {
        savedSongs.sort((a, b) => (a.releaseDate || 0) - (b.releaseDate || 0));
        refreshSavedSongs();
    });

    document.getElementById("sortIsWrong").addEventListener("click", () => {
        savedSongs.sort((a, b) => (b.isWrong ? 1 : 0) - (a.isWrong ? 1 : 0));
        refreshSavedSongs();
    });

    document.getElementById("filterSearch").addEventListener("input", (event) => {
        const searchTerm = event.target.value.toLowerCase();
        filterSongs(searchTerm);
    });

    function filterSongs(searchTerm) {
        savedSongsContainer.innerHTML = "";
        savedSongs
            .filter(
                (song) =>
                    song.name.toLowerCase().includes(searchTerm) ||
                    song.artist.toLowerCase().includes(searchTerm) ||
                    (song.releaseDate && song.releaseDate.toString().includes(searchTerm)) ||
                    (song.genre && song.genre.toLowerCase().includes(searchTerm))
            )
            .forEach((song) => appendSong(song, true, savedSongsContainer));
    }

    function refreshSavedSongs() {
        savedSongsContainer.innerHTML = "";
        savedSongs.forEach((song) => appendSong(song, true, savedSongsContainer));
    }

    const exportButton = document.getElementById("exportButton");
    const importButton = document.getElementById("importButton");
    const importFileInput = document.getElementById("importFileInput");

    exportButton.addEventListener("click", () => {
        const dataStr = JSON.stringify(savedSongs, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "saved_songs.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });
    exportFilteredButton.addEventListener("click", () => {
        const dataStr = JSON.stringify(filteredSongs, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "filtered_songs.json";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });

    importButton.addEventListener("click", () => {
        importFileInput.click();
    });

    importFileInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const importedSongs = JSON.parse(e.target.result);
                    if (Array.isArray(importedSongs)) {
                        importedSongs.forEach((song) => {
                            if (!savedSongs.some((s) => s.name === song.name && s.artist === song.artist)) {
                                saveSong(song);
                            }
                        });
                        alert("Songs imported successfully!");
                        loadSongs();
                    } else {
                        alert("Invalid file format. Please upload a valid JSON file.");
                    }
                } catch (err) {
                    alert("Error reading the file. Please upload a valid JSON file.");
                }
            };
            reader.readAsText(file);
        }
    });
});

const fileUrl = "/default_list.json";

async function fetchAndStorePrivateFile(url, storageKey) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        const fileContent = await response.text();
        Log("Importing default songlist");
        localStorage.setItem(storageKey, fileContent);
        GoTo("songlist.html");
    } catch (error) {
        console.error("Failed to fetch and store the file:", error);
    }
}

document.getElementById("importDefButton").addEventListener("click", () => {
    if (confirm("Replace current list with default list?")) {
        fetchAndStorePrivateFile(fileUrl, "savedSongs");
        Log("Importing default songlist");
    }
});

document.getElementById("removeSongsBtn").addEventListener("click", () => {
    localStorage.removeItem("savedSongs");
    localStorage.removeItem("availableSongs");
    localStorage.removeItem("selectedSongs");
    GoTo("songlist.html");
});

function Log(text) {
    document.querySelector(".loader p").innerHTML += "<br>" + text;
}

window.addEventListener("DOMContentLoaded", () => {
    HideLoader();
});
