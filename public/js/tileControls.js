'use strict';

/**
 * Camera tile controls sit in the center of the video (.tile-center-bar), so they must not stay over a face:
 * hide them once the pointer rests. Not while the ⋮ menu or a confirmation is open, nor (in CSS) under the pointer or keyboard focus.
 */
class TileControls {
    static MOUSE_REST = 3000;
    static TOUCH_REST = 4000;

    /**
     * @param {() => void} [onTouchRest] hides the controls shown by a tap, on devices without hover
     */
    constructor(onTouchRest) {
        this.onTouchRest = onTouchRest;
        this.timer = null;
        for (const type of ['pointermove', 'pointerdown']) {
            document.addEventListener(type, (e) => this.wake(e.pointerType === 'touch'), {
                capture: true,
                passive: true,
            });
        }
    }

    wake(isTouch) {
        document.body.classList.remove('tile-controls-idle');
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.rest(isTouch), isTouch ? TileControls.TOUCH_REST : TileControls.MOUSE_REST);
    }

    rest(isTouch) {
        if (document.querySelector('.navbar-dropdown-content.show, .navbar [data-confirming]'))
            return this.wake(isTouch);
        if (isTouch && this.onTouchRest) return this.onTouchRest();
        document.body.classList.add('tile-controls-idle');
    }
}
