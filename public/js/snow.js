'use strict';

// Seasonal snowfall (December and January), based on https://codepen.io/tutsplus/pen/BaVqjvg
// Disable with SHOW_SNOW=false: the server then strips the SNOW_START/END block from landing.html.
// Needs <div id="snow-container" aria-hidden="true"></div> in the page and must load after it (defer).

(() => {
    const container = document.getElementById('snow-container');
    if (!container) return;

    const month = new Date().getMonth(); // 0 = January, 11 = December
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if ((month !== 11 && month !== 0) || reducedMotion) {
        container.remove();
        return;
    }

    const FLAKES = ['\u2744', '\u2745', '\u2746'];
    const FLAKE_COUNT = 30;
    const DURATION_MS = 60 * 1000;

    const random = (num) => Math.floor(Math.random() * num);

    let removed = false;
    let removeTimer;

    const createSnow = () => {
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < FLAKE_COUNT; i++) {
            const flake = document.createElement('div');
            flake.className = 'snow';
            flake.textContent = FLAKES[random(FLAKES.length)];
            flake.style.cssText = `
                top: -${random(100)}%;
                left: ${random(100)}%;
                font-size: ${random(25) + 25}px;
                animation-duration: ${random(10) + 10}s;
            `;
            fragment.append(flake);
        }
        container.append(fragment);
    };

    const removeSnow = () => {
        if (removed) return;
        removed = true;
        clearTimeout(removeTimer);
        window.removeEventListener('click', removeSnow);
        container.style.opacity = '0';
        setTimeout(() => container.remove(), 500);
    };

    const start = () => {
        if (removed) return;
        createSnow();
        removeTimer = setTimeout(removeSnow, DURATION_MS);
    };

    window.addEventListener('click', removeSnow);

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
})();
