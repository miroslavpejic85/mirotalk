'use strict';

(function () {
    if (!document.querySelector('.hero-figure')) return;

    document.documentElement.classList.add('hero-cubes-ready');

    // Without anime.js, or with reduced motion, the cubes just stay in their final CSS position.
    if (typeof anime === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const openPanel = (targets, finalRotation) =>
        anime
            .timeline({ targets })
            .add({
                duration: 400,
                easing: 'easeInOutExpo',
                scaleX: [0.05, 0.05],
                scaleY: [0, 1],
                perspective: '500px',
                delay: anime.random(0, 400),
            })
            .add({ duration: 400, easing: 'easeInOutExpo', scaleX: 1 })
            .add({ duration: 800, ...finalRotation });

    openPanel('.hero-figure-box-05', { rotateY: '-15deg', rotateX: '8deg', rotateZ: '-1deg' });
    openPanel('.hero-figure-box-06, .hero-figure-box-07', { rotateZ: '20deg' });

    anime({
        targets: '.hero-figure-box[data-rotation]',
        duration: anime.random(600, 800),
        delay: anime.random(600, 800),
        rotate: [anime.random(-360, 360), (el) => el.getAttribute('data-rotation')],
        scale: [0.7, 1],
        opacity: [0, 1],
        easing: 'easeInOutExpo',
    });
})();
