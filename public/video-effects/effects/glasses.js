'use strict';

/**
 * MiroTalk Video Effects - 3D glasses.
 *
 * GLB model rendered with Three.js, loaded only when selected. The offset is in units of the eye
 * distance (outer eye corners), along the face axes. See public/video-effects/README.md.
 */
(function (root) {
    const VFX = root.MiroTalkVFX;
    if (!VFX?.registerEffect) return;

    VFX.registerEffect({
        id: 'glasses-3d',
        label: '3D glasses',
        order: 30,
        thumbnail: 'assets/glasses/glasses-3d-thumb.svg',
        model: {
            asset: 'assets/glasses/glasses-3d.glb',
            anchor: 'noseBridge',
            offset: [0, 0.04, 0],
            scale: 1,
            occluder: true,
        },
    });
})(typeof globalThis !== 'undefined' ? globalThis : self);
