# MiroTalk Video Effects Engine

Face accessories, beauty and colour filters for the camera, processed **locally in the browser**. No
commercial SDK, no API key and no cloud processing: video frames never leave the device for processing.

## Pipeline

```
camera track ─► (optional) background, framing ─► hidden <video>
                                                    │
                     ┌──────────────────────────────┤
                     ▼                              ▼
         FaceTracker (module worker)        WebGLRenderer / Canvas2DRenderer
         MediaPipe Face Landmarker          auto framing crop, filters shader + accessory quads
         8-15 Hz, One Euro smoothing,       (+ Three.js overlay for GLB models)
         interpolation + prediction                 │
                     └──────── face pose ───────────┤
                                                    ▼
                                         canvas.captureStream()
                                                    │
                                    processed MediaStreamTrack ─► RTCRtpSender.replaceTrack()
```

| File                              | Role                                                                                     |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| `index.js`                        | `MiroTalkVideoEffects` public API, render loop, lifecycle                                |
| `camera.js`                       | `VideoSource` (track → hidden video) and `FrameScheduler` (rVFC / worker timer)          |
| `face-tracker.js`                 | MediaPipe backends (worker, main thread), smoothing, pose, face-loss handling, far faces |
| `auto-framer.js`                  | Auto framing: crop/zoom that keeps the person centered, face mapping into the crop       |
| `workers/face-tracking-worker.js` | Module worker running Face Landmarker                                                    |
| `renderer.js`                     | WebGL2/WebGL1 renderer (filters, skin smoothing, accessories), Canvas 2D fallback        |
| `effects-manager.js`              | Effect/filter registries, asset loading and validation, accessory placement              |
| `model-renderer.js`               | Lazy Three.js renderer for GLB/GLTF accessories and realistic 3D avatars                 |
| `stream-manager.js`               | `canvas.captureStream()` output track                                                    |
| `effects/*.js`                    | Effect descriptors and filter presets                                                    |
| `assets/`                         | Original SVG artwork, 3D glasses (`glasses-3d.glb`) and 3D avatars (`avatars-3d`)        |

## Visual effects panel (UI)

`public/js/videoEffectsPanel.js` is used in Settings > Visual effects, in the pre-join (wand button) and from the
camera menu ("Visual effects"):

- Tabs **Background · Effects · Avatars · 3D Avatars · Filters** (a dot marks tabs with something on) and an
  **Auto framing** switch. Backgrounds and auto framing run in `public/js/background-effects.js`, through
  `createCameraBackgroundAdapter()` in `client.js`. Their own controls in Settings > Video and in the pre-join are
  hidden while the panel is available, and come back when the video effects are disabled.
- **Chips** of everything that is on, each removable, plus **Turn off all**. Effects and avatars are one
  selection: choosing another replaces it, choosing the active one again removes it.
- **Live self-preview** in Settings (the sent camera, no extra processing) with "Turn on camera" when it is off.
- **Filters**: presets previewed on a snapshot of the user's camera, **Touch up appearance** and **Adjust for low
  light** sliders, technical sliders under _Advanced adjustments_, and a **Custom** state after manual changes.
- **States**: camera off, "Preparing effects...", face effects unavailable (cards disabled with the reason), Touch
  up without WebGL, a slow-device hint (engine `slow` state) and errors. They are shown in the panel: a toast would
  replace the pre-join dialog.
- **Keyboard**: one tab stop per grid, arrows/Home/End move inside it; arrows switch tabs.
- **Reminders**: effects are remembered between meetings, so removable chips on the pre-join preview and an
  "Effects" badge on the own tile tell they are on.

Set `SHOW_VIDEO_EFFECTS=false` to hide the feature.

## API

```js
const effects = new MiroTalkVideoEffects({ video: localVideoElement, width: 1280, height: 720 });
await effects.initialize();
await effects.setEffect('sunglasses');
const processedTrack = effects.getStream().getVideoTracks()[0];

// or from a camera track (what MiroTalk does)
const processed = await effects.setSourceTrack(cameraTrack);
```

| Method / option                                                | Description                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `new MiroTalkVideoEffects(options)`                            | `video`, `width`/`height` (max output, never upscales), `maxFps` (30), `detectionFps` (15 desktop, 8 mobile), `delegate` (`'CPU'` default or `'GPU'`), `useWorker`, `preferWebGL`, `assetBaseUrl`, `mediapipe: { visionBundleUrl, wasmBaseUrl, modelUrl }`, `three: { threeUrl, gltfLoaderUrl }` |
| `initialize()`                                                 | Creates the renderer and output canvas                                                                                                                                                                                                                                                           |
| `setSourceTrack(track)` / `start()`                            | Processes a camera track, returns the processed track                                                                                                                                                                                                                                            |
| `getStream()` / `getOutputTrack()`                             | Processed output                                                                                                                                                                                                                                                                                 |
| `setEffect(id \| null)`                                        | Select an effect (`null`/`'none'` removes it). Rejects and keeps the previous effect if an asset is invalid                                                                                                                                                                                      |
| `setFilters({...})` / `setFilterPreset(id)` / `resetFilters()` | `brightness`, `contrast`, `saturation` (CSS filter semantics), `grayscale`, `sepia`, `temperature` (-1..1), `smoothing` (0..1, WebGL only). Manual values make the preset `null` ("Custom")                                                                                                      |
| `setAdjustments({ touchUp, lowLight })`                        | Friendly adjustments (0..1) applied on top of the preset/custom filters: skin smoothing and brightening for dark cameras                                                                                                                                                                         |
| `setAutoFraming(enabled)`                                      | Keep the person centered: crops and zooms the camera around the tracked face (see _Auto framing_)                                                                                                                                                                                                |
| `clearAll()`                                                   | Back to the plain camera: no effect, filters, adjustments or auto framing                                                                                                                                                                                                                        |
| `isActive()`                                                   | `true` when the output differs from the camera                                                                                                                                                                                                                                                   |
| `getEffects()`, `getFilterPresets()`, `getState()`             | For UIs. `getState().slow` is `true` after 4 s under `slowFps` (option, default 12)                                                                                                                                                                                                              |
| `on(event, fn)`                                                | `state`, `error` (`{ stage, error }`), `sourceended`, `destroyed`                                                                                                                                                                                                                                |
| `stop()`                                                       | Ends the output track and detaches the camera **without stopping it**; models stay loaded                                                                                                                                                                                                        |
| `destroy()`                                                    | Releases workers, MediaPipe, WebGL contexts, streams, listeners, loops and object URLs                                                                                                                                                                                                           |

`MiroTalkVideoEffects.isSupported()` is `false` when `canvas.captureStream()` is missing.

## Auto framing

Not used by MiroTalk P2P, which frames the camera before the background (`public/js/background-effects-framer.js`).
It keeps you centered as you move, like the auto framing of other meeting apps. It uses the same face tracking as the accessories and runs locally.

- `auto-framer.js` (`AutoFramer`) picks a crop of the camera with the **same aspect ratio** (the output size does
  not change): head and shoulders (forehead-chin at ~30% of the short side), the face slightly above the middle,
  zoom limited to 2x (1.6x on phones) to keep enough resolution, always inside the frame.
- The face size is the forehead-chin distance in 3D, so turning the head does not zoom in and out.
- **Far from the camera**: the landmarker's own detector only sees faces close to it. When it finds nothing,
  the full-range MediaPipe Face Detector (BlazeFace full range, ~1 MB, loaded on first use) looks for a face
  at most twice per second, then the landmarker runs on a square crop around it, taken from the full camera
  resolution. The crop follows the face (moved only when needed) until it is close enough for the whole frame;
  the landmarks are mapped back, so face effects and avatars work on far faces too.
- A **dead zone** keeps the frame perfectly still for small moves; bigger moves are eased with a critically damped
  spring (no jumps, no overshoot, frame-rate independent).
- When nobody is in view the frame is held for 1.5 s, then slowly zooms back out to the whole camera.
- The renderer only changes texture coordinates (WebGL) or the source rectangle (Canvas 2D); the face is mapped
  into the crop (`cropFace()`), so accessories and avatars stay on it. Backgrounds are applied before, so they
  are cropped along with the camera.
- It counts as "something on" (`isActive()`, the chips, **Turn off all**) and is remembered with the other effects.

## WebRTC integration (client.js)

The engine knows nothing about signaling. The camera goes through two stages, then to the previews and the peers:
camera → `prepareCameraBackground()` (background, auto framing) → `applyVideoEffects()` (`public/js/videoEffectsStage.js`).

- **New camera** (`prepareCamera()`): every captured camera passes through both stages. If the engine cannot start,
  the camera is sent without effects and the user is told.
- **Toggling effects live** (`refreshVideoEffects()`): `RTCRtpSender.replaceTrack()` swaps camera ⇄ processed track
  on the same sender, without renegotiation. Changing from one effect to another, or the background or auto framing
  while an effect is on, does not touch the sent track at all.
- **One change at a time**: pipeline changes run in `queueCameraTask()`. Never queue a task from inside another one.
- **Camera off, switched, leaving** (`stopCameraPipeline()`): ends the processed track and releases the camera.
- **Camera unplugged / revoked**: the engine emits `sourceended` and the stage is released.
- **Screen sharing and audio** are never processed.

The engine's own auto framing (`setAutoFraming()`) is not used here.

## Adding an effect

Create `effects/my-effect.js`, add its `<script>` tag in `public/views/client.html` after `effects-manager.js`,
then run `npm run lang` (labels are extracted automatically) and translate the new keys.

```js
(function (root) {
    const VFX = root.MiroTalkVFX;
    if (!VFX?.registerEffect) return;

    VFX.registerEffect({
        id: 'pirate',
        label: 'Pirate',
        order: 80, // position in the panel
        thumbnail: 'assets/masks/pirate-thumb.svg', // optional, defaults to the first layer
        layers: [
            {
                asset: 'assets/masks/eye-patch.svg', // PNG, WebP or SVG with width/height attributes
                anchor: 'rightEye', // named anchor or an array of landmark indices
                offset: [0, -0.05, -0.1], // x: towards the subject's left eye, y: towards the chin, z: into the head
                width: 0.7, // in eye distances (outer eye corners)
                pivot: [0.5, 0.5], // point of the image placed on the anchor (0..1)
                roll: 0, // extra rotation in degrees
                tilt: 0, // tilt around the horizontal axis in degrees
                flipX: false, // mirror the image (e.g. reuse one ear for both sides)
            },
        ],
    });
})(typeof globalThis !== 'undefined' ? globalThis : self);
```

Named anchors: `eyes`, `rightEye`, `leftEye`, `rightIris`, `leftIris`, `noseBridge`, `noseTip`, `noseBottom`,
`upperLip`, `mustache`, `mouth`, `chin`, `forehead` (see `ANCHORS` in `effects-manager.js`). Any of the 478
[MediaPipe face mesh landmarks](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/modules/face_geometry/data/canonical_face_model_uv_visualization.png)
can be used as an index array.

Filter presets: `VFX.registerFilterPreset({ id, label, order, filters: { ... } })` (see `effects/beauty.js`).

## Custom accessories

**2D (PNG/WebP/SVG)**: transparent background, the accessory seen from the front, horizontally centred.
Assets are rasterised once to a power-of-two texture (max 1024 px), so keep them around 600-1000 px wide. SVG
files must declare `width` and `height`. Use only artwork you own or that is licensed for redistribution.

**3D (GLB/GLTF)**: add `model` instead of (or in addition to) `layers`:

```js
VFX.registerEffect({
    id: 'my-hat-3d',
    label: '3D hat',
    thumbnail: 'assets/hats/my-hat-3d.svg',
    model: { asset: 'assets/hats/my-hat.glb', anchor: 'forehead', offset: [0, 0, 0.3], scale: 1, occluder: true },
});
```

Model convention: **1 unit = distance between the outer eye corners**, origin on the anchor, +X towards the
subject's left (image right), +Y up, +Z out of the face. `occluder` hides the parts behind the head. Three.js is
only downloaded when a 3D effect is selected. `scripts/generate-video-effects-glb.js` (MiroTalk SFU repository) shows how the bundled
glasses were generated.

### Your own picture accessory

The Effects tab accepts a link to an image or an uploaded image (PNG, JPG, WebP, GIF or SVG, 10 MB max, up to 6
accessories), the same way as the avatar pictures below. Choose where it goes first: **Head** (hat, crown),
**Eyes** (glasses, mask), **Nose** or **Mouth** (the placements use the built-in `forehead`, `eyes`, `noseTip` and
`mouth` anchors with the offsets and pivots of the bundled hats and glasses). The accessory follows the face and
the **Size** slider corrects the fit; changing the placement moves the one that is on. A PNG with a transparent
background works best. Images are read in the browser only; a link must allow cross-origin requests (CORS),
otherwise download the file and use Upload. Accessories added from a link are remembered in this browser.

## Animated head avatars

`effects/avatars.js` registers cartoon heads (cat, bear, panda, robot, alien, fox, monkey, man, woman, elf, dragon,
unicorn, two more men and women, lion, dog, rabbit, pig, penguin, owl, and the seasonal Santa Claus, reindeer,
snowman and pumpkin) and an astronaut helmet. They replace the head, follow its movements, **blink**, **raise their brows**,
**smile** and **open the mouth while talking**.

Expressions (0..1) are updated every frame:

| Expression                         | Source                                                                                  |
| ---------------------------------- | --------------------------------------------------------------------------------------- |
| `blinkRight`, `blinkLeft`, `blink` | MediaPipe blendshapes; eyelid landmarks with an adaptive open-eye reference as fallback |
| `mouthOpen`                        | Inner-lip landmark distance                                                             |
| `smile`, `browUp`                  | MediaPipe blendshapes (`mouthSmile*`, `browInnerUp`, `browOuterUp*`)                    |

Blendshape sides are checked against the landmarks during clear winks, so the avatar always winks the same eye.

Any layer can be driven by expressions. Each property takes one spec or a list (`opacity`/`scaleY` multiply,
`offsetY` adds); a spec maps `smoothstep(from, to, expression)` (optionally inverted) to `[min, max]`:

```js
drive: {
    opacity: [
        { expression: 'mouthOpen', from: 0.08, to: 0.2, invert: true }, // hidden while talking...
        { expression: 'smile', from: 0.3, to: 0.55, invert: true }, // ...and while smiling
    ],
    scaleY: { expression: 'mouthOpen', from: 0.08, to: 0.75, min: 0.42, max: 1 }, // grows downwards
    offsetY: { expression: 'browUp', from: 0.15, to: 0.6, min: 0, max: -28 }, // moves up (canvas px for avatars)
}
```

Avatars are drawn on a 600x640 canvas split into parts and placed with `VFX.registerAvatar()`:

```js
VFX.registerAvatar({
    id: 'avatar-owl',
    label: 'Owl',
    thumbnail: 'assets/avatars/owl/thumb.svg',
    size: [600, 640], // drawing canvas
    eyes: [300, 300], // canvas point placed between the user's eyes
    width: 3.15, // canvas width in eye distances (3.15 covers the head and hair)
    parts: [
        { asset: 'assets/avatars/owl/head.svg', box: [0, 0, 600, 640] },
        { asset: 'assets/avatars/owl/eye-open.svg', box: [180, 245, 110, 110], drive: { ... } },
        // brows, closed eyes, neutral/smile/open mouths; the other side reuses drawings with flipX: true
    ],
});
```

The bundled avatars are **generated** in the [MiroTalk SFU](https://github.com/miroslavpejic85/mirotalksfu)
repository: edit `scripts/generate-video-effects-avatars.js` (clean cartoon vector
art: outlines, gradients, soft shading, detailed eyes) and run `node scripts/generate-video-effects-avatars.js`;
it rewrites `assets/avatars/` and `effects/avatars.js`. Each avatar is ~20-35 KB, loaded only when selected.
Flat cartoon shapes are deliberate: they stay readable in small video tiles and compress well, while fine detail
such as fur strands shimmers when the head moves and turns into noise after video encoding.

### Your own picture

The Avatars tab accepts a link to an image or an uploaded image (PNG, JPG, WebP, GIF or SVG, 10 MB max, up to 6
pictures). The picture is one layer placed on the face (`anchor: 'eyes'`, 3 eye distances wide, eyes at 42% of its
height), so it follows the head position, size and rotation, but it **does not blink or talk**: use a PNG with a
transparent background for the best result (an opaque picture covers the face with a rectangle). The image is read
in the browser only, never uploaded. A link must allow cross-origin requests (CORS), otherwise download the file and
use Upload. The **Avatar size** slider corrects the fit; pictures added from a link are remembered in this browser.

```js
VFX.registerEffect({
    id: 'avatar-custom-mine',
    label: 'Mine',
    category: 'avatar',
    layers: [{ asset: 'https://example.com/me.png', anchor: 'eyes', width: 3, pivot: [0.5, 0.42] }],
});
```

## Realistic 3D avatars

`effects/avatars-3d.js` registers the **3D Avatars** tab: nine semi-realistic people (Microsoft Rocketbox, MIT) as
head-and-shoulders busts and a cartoon raccoon head (MediaPipe sample, Apache-2.0). They are rigged GLB models
rendered by `model-renderer.js` with image based lighting (Three.js `RoomEnvironment`) and ACES tone mapping:

- **Expressions**: every morph target named like a MediaPipe blendshape (`eyeBlinkLeft`, `jawOpen`,
  `mouthSmileLeft`, `browInnerUp`, `eyeLookInLeft`...) follows the user, smoothed between detections. Blinks come
  from the expression estimator (side-checked, landmark fallback); `jawOpen` never drops below the measured lip
  gap; without blendshapes the landmark expressions still drive jaw, smile and brows.
- **Neck**: busts have an `avatarHead` bone. The head follows the full head rotation while the shoulders take only
  30% of it, with the eyes kept on the user's eyes.
- **Straight cut**: `clipY` (model units) clips the bust with a plane that follows the shoulders.

```js
VFX.registerAvatar3D({
    id: 'avatar3d-owl',
    label: 'Owl',
    thumbnail: 'assets/avatars-3d/owl/thumb.webp',
    model: { asset: 'assets/avatars-3d/owl/model.glb', scale: 1, offset: [0, 0, 0], clipY: -3.5 },
});
```

Models follow the accessory convention (1 unit = outer eye distance, origin between the eyes, +Z out of the
face). The bundled ones are **generated** in the MiroTalk SFU repository by `scripts/generate-video-effects-3d-avatars.js` (see its header for
the dev tools to install): it converts the sources (FBX2glTF, names recovered with the three.js FBXLoader),
keeps the 52 ARKit blendshapes, lowers the arms, bakes the pose, crops the bust, adds the 2-joint neck rig,
normalizes the model, converts textures to WebP, compresses with meshopt and rewrites `effects/avatars-3d.js`;
`--thumbs` renders the thumbnails in Chrome. Each avatar is ~0.4-0.9 MB, downloaded only when selected. More
Rocketbox people (115 avatars, 40 adults with ARKit blendshapes) can be added to its `AVATARS` list (`hair`
recolours hair cards that do not match the scalp texture). Licenses:
`assets/avatars-3d/LICENSE.md`.

### Your own avatar (.glb)

The 3D Avatars tab accepts a link to a `.glb` or an uploaded `.glb` file (50 MB max, up to 6 avatars). The model is
loaded in the browser only, never uploaded, and it is fitted when loaded (`model.fit: true`): the eyes come from
the `eyeBlinkLeft`/`eyeBlinkRight` blendshapes (else `LeftEye`/`RightEye` nodes) and set the origin and the size
(1 unit = outer eye distance), the face is turned towards +Z, and a full body is cut below the shoulders. Without
eyes the model is refused. The blendshapes drive the expressions like the bundled avatars (the ARKit/MediaPipe
names; the head turns rigidly, there is no neck rig). Draco geometry and KTX2 textures work: their decoders are
only fetched for custom avatars. A link must allow cross-origin requests (CORS), otherwise download the file and
use Upload. The **Avatar size** slider corrects the fit; avatars added from a link are remembered in this browser.

```js
VFX.registerAvatar3D({
    id: 'avatar3d-custom-mine',
    label: 'Mine',
    model: { asset: 'https://example.com/me.glb', fit: true },
});
```

Try this one (MediaPipe raccoon, CORS enabled):
`https://storage.googleapis.com/mediapipe-tasks/face_landmarker/raccoon_head_small.glb`.

## Performance

- Face detection runs in a module worker on downscaled frames (640 px wide, 480 on mobile) at 15 Hz (8 Hz on
  mobile), never on the main thread unless workers are unavailable. It only runs while a face effect is selected.
- The CPU (XNNPACK, WASM SIMD) delegate is the default: reliable on every GPU/driver and it keeps the GPU free for
  rendering and encoding. Pass `delegate: 'GPU'` to the constructor to experiment.
- Rendering follows the camera frames (`requestVideoFrameCallback`), capped at `maxFps`; a worker timer takes
  over in background tabs so remote participants never get a frozen picture.
- Filters, skin smoothing and accessories are one WebGL pass plus one quad per accessory. Skin smoothing samples
  12 texels only on skin-coloured pixels and is skipped when the slider is 0.
- Landmarks are One Euro filtered (no jitter when still, low lag when moving), interpolated every frame and
  extrapolated by their velocity (max 120 ms) to hide detection latency.
- Output is capped (1920×1080 desktop, 1280×720 mobile by default) and never upscaled.
- Sources from `canvas.captureStream()` (the virtual background on Safari and Firefox) are drawn straight from their
  canvas (`track.canvas`): no extra video decode, and it avoids a WebKit bug where WebGL uploads of a video element
  playing such a track are empty (solid green output).
- Assets, the model and the worker are cached; `stop()` keeps them for instant re-activation, `destroy()` frees them.

## Browser support

Modern Chrome, Edge, Firefox and Safari. Graceful degradation:

| Missing                                     | Behaviour                                                         |
| ------------------------------------------- | ----------------------------------------------------------------- |
| `canvas.captureStream()`                    | Effects UI hidden (`MiroTalkVideoEffects.isSupported()` is false) |
| WebGL                                       | Canvas 2D renderer: accessories + CSS filters, no skin smoothing  |
| `CanvasRenderingContext2D.filter` (2D only) | Accessories only, filters disabled                                |
| Module workers / OffscreenCanvas            | Face tracking on the main thread                                  |
| Face model download / init                  | Error shown, filters and backgrounds keep working                 |

## Dependencies and licenses

Loaded from jsDelivr / Google storage at runtime, nothing added to `package.json`:

| Dependency                                  | Use                                   | License    |
| ------------------------------------------- | ------------------------------------- | ---------- |
| `@mediapipe/tasks-vision@1.2.0` (JS + WASM) | Face Landmarker, background segmenter | Apache-2.0 |
| `face_landmarker.task` (float16/1)          | Face landmark model                   | Apache-2.0 |
| `selfie_segmenter.tflite` (float16/1)       | Backgrounds (worker engine)           | Apache-2.0 |
| `three@0.181.0` + `GLTFLoader` (lazy)       | 3D accessories                        | MIT        |
| `three` meshopt decoder, `RoomEnvironment`  | 3D avatars                            | MIT        |
| `three` Draco + KTX2 loaders (lazy)         | Custom avatars                        | MIT        |

All artwork in `assets/` (SVG and the generated glasses GLB) was created for MiroTalk and is covered by the
project license, except `assets/avatars-3d/` (Microsoft Rocketbox MIT and MediaPipe Apache-2.0 models, see its
`LICENSE.md`). To self-host the runtime files, pass `mediapipe` / `three` URLs to the constructor.

## Tests

`npx mocha tests/test-videoEffects.js` covers the integration: the camera stages, live toggling, camera off and
failures, and the panel errors. The engine and the shared parts of the panel are tested in the MiroTalk SFU
repository: apply engine changes there first, then copy this folder (keep this README).

## Known limitations

- Faces smaller than ~15% of the frame width (far from the camera) are not detected (MediaPipe short-range model).
- 2D accessories are planar: they follow position, scale, roll, yaw and pitch, but hair or hands do not occlude
  them. 3D models use a simple ellipsoid head occluder.
- Only the first detected face gets accessories.
- Cartoon avatars are 2D: when the head turns far to the side they get narrower instead of showing a profile,
  and the neck and shoulders stay visible. 3D avatars turn properly; the raccoon is a head only, and the busts
  cover the user's shoulders only roughly (no body tracking). Blink detection needs the eyes to be visible (not behind tinted glasses).
- Background effects use the existing virtual background module (separate segmentation pass).
