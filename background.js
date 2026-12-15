importScripts("track.js");

const quips = [
    "Check your posture!",
    "Are you sitting straight?",
    "You require back-up!",
    "Posture check!",
    "Sit up! Thank me later :)",
    "Your shoulders called. They'd like to relax.",
    "Time for a little posture reset.",
    "Unclench your jaw. Drop your shoulders.",
    "Getting a little too close to the screen?",
    "Take a breath and get comfortable.",
    "Head up, shoulders relaxed. You've got this.",
    "Don't let your chair turn you into a shrimp.",
    "A tiny adjustment can feel pretty good.",
    "Your next task: a quick posture check.",
    "Give your neck a break from leaning forward.",
    "Still comfy? Take a moment to readjust.",
    "Let your shoulders take a small vacation.",
    "You're doing great. Now check how you're sitting.",
    "A friendly nudge to uncurl a little.",
    "Pause the scroll. Check your posture.",
    "Make some room between your ears and shoulders.",
    "Time to stop impersonating a question mark.",
    "Settle back and let your chair support you.",
    "Feet supported? Shoulders relaxed? Nice.",
    "New reminder, same mission: get comfortable.",
    "You are not a croissant. Unfold a little.",
    "Your keyboard does not need a forehead hug.",
    "Plot twist: the screen isn't getting any closer.",
    "Gargoyle mode detected. Return to human settings.",
    "Your shoulders are trying to become earrings.",
    "This meeting could have been a posture break.",
    "Ctrl + Alt + Unslouch.",
    "Your spine would like to speak to the manager.",
    "Are you working, or slowly becoming a paperclip?",
    "Less goblin at a laptop, more comfy human.",
    "The turtle called. It wants its neck pose back.",
    "You're browsing the web, not crawling into it.",
    "Achievement unlocked: remembered you have shoulders.",
    "Your chair has a backrest. A shocking discovery.",
    "Loading comfortable posture... please readjust.",
    "Don't become the question mark in your search history.",
    "Your monitor is flattered, but it needs some space.",
    "Breaking news: local shoulders descend from ears.",
    "Today's side quest: escape shrimp mode.",
    "Even a folding chair takes a break from folding."
];

const walkQuips = [
    "Time to stand up and stretch your legs.",
    "Take a quick walk. Your desk will still be here.",
    "Up you get! A few minutes of moving around.",
    "Go refill your water and take the long way back.",
    "Your legs would like a turn. Take a short walk."
];

const eyeQuips = [
    "Look at something 20 feet (6 m) away for 20 seconds.",
    "Eye break: find something far away and look at it for 20 seconds.",
    "Rest your eyes: look out a window or across the room for 20 seconds."
];

// Each timer has its own alarm and its own storage keys. Posture keeps the original
// names ("Posture Alarm", "started", "interval") so existing users' timers carry over.
const TIMERS = {
    posture: { alarm: "Posture Alarm", started: "started", interval: "interval", title: "Posture Checker", quips: quips },
    walk: { alarm: "Walk Alarm", started: "walkStarted", interval: "walkInterval", title: "Time to move", quips: walkQuips },
    eyes: { alarm: "Eyes Alarm", started: "eyesStarted", interval: "eyesInterval", title: "Eye break", quips: eyeQuips }
};

const SNOOZE_MINUTES = 5;

// Matches both a timer's repeating alarm and its one-off snooze alarm ("Walk Alarm Snooze")
function timerForAlarm(name) {
    const base = name.replace(/ Snooze$/, "");
    return Object.keys(TIMERS).find(function(key) { return TIMERS[key].alarm === base; }) || "posture";
}

chrome.runtime.setUninstallURL("https://tally.so/r/VL0qRg");

chrome.storage.sync.get(["soundsOn"], function(result) {
    if (result.soundsOn === undefined) {
        chrome.storage.sync.set({ "soundsOn": true });
        console.log("SOUNDS SET TO DEFAULT");
    }
});

chrome.runtime.getPlatformInfo(function(result){
    chrome.storage.sync.set({"os" : result.os})
    console.log("USER IS ON " + result.os)
})

// Handle installation and updates
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === "install") {
        console.log("Extension installed for the first time");
        chrome.tabs.create({url: "welcome.html"}); // Walk new users through testing notifications
    } else if (details.reason === "update") {
        // Try to restore alarm state after update
        restoreAlarm();
        console.log("Extension updated from " + details.previousVersion + " to " + chrome.runtime.getManifest().version);
    }
});



chrome.runtime.onMessage.addListener(function(request, sender, sendResponse){ // Makes listener which executes code every time button is pressed
    const key = TIMERS[request.timer] ? request.timer : "posture";
    const timer = TIMERS[key];

    if (request.time){ //If message is to set an alarm

        const interval = Math.max(1, parseInt(request.time) || 1);
        chrome.alarms.create(timer.alarm, { //Create alarm
            delayInMinutes: interval,
            periodInMinutes: interval
        }, function() {
            if (chrome.runtime.lastError) return;
            // Count explicit starts from the popup, once the alarm is created.
            void track("timer_started", "popup");
        });
        chrome.storage.local.set({[timer.started]: true, [timer.interval]: interval});
        console.log(timer.alarm.toUpperCase() + " CREATED FOR " + interval + " MINUTE(S)");
    }
    else if (request.clear){ //If message is to clear alarm
        
        chrome.storage.local.set({[timer.started]: false});
        chrome.alarms.clear(timer.alarm + " Snooze"); // A stopped timer shouldn't come back from a snooze
        chrome.alarms.clear(timer.alarm, (wasCleared) => { //Clear alarm and recieve result
            if (wasCleared){
                console.log(timer.alarm.toUpperCase() + " CLEARED");
            }
            else { 
                console.log("ATTEMPTED CLEAR BUT NO ALARMS FOUND")
            }
        });

    }
    else if (request.test){ //If message is to send a test reminder from the welcome page
        showReminder("posture");
    }
    else if (request.snooze){ //If message is to snooze a pop-up reminder; the repeating alarm keeps going
        chrome.alarms.create(timer.alarm + " Snooze", {delayInMinutes: SNOOZE_MINUTES});
        console.log(timer.alarm.toUpperCase() + " SNOOZED FOR " + SNOOZE_MINUTES + " MINUTES");
        sendResponse({});
    };
});

chrome.alarms.onAlarm.addListener(function(alarm) { //Add listener which executes when alarm finishes
    showReminder(timerForAlarm(alarm.name));
});

function showReminder(key) {
    const timer = TIMERS[key];
    chrome.storage.sync.get(["soundsOn", "popupReminders"], function(result) {
            const randomQuip = timer.quips[Math.floor(Math.random() * timer.quips.length)];
            if (result.popupReminders !== false) { // Pop-ups are the default; only an explicit off uses notifications
                openReminderWindow(key, randomQuip);
                return;
            }
            var notif = {
                type: "basic",
                title: timer.title,
                iconUrl: "content/48x48_trans.png",
                message: randomQuip,
                silent: !result.soundsOn,
                requireInteraction: true
            };
            // Clear this timer's old reminders so ignored ones don't pile up, but give each new one
            // its own id: reusing an id makes Windows treat it as an update to the old toast, which
            // plays the sound without showing a banner
            chrome.notifications.getAll(function(existing) {
                Object.keys(existing).forEach(function(id) {
                    if (id.startsWith(key + "_")) chrome.notifications.clear(id);
                });
                chrome.notifications.create(key + "_" + Date.now(), notif, function() {
                    if (chrome.runtime.lastError) {
                        console.error("NOTIFICATION FAILED: " + chrome.runtime.lastError.message);
                    } else {
                        console.log("NOTIFICATION SENT");
                    }
                });
            });
    })
}

const REMINDER_WIDTH = 380;
const REMINDER_HEIGHT = 300;

// Opens the pop-up reminder in the middle of the current Chrome window, replacing this
// timer's previous one if it's still open. Window ids live in storage.session because the
// service worker can be shut down between reminders.
function openReminderWindow(key, message) {
    const url = "reminder.html?timer=" + key + "&message=" + encodeURIComponent(message);
    const windowKey = "reminderWindow_" + key;

    chrome.storage.session.get(windowKey, function(stored) {
        if (stored[windowKey]) {
            chrome.windows.remove(stored[windowKey], function() { void chrome.runtime.lastError; });
        }

        chrome.windows.getLastFocused(function(current) {
            const options = {url: url, type: "popup", width: REMINDER_WIDTH, height: REMINDER_HEIGHT, focused: true};
            if (!chrome.runtime.lastError && current && current.width) {
                options.left = Math.round(current.left + (current.width - REMINDER_WIDTH) / 2);
                options.top = Math.round(current.top + (current.height - REMINDER_HEIGHT) / 2);
            }
            chrome.windows.create(options, function(created) {
                if (chrome.runtime.lastError || !created) {
                    console.error("REMINDER WINDOW FAILED: " + (chrome.runtime.lastError && chrome.runtime.lastError.message));
                    return;
                }
                chrome.storage.session.set({[windowKey]: created.id});
                console.log("REMINDER WINDOW OPENED");
            });
        });
    });
}

// Restore the timer state when Chrome starts up
chrome.runtime.onStartup.addListener(restoreAlarm);

// Recreates each alarm that was running on this device. Timer state lives in storage.local
// because alarms are per-device and storage.sync would leak it to other devices.
function restoreAlarm() {
    Object.keys(TIMERS).forEach(function(key) {
        const timer = TIMERS[key];
        chrome.storage.local.get([timer.started, timer.interval], function(result) {
            const interval = result[timer.interval];
            if (result[timer.started] !== true || !interval) {
                chrome.storage.local.set({[timer.started]: false});
                return;
            }
            chrome.alarms.get(timer.alarm, function(alarm) {
                if (alarm) return; // Alarm survived, nothing to do
                chrome.alarms.create(timer.alarm, {
                    delayInMinutes: interval,
                    periodInMinutes: interval
                });
                console.log("RESTORED " + timer.alarm.toUpperCase() + " FOR " + interval + " MINUTE(S)");
            });
        });
    });
}
