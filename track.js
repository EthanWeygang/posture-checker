// Public client configuration: never put a service-role or secret key here.
const POSTURE_SUPABASE_URL = "https://pjcuqhrsboqrqlgpmeyt.supabase.co";
const POSTURE_SUPABASE_KEY = "sb_publishable_o7qLqH2w7W0i-8TYNXVtJQ_-_782GjG";

async function track(eventName, source) {
    try {
        const allowed = {
            welcome: ["test_clicked", "test_worked", "test_failed", "coffee_clicked"],
            popup: ["coffee_clicked", "review_clicked", "timer_started"]
        };
        if (!Object.prototype.hasOwnProperty.call(allowed, source) || !allowed[source].includes(eventName)) return;

        await fetch(POSTURE_SUPABASE_URL + "/rest/v1/events", {
            method: "POST",
            headers: {
                "apikey": POSTURE_SUPABASE_KEY,
                "Authorization": "Bearer " + POSTURE_SUPABASE_KEY,
                "Content-Type": "application/json",
                "Prefer": "return=minimal"
            },
            body: JSON.stringify({
                event: eventName,
                source: source,
                version: chrome.runtime.getManifest().version
            }),
            keepalive: true,
            credentials: "omit",
            referrerPolicy: "no-referrer"
        });
    } catch (_) {
        // Analytics must never interrupt reminders or navigation.
    }
}
