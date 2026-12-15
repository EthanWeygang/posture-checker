const RING_LENGTH = 289; // Circumference of the progress ring (2 * PI * 46)

// Each tab has its own alarm, presets and storage keys. Posture keeps the original
// key names so existing users' settings carry over. Must match TIMERS in background.js.
const TIMERS = {
    posture: { alarm: "Posture Alarm", started: "started", slider: "sliderval", chips: [15, 20, 30, 45], max: 60, fallback: 20 },
    walk: { alarm: "Walk Alarm", started: "walkStarted", slider: "walkSliderval", chips: [30, 45, 60, 90], max: 120, fallback: 60 },
    eyes: { alarm: "Eyes Alarm", started: "eyesStarted", slider: "eyesSliderval", chips: [15, 20, 30], max: 60, fallback: 20 }
};

$(document).ready(function() {
    // Use the published store ID so this also works when testing an unpacked build.
    $("#reviewlink").attr("href", "https://chromewebstore.google.com/detail/posture-checker/pgdiaifhpkncmcbbpmidjbebohbdjggb/reviews?hl=en-GB");
    $(document).on("click", "#reviewlink", function(){
        void track("review_clicked", "popup");
    });
    $(document).on("click", "#coffeelink", function(){
        void track("coffee_clicked", "popup");
    });

    let tab = "posture";
    let running = false;
    let ticker = null;
    const minutes = {}; // Chosen interval per tab
    const started = {}; // Whether each tab's timer is running

    // Warn if the user has turned off this extension's notifications
    chrome.notifications.getPermissionLevel(function(level) {
        if (level === "denied") {
            $("#blockedwarning").removeAttr("hidden");
        }
    });

    const syncKeys = ["os", "soundsOn", "popupReminders"].concat(Object.keys(TIMERS).map(function(key) { return TIMERS[key].slider; }));
    const localKeys = ["lastTab"].concat(Object.keys(TIMERS).map(function(key) { return TIMERS[key].started; }));

    chrome.storage.sync.get(syncKeys, function(sync) {
        chrome.storage.local.get(localKeys, function(local) {
            Object.keys(TIMERS).forEach(function(key) {
                minutes[key] = String(sync[TIMERS[key].slider] || TIMERS[key].fallback);
                started[key] = local[TIMERS[key].started] === true; // Background owns these flags
            });

            if (sync.os === "mac"){
                $("#soundrow").remove() // Sound can't be controlled on macOS
            }
            else if (sync.soundsOn === false) {
                setMutedLook(true);
            }
            $("#popupreminders").toggleClass("on", sync.popupReminders !== false); // On unless turned off

            showTab(TIMERS[local.lastTab] ? local.lastTab : "posture");
        });
    });

    // Switches to a tab: its colour, presets, slider range and running state
    function showTab(key) {
        tab = key;
        const timer = TIMERS[key];
        $("body").attr("data-tab", key);
        $(".tab").each(function() {
            const tabKey = $(this).data("tab");
            $(this).toggleClass("on", tabKey === key).toggleClass("running", started[tabKey] === true);
        });

        $("#chips").empty();
        timer.chips.forEach(function(m) {
            $("#chips").append($("<button>").addClass("chip").attr("data-minutes", m).text(m));
        });
        $("#slider").attr("max", timer.max).val(minutes[key]);

        setRunning(started[key]);
    }

    // Switches the popup between its idle and running looks
    function setRunning(isRunning) {
        running = isRunning;
        started[tab] = isRunning;
        $(".tab[data-tab='" + tab + "']").toggleClass("running", isRunning);
        $("#startbutton").text(running ? "Stop" : "Start").toggleClass("stop", running);
        $("#slider").prop("disabled", running);
        $(".chip").prop("disabled", running);

        clearInterval(ticker);
        if (running) {
            updateCountdown();
            ticker = setInterval(updateCountdown, 1000);
        } else {
            showInterval();
        }
    }

    // Idle look: the circle shows the chosen interval and the ring is empty
    function showInterval() {
        const value = $("#slider").val();
        $("#sliderval").text(value);
        $("#unit").text(value === "1" ? "minute" : "minutes");
        $("#hint").text("Remind me every…");
        $("#progress").css("stroke-dashoffset", RING_LENGTH);
        $(".chip").each(function() {
            $(this).toggleClass("on", $(this).data("minutes").toString() === value);
        });
    }

    // Running look: the circle counts down and the ring drains until the next reminder
    function updateCountdown() {
        const shownTab = tab;
        chrome.alarms.get(TIMERS[shownTab].alarm, function(alarm) {
            if (!running || tab !== shownTab) return;
            if (!alarm) { // Background hasn't created it yet
                $("#hint").text("Starting…");
                return;
            }
            const period = alarm.periodInMinutes;
            const msLeft = Math.max(0, alarm.scheduledTime - Date.now());
            const minutesLeft = Math.ceil(msLeft / 60000);
            const fraction = Math.min(1, msLeft / (period * 60000));
            const next = new Date(alarm.scheduledTime).toLocaleTimeString([], {hour: "numeric", minute: "2-digit"});

            $("#sliderval").text(minutesLeft);
            $("#unit").text("min left");
            $("#hint").text("Every " + period + (period === 1 ? " minute" : " minutes") + " · next at " + next);
            $("#progress").css("stroke-dashoffset", RING_LENGTH * (1 - fraction));
        });
    }

    function setMutedLook(muted) {
        $("#sounds").toggleClass("on", !muted).attr("title", muted ? "Unmute" : "Mute");
    }

    function saveMinutes() {
        minutes[tab] = $("#slider").val();
        chrome.storage.sync.set({ [TIMERS[tab].slider]: minutes[tab] });
    }

    // Switches tabs and remembers the last one for next time
    $(document).on("click", ".tab", function(){
        const key = $(this).data("tab");
        if (key === tab) return;
        showTab(key);
        chrome.storage.local.set({"lastTab": key});
    });

    // Opens and closes the settings menu; clicking anywhere else closes it
    $(document).on("click", "#settingsbutton", function(event){
        event.stopPropagation();
        $("#settingsmenu").prop("hidden", !$("#settingsmenu").prop("hidden"));
    });
    $(document).on("click", function(event){
        if (!$(event.target).closest("#settingsmenu").length) {
            $("#settingsmenu").prop("hidden", true);
        }
    });

    // Toggles the current tab's timer
    $(document).on("click", "#startbutton", function(){
        const key = tab;
        // Background owns the started flags (storage.local); anything other than true means off
        chrome.storage.local.get(TIMERS[key].started, function(result){
            if (result[TIMERS[key].started] !== true){
                chrome.runtime.sendMessage({time: $("#slider").val(), timer: key});
                saveMinutes();
                setRunning(true);
            }
            else{
                chrome.runtime.sendMessage({clear: true, timer: key});
                setRunning(false);
            }
        });
    });

    // Toggles sounds
    $(document).on("click", "#sounds", function(){
        chrome.storage.sync.get("soundsOn", function(result) {
            const nowOn = result.soundsOn === false;
            setMutedLook(!nowOn);
            chrome.storage.sync.set({"soundsOn": nowOn});
        });
    });

    // Switches between normal notifications and pop-up reminder windows
    $(document).on("click", "#popupreminders", function(){
        const nowOn = !$(this).hasClass("on");
        $(this).toggleClass("on", nowOn);
        chrome.storage.sync.set({"popupReminders": nowOn});
    });

    // Preset chips set the slider
    $(document).on("click", ".chip", function(){
        $("#slider").val($(this).data("minutes"));
        showInterval();
        saveMinutes();
    });

    // Updates slider value display; only save on release to stay under sync write quotas
    $("#slider").on("input", showInterval);
    $("#slider").on("change", saveMinutes);
});
