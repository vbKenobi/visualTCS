// vizPage.js
// ----------------------------------------------------
// Shared page chrome for the visualization pages:
// panel toggles, help popover, keyboard shortcuts, and
// re-laying out canvases when side panels open/close.

(function () {
    // ----- Panel open/closed state -----
    // Info panels are open unless `.collapsed`, the explanation drawer is open
    // when `.expanded`, and popovers are open when `.open`.
    function isOpen(panel) {
        if (panel.classList.contains("info-panel")) return !panel.classList.contains("collapsed");
        if (panel.classList.contains("explanation-panel")) return panel.classList.contains("expanded");
        return panel.classList.contains("open");
    }

    function setOpen(panel, open) {
        if (panel.classList.contains("info-panel")) panel.classList.toggle("collapsed", !open);
        else if (panel.classList.contains("explanation-panel")) panel.classList.toggle("expanded", open);
        else panel.classList.toggle("open", open);
    }

    function togglePanel(id, force) {
        const panel = document.getElementById(id);
        if (!panel) return;
        setOpen(panel, typeof force === "boolean" ? force : !isOpen(panel));
    }

    window.togglePanel = togglePanel;

    const panels = document.querySelectorAll(".info-panel, .explanation-panel, .popover");

    // Keep toggle buttons' aria-expanded in sync, including when page scripts
    // open panels directly (e.g. the progress panel when an algorithm starts).
    function syncToggles() {
        document.querySelectorAll("[data-toggle-panel]").forEach((btn) => {
            const panel = document.getElementById(btn.dataset.togglePanel);
            if (panel) btn.setAttribute("aria-expanded", String(isOpen(panel)));
        });
    }

    const observer = new MutationObserver(syncToggles);
    panels.forEach((panel) => observer.observe(panel, { attributes: true, attributeFilter: ["class"] }));
    syncToggles();

    document.addEventListener("click", (e) => {
        const toggle = e.target.closest("[data-toggle-panel]");
        if (toggle) {
            togglePanel(toggle.dataset.togglePanel);
            return;
        }
        const close = e.target.closest("[data-close-panel]");
        if (close) togglePanel(close.dataset.closePanel, false);
    });

    // Close popovers when clicking outside of them
    document.addEventListener("pointerdown", (e) => {
        document.querySelectorAll(".popover.open").forEach((popover) => {
            if (popover.contains(e.target)) return;
            if (e.target.closest(`[data-toggle-panel="${popover.id}"]`)) return;
            setOpen(popover, false);
        });
    });

    // ----- Keyboard shortcuts -----
    function clickIfEnabled(...ids) {
        for (const id of ids) {
            const btn = document.getElementById(id);
            if (btn && !btn.disabled) {
                btn.click();
                return true;
            }
        }
        return false;
    }

    function closeTopmostOverlay() {
        const popover = document.querySelector(".popover.open");
        if (popover) return setOpen(popover, false), true;
        const drawer = document.querySelector(".explanation-panel.expanded");
        if (drawer) return setOpen(drawer, false), true;
        return false;
    }

    document.addEventListener("keydown", (e) => {
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;

        if (e.key === "Escape") {
            if (closeTopmostOverlay()) e.preventDefault();
            return;
        }

        const t = e.target;
        const isTyping = t instanceof HTMLElement &&
            (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName));
        if (isTyping) return;

        let handled = true;
        switch (e.key) {
            case "ArrowRight":
                handled = clickIfEnabled("nextBtn");
                break;
            case "ArrowLeft":
                handled = clickIfEnabled("prevBtn");
                break;
            case "r":
            case "R":
                handled = clickIfEnabled("runBtn", "runAlgoBtn");
                break;
            case "e":
            case "E":
                togglePanel("explanationPanel");
                break;
            case "?":
                togglePanel("helpPanel");
                break;
            default:
                handled = false;
        }
        if (handled) e.preventDefault();
    });

    // ----- Canvas re-layout -----
    // Canvas modules only redraw on window resize, so emit one whenever a
    // canvas container changes size (e.g. when the side panel opens).
    const containers = document.querySelectorAll(".canvas-container");
    if (containers.length && "ResizeObserver" in window) {
        let initialized = false;
        let timer = null;
        const ro = new ResizeObserver(() => {
            if (!initialized) return;
            clearTimeout(timer);
            timer = setTimeout(() => window.dispatchEvent(new Event("resize")), 60);
        });
        containers.forEach((c) => ro.observe(c));
        // Ignore the initial observation callbacks fired on observe()
        requestAnimationFrame(() => requestAnimationFrame(() => { initialized = true; }));
    }
})();
