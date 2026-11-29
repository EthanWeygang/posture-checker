const quips = ["Check your posture!", "Are you sitting straight?", "You require back-up!", "Posture check!", "Sit up! Thank me later :)"];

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



chrome.runtime.onMessage.addListener(function(request){ // Makes listener which executes code every time button is pressed

    if (request.time){ //If message is to set an alarm

        const interval = Math.max(1, parseInt(request.time) || 1);
        chrome.alarms.create("Posture Alarm", { //Create alarm
            delayInMinutes: interval,
            periodInMinutes: interval
        })
        chrome.storage.local.set({"started": true, "interval": interval});
        console.log("ALARM CREATED FOR " + request.time + " MINUTE(S)");
    }
    else if (request.clear){ //If message is to clear alarm
        
        chrome.storage.local.set({"started": false});
        chrome.alarms.clear("Posture Alarm", (wasCleared) => { //Clear alarm and recieve result
            if (wasCleared){
                console.log("ALARM CLEARED");
            }
            else { 
                console.log("ATTEMPTED CLEAR BUT NO ALARMS FOUND")
            }
        });

    }
    else if (request.test){ //If message is to send a test reminder from the welcome page
        showReminder();
    };
});

chrome.alarms.onAlarm.addListener(showReminder); //Add listener which executes when alarm finishes

function showReminder() {
    chrome.storage.sync.get("soundsOn", function(result) {
            const randomQuip = quips[Math.floor(Math.random() * quips.length)];
            var notif = {
                type: "basic",
                title: "Posture Checker",
                iconUrl: "content/48x48_trans.png",
                message: randomQuip,
                silent: !result.soundsOn,
                requireInteraction: true
            };
            // Clear old reminders so ignored ones don't pile up, but give each new one its own id:
            // reusing an id makes Windows treat it as an update to the old toast, which plays
            // the sound without showing a banner
            chrome.notifications.getAll(function(existing) {
                Object.keys(existing).forEach(function(id) {
                    chrome.notifications.clear(id);
                });
                chrome.notifications.create("posture_" + Date.now(), notif, function() {
                    if (chrome.runtime.lastError) {
                        console.error("NOTIFICATION FAILED: " + chrome.runtime.lastError.message);
                    } else {
                        console.log("NOTIFICATION SENT");
                    }
                });
            });
    })
}

// Restore the timer state when Chrome starts up
chrome.runtime.onStartup.addListener(restoreAlarm);

// Recreates the alarm if the timer was running on this device. Timer state lives in
// storage.local because alarms are per-device and storage.sync would leak it to other devices.
function restoreAlarm() {
    chrome.storage.local.get(["started", "interval"], function(result) {
        if (result.started !== true || !result.interval) {
            chrome.storage.local.set({"started": false});
            return;
        }
        chrome.alarms.get("Posture Alarm", function(alarm) {
            if (alarm) return; // Alarm survived, nothing to do
            chrome.alarms.create("Posture Alarm", {
                delayInMinutes: result.interval,
                periodInMinutes: result.interval
            });
            console.log("RESTORED ALARM FOR " + result.interval + " MINUTE(S)");
        });
    });
}
