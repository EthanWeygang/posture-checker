// The pop-up reminder window. background.js opens it with ?timer=posture|walk|eyes&message=...

const HEADLINES = {
    posture: { kicker: "Posture check", headline: "Sit tall" },
    walk: { kicker: "Time to move", headline: "Get up!" },
    eyes: { kicker: "Eye break", headline: "20 seconds" }
};

const WAVE_PATH = '<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0z"/></svg>';

// One of these is picked at random for each reminder
const BACKGROUNDS = [
    '<div class="wave"></div><div class="wave two"></div>',
    '<div class="bubble"></div><div class="bubble"></div><div class="bubble"></div><div class="bubble"></div><div class="bubble"></div>',
    '<div class="bigwave back">' + WAVE_PATH + '</div><div class="bigwave">' + WAVE_PATH + '</div>',
    '<div class="ripple"></div><div class="ripple"></div><div class="ripple"></div>'
];

const EYE_BREAK_SECONDS = 20;

document.addEventListener("DOMContentLoaded", function() {
    const params = new URLSearchParams(location.search);
    const timer = HEADLINES[params.get("timer")] ? params.get("timer") : "posture";
    const text = HEADLINES[timer];

    document.body.dataset.timer = timer;
    const chosen = parseInt(params.get("bg")); // Optional, for previewing a specific background
    document.getElementById("fx").innerHTML = BACKGROUNDS[chosen >= 0 && chosen < BACKGROUNDS.length ? chosen : Math.floor(Math.random() * BACKGROUNDS.length)];
    document.getElementById("kicker").textContent = text.kicker;
    document.getElementById("headline").textContent = text.headline;
    document.getElementById("message").textContent = params.get("message") || "";

    const doneButton = document.getElementById("donebutton");
    const secondButton = document.getElementById("secondbutton");

    chrome.storage.sync.get("soundsOn", function(result) {
        if (result.soundsOn !== false) {
            document.getElementById("alert").play().catch(function() {}); // Chrome may block autoplay; the window still shows
        }
    });

    doneButton.addEventListener("click", function() { window.close(); });

    if (timer === "eyes") {
        // Count the break down, then let them press Done. Skip closes early.
        secondButton.textContent = "Skip";
        secondButton.addEventListener("click", function() { window.close(); });
        doneButton.disabled = true;

        let left = EYE_BREAK_SECONDS;
        const headline = document.getElementById("headline");
        const countdown = setInterval(function() {
            left -= 1;
            headline.textContent = left > 0 ? left + (left === 1 ? " second" : " seconds") : "Done!";
            if (left <= 0) {
                clearInterval(countdown);
                doneButton.disabled = false;
            }
        }, 1000);
    } else {
        secondButton.textContent = "Snooze";
        secondButton.addEventListener("click", function() {
            chrome.runtime.sendMessage({snooze: true, timer: timer}, function() {
                window.close();
            });
        });
    }
});
