'use strict';

// Server-wide layout/media defaults (config.media.conference), resolved for this device

const CONFERENCE_VIEWS = ['grid', 'speaker-top', 'speaker-bottom', 'speaker-left', 'speaker-right', 'speaker-1:1'];
const CONFERENCE_RESOLUTIONS = ['qvga', '360p', 'vga', 'hd', 'fhd'];

const CONFERENCE_DEFAULTS = {
    pauseHiddenVideo: true,
    defaultView: '',
    lockView: false,
    dominantSpeakerFocus: false,
    lockVideoQuality: false,
    desktop: { maxVisibleTiles: 0, videoResolution: 'hd', videoFps: 30, opusDtx: true },
    mobile: { maxVisibleTiles: 0, videoResolution: 'vga', videoFps: 20, opusDtx: false },
};

function resolveConferenceProfile(serverConfig, isMobile) {
    const cfg = serverConfig && typeof serverConfig === 'object' ? serverConfig : {};
    const key = isMobile ? 'mobile' : 'desktop';
    const fallback = CONFERENCE_DEFAULTS[key];
    const device = cfg[key] && typeof cfg[key] === 'object' ? cfg[key] : {};
    const positiveInt = (value, def) => {
        const n = parseInt(value, 10);
        return Number.isFinite(n) && n >= 0 ? n : def;
    };
    const flag = (value, def) => (typeof value === 'boolean' ? value : def);

    // .env values like "VGA" or " 360P" should still match
    const resolution = String(device.videoResolution ?? '')
        .trim()
        .toLowerCase();

    const defaultView = CONFERENCE_VIEWS.includes(cfg.defaultView) ? cfg.defaultView : '';
    return {
        pauseHiddenVideo: flag(cfg.pauseHiddenVideo, CONFERENCE_DEFAULTS.pauseHiddenVideo),
        defaultView,
        // Locking needs a view to lock to
        lockView: !!defaultView && flag(cfg.lockView, false),
        dominantSpeakerFocus: flag(cfg.dominantSpeakerFocus, false),
        lockVideoQuality: flag(cfg.lockVideoQuality, false),
        maxVisibleTiles: positiveInt(device.maxVisibleTiles, fallback.maxVisibleTiles),
        videoResolution: CONFERENCE_RESOLUTIONS.includes(resolution) ? resolution : fallback.videoResolution,
        videoFps: Math.min(positiveInt(device.videoFps, fallback.videoFps) || fallback.videoFps, 60),
        opusDtx: flag(device.opusDtx, fallback.opusDtx),
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { resolveConferenceProfile, CONFERENCE_DEFAULTS, CONFERENCE_VIEWS };
}
