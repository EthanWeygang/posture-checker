document.addEventListener("DOMContentLoaded", function() {

    // Only show the fix steps for this user's OS
    chrome.runtime.getPlatformInfo(function(info) {
        const os = info.os === "win" || info.os === "mac" ? info.os : "other";
        document.body.classList.add("os-" + os);
    });

    function sendTest() {
        void track("test_clicked", "welcome");
        chrome.runtime.sendMessage({test: true});
        document.getElementById("askstep").hidden = false;
        document.getElementById("success").hidden = true;
        document.getElementById("testbutton").textContent = "Send it again";
    }

    document.getElementById("testbutton").addEventListener("click", sendTest);
    document.getElementById("retrybutton").addEventListener("click", sendTest);

    document.getElementById("yesbutton").addEventListener("click", function() {
        void track("test_worked", "welcome");
        document.getElementById("success").hidden = false;
        document.getElementById("fix").hidden = true;
    });

    document.getElementById("nobutton").addEventListener("click", function() {
        void track("test_failed", "welcome");
        document.getElementById("fix").hidden = false;
        document.getElementById("success").hidden = true;
    });
    document.getElementById("coffeelink").addEventListener("click", function() {
        void track("coffee_clicked", "welcome");
    });
});
