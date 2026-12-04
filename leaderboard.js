var leaderboard = (function () {
    var STORAGE_KEY = "spherical_snake_highScore";

    var highScore = {
        set: false,
        score: 0,
        date: 0
    };

    function readStoredScore() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return;
            }
            var parsed = JSON.parse(raw);
            if (!parsed || typeof parsed.score !== "number") {
                return;
            }
            highScore.set = !!parsed.set;
            highScore.score = parsed.score;
            highScore.date = parsed.date || 0;
        } catch (e) {
            // Storage can be unavailable or contain unreadable data.
        }
    }

    function writeStoredScore() {
        try {
            if (highScore.set && highScore.score != 0) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(highScore));
            }
        } catch (e) {
            // Ignore quota and privacy-mode failures.
        }
    }

    function renderHighScore() {
        var el = document.querySelector("#high_score");
        if (!el || !highScore.set) {
            return;
        }
        el.textContent = "Local best: " + highScore.score;
    }

    readStoredScore();
    renderHighScore();

    function setScore(score) {
        if (score == 0) {
            return;
        }

        if (!highScore.set || score > highScore.score) {
            highScore.set = true;
            highScore.score = score;
            highScore.date = Date.now();
            writeStoredScore();
        }

        renderHighScore();
    }

    return {
        setScore: setScore
    };
})();
