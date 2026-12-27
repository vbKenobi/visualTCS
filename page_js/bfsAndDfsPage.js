// bfsAndDfsPage.js
// ----------------------------------------------------
// Page-specific functionality for BFS and DFS visualizer
// Handles code tab switching and other UI interactions

// Code tab switching
document.addEventListener('DOMContentLoaded', () => {
    const codeTabs = document.querySelectorAll('.code-tab');
    const codeContents = document.querySelectorAll('.code-content');
    const algorithmSelect = document.getElementById('algorithmSelect');

    function activateTab(targetTab) {
        codeTabs.forEach(t => {
            const isActive = t.getAttribute('data-tab') === targetTab;
            t.classList.toggle('active', isActive);
            t.setAttribute('aria-selected', String(isActive));
        });
        codeContents.forEach(c => c.classList.toggle('active', c.id === `${targetTab}-code`));
    }

    codeTabs.forEach(tab => {
        tab.addEventListener('click', () => activateTab(tab.getAttribute('data-tab')));
    });

    // Show the code for whichever algorithm is selected
    if (algorithmSelect) {
        algorithmSelect.addEventListener('change', () => activateTab(algorithmSelect.value));
        activateTab(algorithmSelect.value);
    }
});
