'use strict';

/**
 * Small confirmation shown next to the button that asked for it, for light actions
 * where a dialog in the center of the screen would be too much.
 * It never covers its button, so a double click can't confirm by accident.
 */
class ConfirmPopover {
    static GAP = 10;
    static MARGIN = 8;
    static current = null;

    /**
     * @param {HTMLElement} anchor the clicked button, a second click on it cancels
     * @param {object} options same names as Swal.fire: title (optional), text, confirmButtonText, cancelButtonText
     * @param {boolean} [options.destructive] red confirm button, default true
     * @param {() => HTMLElement|null} [options.findAnchor] the button again, when its list is rendered anew
     * @returns {Promise<boolean>} true when confirmed
     */
    static ask(anchor, options) {
        const previous = ConfirmPopover.current;
        previous?.close(false);
        if (previous?.anchor === anchor) return Promise.resolve(false);
        return new Promise((resolve) => {
            ConfirmPopover.current = new ConfirmPopover(anchor, options, resolve);
        });
    }

    /**
     * @param {HTMLElement} [anchor]
     * @returns {boolean} false when the question can't be next to it
     */
    static isVisible(anchor) {
        if (!anchor?.isConnected) return false;
        const rect = anchor.getBoundingClientRect();
        if (!rect.width || anchor.checkVisibility?.({ visibilityProperty: true }) === false) return false;
        const area = ConfirmPopover.getArea(ConfirmPopover.getScroller(anchor));
        const middle = rect.top + rect.height / 2;
        return middle >= area.top && middle <= area.bottom;
    }

    constructor(anchor, options, resolve) {
        this.resolve = resolve;
        this.findAnchor = options.findAnchor;
        this.events = new AbortController();
        this.attach(anchor);
        this.build(options);
        this.listen();
        document.body.appendChild(this.element);
        this.place(anchor.getBoundingClientRect());
        this.cancelButton.focus({ preventScroll: true });
        this.frame = requestAnimationFrame(() => this.follow());
    }

    attach(anchor) {
        this.anchor = anchor;
        this.scroller = ConfirmPopover.getScroller(anchor);
        // Buttons shown only on hover stay while the pointer is on the question
        anchor.toggleAttribute('data-confirming', true);
        // The tooltip of the button would cover the question
        anchor._tippy?.disable();
    }

    detach() {
        this.anchor.toggleAttribute('data-confirming', false);
        this.anchor._tippy?.enable();
    }

    static getScroller(element) {
        for (let el = element.parentElement; el && el !== document.body; el = el.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
        }
        return null;
    }

    build({ title, text, confirmButtonText, cancelButtonText, destructive = true }) {
        const t = (value) => window.i18n?.t?.(value, 'dialogs') || value;
        const create = (tag, className, value) => {
            const el = document.createElement(tag);
            el.className = className;
            if (value) el.textContent = t(value);
            return el;
        };
        this.element = create('div', 'confirm-popover');
        this.element.setAttribute('role', 'alertdialog');
        const addText = (className, id, value, role) => {
            if (!value) return;
            const el = create('p', className, value);
            el.id = id;
            this.element.setAttribute(role, id);
            this.element.append(el);
        };
        addText('confirm-popover-title', 'confirmPopoverTitle', title, 'aria-labelledby');
        addText('confirm-popover-text', 'confirmPopoverText', text, title ? 'aria-describedby' : 'aria-labelledby');
        this.cancelButton = create('button', 'confirm-popover-btn', cancelButtonText);
        this.confirmButton = create(
            'button',
            `confirm-popover-btn confirm-popover-${destructive ? 'destructive' : 'primary'}`,
            confirmButtonText
        );
        this.cancelButton.type = this.confirmButton.type = 'button';
        const actions = create('div', 'confirm-popover-actions');
        actions.append(this.cancelButton, this.confirmButton);
        this.element.append(actions);
    }

    listen() {
        const { signal } = this.events;
        this.cancelButton.addEventListener('click', () => this.close(false), { signal });
        this.confirmButton.addEventListener('click', () => this.close(true), { signal });
        // For the page this is a click outside of the panel that contains the button
        this.element.addEventListener('click', (e) => e.stopPropagation(), { signal });
        document.addEventListener(
            'pointerdown',
            (e) => {
                if (this.element.contains(e.target) || this.anchor.contains(e.target)) return;
                this.close(false, false);
            },
            { signal, capture: true }
        );
        document.addEventListener('keydown', (e) => this.handleKey(e), { signal, capture: true });
    }

    handleKey(e) {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            this.close(false);
        } else if (e.key === 'Tab') {
            e.preventDefault();
            const isCancel = document.activeElement === this.cancelButton;
            (isCancel ? this.confirmButton : this.cancelButton).focus();
        }
    }

    // The button moves when the chat scrolls or is dragged, and goes away with its message or panel
    follow() {
        if (!this.anchor.isConnected) {
            const anchor = this.findAnchor?.();
            if (anchor) {
                this.detach();
                this.attach(anchor);
            }
        }
        if (!ConfirmPopover.isVisible(this.anchor)) return this.close(false, false);
        const rect = this.anchor.getBoundingClientRect();
        if (rect.top !== this.rect.top || rect.left !== this.rect.left) this.place(rect);
        this.frame = requestAnimationFrame(() => this.follow());
    }

    // The visible part of the panel
    static getArea(scroller) {
        const area = scroller?.getBoundingClientRect();
        return {
            top: Math.max(0, area?.top ?? 0),
            left: Math.max(0, area?.left ?? 0),
            right: Math.min(window.innerWidth, area?.right ?? Infinity),
            bottom: Math.min(window.innerHeight, area?.bottom ?? Infinity),
        };
    }

    place(rect) {
        this.rect = rect;
        const { GAP, MARGIN } = ConfirmPopover;
        const { offsetWidth: width, offsetHeight: height } = this.element;
        const area = ConfirmPopover.getArea(this.scroller);
        // Below, so the message above its button stays readable
        const isAbove = rect.bottom + GAP + height + MARGIN > window.innerHeight;
        const center = rect.left + rect.width / 2;
        const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
        const inArea = clamp(center - width / 2, area.left + MARGIN, area.right - MARGIN - width);
        const left = clamp(inArea, MARGIN, window.innerWidth - MARGIN - width);
        this.element.dataset.side = isAbove ? 'top' : 'bottom';
        this.element.style.left = `${left}px`;
        this.element.style.top = `${isAbove ? rect.top - GAP - height : rect.bottom + GAP}px`;
        this.element.style.setProperty('--arrow-left', `${center - left}px`);
    }

    close(confirmed, returnFocus = !confirmed) {
        if (ConfirmPopover.current !== this) return;
        ConfirmPopover.current = null;
        cancelAnimationFrame(this.frame);
        this.events.abort();
        this.element.remove();
        if (returnFocus) this.anchor.focus({ preventScroll: true });
        this.detach();
        this.resolve(confirmed);
    }
}
