'use strict';

/**
 * Viewer-driven video for remote tiles.
 *
 * Tiles the user can't see (scrolled out of the strip, over the thumbnail limit, hidden...) are reported
 * to their sender, which stops sending that video on this one peer connection, and visible tiles ask for
 * a resolution that fits their rendered size. In a mesh this saves the sender's upload and encoding CPU.
 */
class VideoVisibility {
    constructor({ send, isForcedVisible = () => false, hideDelay = 1500, debounce = 200 } = {}) {
        this.send = send;
        this.isForcedVisible = isForcedVisible;
        this.hideDelay = hideDelay;
        this.debounce = debounce;
        this.tiles = new Map(); // consumerId -> state
        this.supported = typeof IntersectionObserver !== 'undefined';
        if (!this.supported) return;

        this.intersectionObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                const tile = this.findTile(entry.target);
                if (!tile) return;
                tile.intersecting = entry.isIntersecting && entry.intersectionRatio > 0;
                if (entry.boundingClientRect.height) tile.height = entry.boundingClientRect.height;
                this.schedule(tile);
            });
        });
        this.resizeObserver =
            typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver((entries) => {
                      entries.forEach((entry) => {
                          const tile = this.findTile(entry.target);
                          if (!tile || !entry.contentRect.height) return;
                          tile.height = entry.contentRect.height;
                          this.schedule(tile);
                      });
                  })
                : null;
    }

    // Rendered height (CSS px) -> wanted quality: low ~180p, medium ~360p, high = full camera resolution
    static qualityFor(height, devicePixelRatio = 1) {
        const px = height * Math.min(devicePixelRatio || 1, 1.5);
        if (px <= 200) return 'low';
        if (px <= 420) return 'medium';
        return 'high';
    }

    findTile(element) {
        for (const tile of this.tiles.values()) {
            if (tile.element === element) return tile;
        }
        return null;
    }

    observe(consumerId, element) {
        if (!this.supported || !consumerId || !element) return;
        this.unobserve(consumerId);
        const tile = {
            consumerId,
            element,
            intersecting: true,
            height: element.getBoundingClientRect?.().height || 0,
            sent: null,
            inFlight: false,
            dirty: false,
            timer: null,
        };
        this.tiles.set(consumerId, tile);
        this.intersectionObserver.observe(element);
        this.resizeObserver?.observe(element);
    }

    unobserve(consumerId) {
        const tile = this.tiles.get(consumerId);
        if (!tile) return;
        clearTimeout(tile.timer);
        this.intersectionObserver?.unobserve(tile.element);
        this.resizeObserver?.unobserve(tile.element);
        this.tiles.delete(consumerId);
    }

    // Re-evaluate every tile, e.g. when Picture-in-Picture opens or closes
    refresh() {
        this.tiles.forEach((tile) => this.schedule(tile, true));
    }

    desiredState(tile) {
        if (this.isForcedVisible(tile.element)) return { visible: true, quality: 'high' };
        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio : 1;
        return { visible: tile.intersecting, quality: VideoVisibility.qualityFor(tile.height, dpr) };
    }

    schedule(tile, immediate = false) {
        clearTimeout(tile.timer);
        const { visible } = this.desiredState(tile);
        // Hide lazily so quick scrolls or layout changes don't cause pause/resume churn
        const delay = immediate ? 0 : visible ? this.debounce : this.hideDelay;
        tile.timer = setTimeout(() => this.apply(tile), delay);
    }

    async apply(tile) {
        if (this.tiles.get(tile.consumerId) !== tile) return;
        if (tile.inFlight) {
            tile.dirty = true;
            return;
        }
        const state = this.desiredState(tile);
        const sent = tile.sent;
        if (sent && sent.visible === state.visible && (!state.visible || sent.quality === state.quality)) return;

        tile.inFlight = true;
        try {
            await this.send(tile.consumerId, state);
            tile.sent = state;
        } catch (error) {
            console.debug('Video visibility update failed', { consumerId: tile.consumerId, error: error?.message });
        } finally {
            tile.inFlight = false;
            if (tile.dirty) {
                tile.dirty = false;
                this.apply(tile);
            }
        }
    }

    clear() {
        [...this.tiles.keys()].forEach((consumerId) => this.unobserve(consumerId));
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = VideoVisibility;
