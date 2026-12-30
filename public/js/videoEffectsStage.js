'use strict';

/**
 * Last stage of the camera pipeline: camera -> background and auto framing (background-effects.js) -> video effects.
 * Feeds the effects engine (public/video-effects) with the previous stage and keeps the same output stream
 * while an effect is on, so previews and peers keep their track when the camera or the background changes.
 */
class VideoEffectsStage {
    constructor(engine) {
        this.engine = engine;
        this.source = null; // track being processed: the camera or its background output
        this.output = null;
        this.stream = null;
    }

    // Resolves the stream to show and send: the given one when no effect is on
    async apply(stream) {
        const source = stream?.getVideoTracks()[0];
        if (!this.engine?.isActive() || source?.readyState !== 'live') {
            this.release();
            return stream;
        }
        try {
            const output = await this.engine.setSourceTrack(source);
            this.source = source;
            if (this.output !== output) {
                this.output = output;
                this.stream = new MediaStream([output]);
            }
            return this.stream;
        } catch (error) {
            this.release();
            throw error;
        }
    }

    isOutputOf(stream) {
        return !!this.output && !!stream?.getVideoTracks().includes(this.output);
    }

    // Stops processing and returns the track that was processed: it keeps running, its owner decides
    release() {
        const source = this.source;
        this.source = null;
        this.output = null;
        this.stream = null;
        this.engine?.stop();
        return source;
    }
}

if (typeof module !== 'undefined' && module.exports) module.exports = VideoEffectsStage;
