'use strict';

// Seasonal snowfall (December and January), based on https://codepen.io/tutsplus/pen/BaVqjvg
// It snows for a short while after page load, then fades out and is removed.
// Disable with SHOW_SNOW=false: the server then strips the SNOW_START/END block from landing.html.
// Needs <div id="snow-container" aria-hidden="true"></div> as the first child of .body-wrap (it renders
// behind the page content, see snow.css) and must load after it (defer).

(() => {
    const container = document.getElementById('snow-container');
    if (!container) return;

    const month = new Date().getMonth(); // 0 = January, 11 = December
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if ((month !== 11 && month !== 0) || reducedMotion) {
        container.remove();
        return;
    }

    // U+FE0E keeps the text glyph (tintable) instead of the colored emoji on iOS/Android
    const FLAKES = ['\u2744\uFE0E', '\u2745\uFE0E', '\u2746\uFE0E'];
    const FLAKE_COUNT = 30;
    const SNOW_MS = 15000;
    const FADE_MS = 4000;

    const random = (num) => Math.floor(Math.random() * num);

    const createSnow = () => {
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < FLAKE_COUNT; i++) {
            const flake = document.createElement('div');
            const fall = random(10) + 12;
            const sway = random(3) + 3;
            flake.className = 'snow';
            flake.textContent = FLAKES[random(FLAKES.length)];
            // Negative delays spread the flakes over the whole screen from the first frame
            flake.style.cssText = `
                left: ${random(100)}%;
                font-size: ${random(15) + 10}px;
                color: rgba(135, 206, 235, ${(random(26) + 55) / 100});
                animation-duration: ${fall}s, ${sway}s;
                animation-delay: -${random(fall * 10) / 10}s, -${random(sway * 10) / 10}s;
            `;
            fragment.append(flake);
        }
        container.append(fragment);
        setTimeout(stopSnow, SNOW_MS);
    };

    const stopSnow = () => {
        container.style.transition = `opacity ${FADE_MS}ms ease-out`;
        container.style.opacity = '0';
        setTimeout(() => container.remove(), FADE_MS);
    };

    if (document.readyState === 'complete') createSnow();
    else window.addEventListener('load', createSnow, { once: true });
})();
