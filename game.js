/* =============================================
   MEMORY MATCH CARD GAME — game.js
   ============================================= */

// ── Emoji pools by difficulty ──
const EMOJI_POOL = {
    easy:   ["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼"],               // 8 pairs = 16 cards (4×4)
    medium: ["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼",
             "🦁","🐯","🦝","🐨"],                                   // 12 pairs = 24 cards (6×4)
    hard:   ["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼",
             "🦁","🐯","🦝","🐨","🐸","🐧","🦜","🦋",
             "🌸","🍎","🍕","🎸","🚀","🎃","🧸","🎯"]               // 24 pairs = 48 cards (6×8)
};

// ── DOM references ──
const gridEl       = document.getElementById("cardGrid");
const moveEl       = document.getElementById("moveCounter");
const matchEl      = document.getElementById("matchCounter");
const msgEl        = document.getElementById("gameMessage");
const restartBtn   = document.getElementById("restartGameBtn");
const timerEl      = document.getElementById("timerDisplay");
const winOverlay   = document.getElementById("winOverlay");
const winMoves     = document.getElementById("winMoves");
const winTime      = document.getElementById("winTime");
const winPlayAgain = document.getElementById("winPlayAgain");
const diffBtns     = document.querySelectorAll(".diff-btn");

// ── Game state ──
let cards         = [];
let firstIdx      = null;
let lockBoard     = false;
let moves         = 0;
let matches       = 0;
let totalPairs    = 0;
let timerInterval = null;
let seconds       = 0;
let currentDiff   = "easy";

// ── Helpers ──
function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function formatTime(s) {
    const m = Math.floor(s / 60).toString().padStart(2, "0");
    const sec = (s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
}

// ── Build deck ──
function buildDeck(difficulty) {
    const emojis = EMOJI_POOL[difficulty];
    let deck = [];
    emojis.forEach((emoji, idx) => {
        deck.push({ emoji, pairId: idx });
        deck.push({ emoji, pairId: idx });
    });
    return shuffleArray(deck).map((item, i) => ({
        id: i,
        emoji: item.emoji,
        pairId: item.pairId,
        isFlipped: false,
        isMatched: false,
        element: null
    }));
}

// ── Stats UI ──
function updateStats() {
    moveEl.textContent  = moves;
    matchEl.textContent = matches;
    // bump animation
    [moveEl, matchEl].forEach(el => {
        el.classList.remove("bump");
        void el.offsetWidth; // reflow
        el.classList.add("bump");
    });
}

// ── Timer ──
function startTimer() {
    stopTimer();
    seconds = 0;
    timerEl.textContent = "⏱ 00:00";
    timerInterval = setInterval(() => {
        seconds++;
        timerEl.textContent = "⏱ " + formatTime(seconds);
    }, 1000);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

// ── Message ──
function setMsg(text, isError = false) {
    msgEl.innerHTML = text;
    msgEl.style.color = isError ? "#ffc4a2" : "#ffefb9";
    if (!isError) {
        setTimeout(() => {
            if (msgEl.innerHTML === text) {
                msgEl.innerHTML = "✨ flip two cards to find matching pairs ✨";
                msgEl.style.color = "#ffefb9";
            }
        }, 1800);
    } else {
        setTimeout(() => {
            if (msgEl.innerHTML === text) {
                msgEl.innerHTML = "✨ flip two cards to find matching pairs ✨";
                msgEl.style.color = "#ffefb9";
            }
        }, 1200);
    }
}

// ── Render grid ──
function renderGrid() {
    gridEl.innerHTML = "";

    // Apply grid class for 6-column layouts
    gridEl.className = "memory-grid";
    if (currentDiff === "medium" || currentDiff === "hard") {
        gridEl.classList.add("grid-6");
    }

    cards.forEach((card, i) => {
        const el = document.createElement("div");
        el.className = "card";
        el.innerHTML = `
            <div class="card-back">🎴</div>
            <div class="card-front">${card.emoji}</div>
        `;
        el.addEventListener("click", () => onCardClick(i));
        card.element = el;
        gridEl.appendChild(el);
    });
}

// ── Update single card ──
function updateCard(idx) {
    const card = cards[idx];
    const el = card.element;
    if (!el) return;

    el.classList.toggle("flipped",  card.isFlipped || card.isMatched);
    el.classList.toggle("matched",  card.isMatched);
}

// ── Check match ──
function checkMatch(idxA, idxB) {
    const a = cards[idxA], b = cards[idxB];

    if (a.pairId === b.pairId) {
        a.isMatched = b.isMatched = true;
        a.isFlipped = b.isFlipped = true;
        updateCard(idxA);
        updateCard(idxB);

        matches++;
        updateStats();

        if (matches === totalPairs) {
            stopTimer();
            setTimeout(() => showWinScreen(), 600);
        } else {
            setMsg("✅ Great match! Keep going!");
        }
        return true;
    }
    return false;
}

// ── Card click handler ──
function onCardClick(idx) {
    if (lockBoard) return;

    const card = cards[idx];
    if (card.isMatched || card.isFlipped) return;
    if (firstIdx === idx) return;

    // Start timer on first click
    if (moves === 0 && firstIdx === null) startTimer();

    card.isFlipped = true;
    updateCard(idx);

    if (firstIdx === null) {
        firstIdx = idx;
        return;
    }

    // Second card clicked
    const savedFirst = firstIdx;
    firstIdx = null;
    lockBoard = true;

    moves++;
    updateStats();

    const matched = checkMatch(savedFirst, idx);

    if (matched) {
        lockBoard = false;
    } else {
        setMsg("❌ Not a match! Try again", true);

        // Shake both cards
        cards[savedFirst].element?.classList.add("shake");
        cards[idx].element?.classList.add("shake");

        setTimeout(() => {
            cards[savedFirst].isFlipped = false;
            cards[idx].isFlipped = false;
            updateCard(savedFirst);
            updateCard(idx);
            cards[savedFirst].element?.classList.remove("shake");
            cards[idx].element?.classList.remove("shake");
            lockBoard = false;
        }, 800);
    }
}

// ── Win screen ──
function showWinScreen() {
    winMoves.textContent = moves;
    winTime.textContent  = formatTime(seconds);
    winOverlay.classList.add("show");
}

// ── Init / Reset ──
function initGame() {
    stopTimer();
    winOverlay.classList.remove("show");
    firstIdx   = null;
    lockBoard  = false;
    moves      = 0;
    matches    = 0;
    seconds    = 0;
    timerEl.textContent = "⏱ 00:00";

    const emojis = EMOJI_POOL[currentDiff];
    totalPairs   = emojis.length;

    moveEl.textContent  = "0";
    matchEl.textContent = "0";
    setMsg("✨ flip two cards to find matching pairs ✨", false);

    cards = buildDeck(currentDiff);
    renderGrid();
}

// ── Difficulty buttons ──
diffBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        diffBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentDiff = btn.dataset.diff;
        initGame();
    });
});

// ── Event Listeners ──
restartBtn.addEventListener("click", initGame);
winPlayAgain.addEventListener("click", initGame);

// ── Start! ──
initGame();
