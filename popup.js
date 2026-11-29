const RING_LENGTH = 289; // Circumference of the progress ring (2 * PI * 46)

$(document).ready(function() {
    let running = false;
    let ticker = null;

    // Warn if the user has turned off this extension's notifications
    chrome.notifications.getPermissionLevel(function(level) {
        if (level === "denied") {
            $("#blockedwarning").removeAttr("hidden");
        }
    });

    chrome.storage.sync.get(["os", "sliderval", "soundsOn"], function(result) {
        if (result.sliderval) {
            $("#slider").val(result.sliderval);
        }
        showInterval();

        if (result.os === "mac"){
            $("#soundrow").remove() // Sound can't be controlled on macOS
        }
        else if (result.soundsOn === false) {
            setMutedLook(true);
        }
    });

    chrome.storage.local.get("started", function(result) {
        setRunning(result.started === true); // Checks in storage if the timer was active when last closed
    });

    // Switches the popup between its idle and running looks
    function setRunning(isRunning) {
        running = isRunning;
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
        const minutes = $("#slider").val();
        $("#sliderval").text(minutes);
        $("#unit").text(minutes === "1" ? "minute" : "minutes");
        $("#hint").text("Remind me every…");
        $("#progress").css("stroke-dashoffset", RING_LENGTH);
        $(".chip").each(function() {
            $(this).toggleClass("on", $(this).data("minutes").toString() === minutes);
        });
    }

    // Running look: the circle counts down and the ring drains until the next reminder
    function updateCountdown() {
        chrome.alarms.get("Posture Alarm", function(alarm) {
            if (!running) return;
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

    // Toggles timer
    $(document).on("click", "#startbutton", function(){
        // Background owns the started flag (storage.local); anything other than true means off
        chrome.storage.local.get("started", function(result){
            if (result.started !== true){
                chrome.runtime.sendMessage({time: $("#slider").val()});
                chrome.storage.sync.set({"sliderval": $("#slider").val()});
                setRunning(true);
            }
            else{
                chrome.runtime.sendMessage({clear: true});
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

    // Preset chips set the slider
    $(document).on("click", ".chip", function(){
        $("#slider").val($(this).data("minutes"));
        showInterval();
        chrome.storage.sync.set({ "sliderval": $("#slider").val() });
    });

    // Updates slider value display; only save on release to stay under sync write quotas
    $("#slider").on("input", showInterval);
    $("#slider").on("change", function(){
        chrome.storage.sync.set({ "sliderval": $("#slider").val() });
    });
});
