'use strict';

class LocalStorage {
    constructor() {
        this.MEDIA_TYPE = {
            audio: 'audio',
            video: 'video',
            speaker: 'speaker',
        };

        this.P2P_INIT_CONFIG = {
            audio: true,
            video: true,
        };

        this.P2P_SETTINGS = {
            share_on_join: true,
            show_chat_on_msg: true,
            chat_on_video: '', // show new messages over the video instead of opening the chat: '' (off) | top | bottom
            transcript_show_on_msg: true,
            transcript_send_to_all: true,
            speech_in_msg: false,
            chat_time_12h: null, // null = server default (CHAT_TIME_FORMAT), true = 12-hour AM/PM, false = 24-hour
            pin_chat_by_default: true, // desktop: open the chat beside the video, not over it
            mic_noise_suppression: true, // Noise suppression using RNNoise
            mic_noise_suppression_user_set: false, // user explicitly toggled it, so the server default no longer applies
            speaker_volume: 100, // master output volume 0-100
            video_fps: 1, // default 30fps
            screen_fps: 1, // default 30fps
            screen_quality: 0, // default native
            pitch_bar: true, // volume indicator: shows the speaker whether they are loud enough
            speaking_highlight: true, // border around the active speaker's tile
            sounds: true,
            sound_events: {}, // events explicitly turned on or off by the user, the others follow the server defaults
            keep_buttons_visible: true, // Keep buttons always visible
            keep_video_buttons_visible: false, // Keep the video header buttons always visible (default: only on tile hover)
            keyboard_shortcuts: false,
            video_obj_fit: 2, // cover
            theme: 0, // dark
            theme_color: '#000000', // custom theme color
            theme_custom: false, // keep custom theme
            buttons_bar: 0, // horizontal (bottom row)
            pin_grid: 0, // speaker left
            participant_view: 'grid',
            video_aspect_ratio: 0, // automatic based on participant count
            screen_cam_layout: 'separate', // camera while screen sharing: separate | pip | split
            peer_avatar: '', // persisted avatar URL
            camera_background: { mode: 'off', image: null }, // last camera background (custom upload lives in IndexedDB)
            camera_auto_framing: false, // keep me centered: crop the camera around the faces
            gesture_hand_raise: false, // raise hand by holding up open palm for 2s
            moderation_rules: {}, // presenter: { rule: boolean } applied to the next rooms (see roomModeration.js)
            ai_access: {}, // presenter: { provider: mode } applied to the next rooms (see aiAccess.js)
        };

        this.DEVICES_COUNT = {
            audio: 0,
            speaker: 0,
            video: 0,
        };

        this.LOCAL_STORAGE_DEVICES = {
            audio: {
                count: 0,
                index: 0,
                select: null,
            },
            speaker: {
                count: 0,
                index: 0,
                select: null,
            },
            video: {
                count: 0,
                index: 0,
                select: null,
            },
        };
    }

    // ####################################################
    // SET LOCAL STORAGE
    // ####################################################

    setItemLocalStorage(key, value) {
        localStorage.setItem(key, value);
    }

    setObjectLocalStorage(name, object) {
        localStorage.setItem(name, JSON.stringify(object));
    }

    setSettings(settings) {
        this.P2P_SETTINGS = settings;
        this.setObjectLocalStorage('P2P_SETTINGS', this.P2P_SETTINGS);
    }

    setInitConfig(type, status) {
        switch (type) {
            case this.MEDIA_TYPE.audio:
                this.P2P_INIT_CONFIG.audio = status;
                break;
            case this.MEDIA_TYPE.video:
                this.P2P_INIT_CONFIG.video = status;
                break;
            default:
                break;
        }
        this.setObjectLocalStorage('P2P_INIT_CONFIG', this.P2P_INIT_CONFIG);
    }

    setLocalStorageDevices(type, index, select) {
        switch (type) {
            case this.MEDIA_TYPE.audio:
                this.LOCAL_STORAGE_DEVICES.audio.count = this.DEVICES_COUNT.audio;
                this.LOCAL_STORAGE_DEVICES.audio.index = index;
                this.LOCAL_STORAGE_DEVICES.audio.select = select;
                break;
            case this.MEDIA_TYPE.video:
                this.LOCAL_STORAGE_DEVICES.video.count = this.DEVICES_COUNT.video;
                this.LOCAL_STORAGE_DEVICES.video.index = index;
                this.LOCAL_STORAGE_DEVICES.video.select = select;
                break;
            case this.MEDIA_TYPE.speaker:
                this.LOCAL_STORAGE_DEVICES.speaker.count = this.DEVICES_COUNT.speaker;
                this.LOCAL_STORAGE_DEVICES.speaker.index = index;
                this.LOCAL_STORAGE_DEVICES.speaker.select = select;
                break;
            default:
                break;
        }
        this.setObjectLocalStorage('LOCAL_STORAGE_DEVICES', this.LOCAL_STORAGE_DEVICES);
    }

    // ####################################################
    // GET LOCAL STORAGE
    // ####################################################

    getInitConfig() {
        return this.getObjectLocalStorage('P2P_INIT_CONFIG');
    }

    getSettings() {
        return this.getObjectLocalStorage('P2P_SETTINGS');
    }

    getLocalStorageDevices() {
        return this.getObjectLocalStorage('LOCAL_STORAGE_DEVICES');
    }

    getItemLocalStorage(key) {
        localStorage.getItem(key);
    }

    getObjectLocalStorage(name) {
        return JSON.parse(localStorage.getItem(name));
    }
}
