// ui_feedback.js
// ----------------------------------------------------
// Shared feedback helpers for the visualization pages:
// toast-style status messages and canvas empty states.

let hideTimer = null;
let clearTimer = null;

export function showStatus(message, type = "info", duration = 2600) {
    const box = document.getElementById("statusMsg");
    if (!box) {
        console.log(`Status: ${message} (${type})`);
        return;
    }

    clearTimeout(hideTimer);
    clearTimeout(clearTimer);

    box.textContent = message;
    box.className = `status status-${type}`;

    hideTimer = setTimeout(() => {
        box.className = "";
        // Clear text only after the fade-out so the toast doesn't collapse mid-animation
        clearTimer = setTimeout(() => {
            box.textContent = "";
        }, 250);
    }, duration);
}

export function setEmptyState(id, visible) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("is-hidden", !visible);
}
