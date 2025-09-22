const quips = ["Check your posture!", "Are you sitting straight?", "You require back-up!", "Posture check!", "Sit up! Thank me later :)"];

chrome.storage.sync.get(["started", "soundsOn"], function(result) {
    if (result.started === undefined) {
        chrome.storage.sync.set({ "started": false });
        console.log("STORAGE SET TO DEFAULT");
    }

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
    } else if (details.reason === "update") {
        // Try to restore alarm state after update
        chrome.storage.sync.get(["started", "sliderval"], function(result) {
            if (result.started === true && result.sliderval) {
                chrome.alarms.create("Posture Alarm", {
                    delayInMinutes: parseInt(result.sliderval),
                    periodInMinutes: parseInt(result.sliderval)
                });
                console.log("RESTORED ALARM AFTER UPDATE FOR " + result.sliderval + " MINUTE(S)");
            }
        });
        console.log("Extension updated from " + details.previousVersion + " to " + chrome.runtime.getManifest().version);
    }
});



chrome.runtime.onMessage.addListener(function(request){ // Makes listener which executes code every time button is pressed

    if (request.time){ //If message is to set an alarm

        chrome.alarms.create("Posture Alarm", { //Create alarm
            delayInMinutes: parseInt(request.time),
            periodInMinutes: parseInt(request.time)
        })
        console.log("ALARM CREATED FOR " + request.time + " MINUTE(S)");
    }
    else if (request.clear){ //If message is to clear alarm
        
        chrome.alarms.clear("Posture Alarm", (wasCleared) => { //Clear alarm and recieve result
            if (wasCleared){
                console.log("ALARM CLEARED");
            }
            else { 
                console.log("ATTEMPTED CLEAR BUT NO ALARMS FOUND")
            }
        }); 
        
    };
});

chrome.alarms.onAlarm.addListener(() => { //Add listener which executes when alarm finishes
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
            const notificationId = "posture_" + Date.now();
            chrome.notifications.create(notificationId, notif);
            console.log("NOTIFICATION SENT");
    })
});

// Restore the timer state when Chrome starts up
chrome.runtime.onStartup.addListener(() => {
    chrome.storage.sync.get(["started", "sliderval"], function(result) {
        // If the timer was active when Chrome was closed, restart it
        if (result.started === true && result.sliderval) {
            chrome.alarms.create("Posture Alarm", {
                delayInMinutes: parseInt(result.sliderval),
                periodInMinutes: parseInt(result.sliderval)
            });
            console.log("RESTORED ALARM ON STARTUP FOR " + result.sliderval + " MINUTE(S)");
        } else {
            // Otherwise reset to default state
            chrome.storage.sync.set({"started": false});
            console.log("Chrome Starting, popup reset to default");
        }
    });
});
