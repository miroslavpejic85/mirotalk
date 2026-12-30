'use strict';

/**
 * MiroTalk Video Effects - cat ears, nose and whiskers.
 *
 * Offsets and widths are in units of the eye distance (outer eye corners), along the face axes:
 * x towards the subject's left eye, y towards the chin, z into the head. `pivot` is the point of
 * the image (0..1) placed on the anchor. See public/video-effects/README.md.
 */
(function (root) {
    const VFX = root.MiroTalkVFX;
    if (!VFX?.registerEffect) return;

    VFX.registerEffect({
        id: 'cat-ears',
        label: 'Cat ears',
        order: 105,
        thumbnail: 'assets/accessories/cat-thumb.svg',
        layers: [
            // Ear on the image left (subject's right), the other one is mirrored
            {
                asset: 'assets/accessories/cat-ear.svg',
                anchor: 'forehead',
                offset: [-0.6, 0.16, 0.1],
                width: 0.66,
                pivot: [0.5, 0.92],
                roll: -22,
            },
            {
                asset: 'assets/accessories/cat-ear.svg',
                anchor: 'forehead',
                offset: [0.6, 0.16, 0.1],
                width: 0.66,
                pivot: [0.5, 0.92],
                roll: 22,
                flipX: true,
            },
            {
                asset: 'assets/accessories/cat-whiskers.svg',
                anchor: 'noseTip',
                offset: [0, 0.1, 0.25],
                width: 1.55,
                pivot: [0.5, 0.55],
            },
            {
                asset: 'assets/accessories/cat-nose.svg',
                anchor: 'noseTip',
                offset: [0, 0.02, 0],
                width: 0.3,
                pivot: [0.5, 0.45],
            },
        ],
    });
})(typeof globalThis !== 'undefined' ? globalThis : self);
