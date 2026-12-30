'use strict';

/**
 * Configuration for controlling the visibility of buttons in the MiroTalk P2P client.
 * Set properties to true to show the corresponding buttons, or false to hide them.
 * captionBtn, showSwapCameraBtn, showScreenShareBtn, showFullScreenBtn, showVideoPipBtn, showDocumentPipBtn -> (auto-detected).
 */
let buttons = {
    main: {
        showShareQr: true,
        showShareRoomBtn: true, // For guests
        showHideMeBtn: true,
        showFullScreenBtn: true,
        showAudioBtn: true,
        showVideoBtn: true,
        showScreenBtn: true, // autodetected
        showRecordStreamBtn: true,
        showChatRoomBtn: true,
        showParticipantsBtn: true,
        showCaptionRoomBtn: true,
        showVoiceCommandsBtn: true,
        showRoomEmojiPickerBtn: true,
        showMyHandBtn: true,
        showWhiteboardBtn: true,
        showEditorBtn: true,
        showPollBtn: true,
        showBreakoutBtn: true, // Presenters only, shown when the server enables breakout rooms (BREAKOUT_ROOMS_ENABLED)
        showSnapshotRoomBtn: true,
        showFileShareBtn: true,
        showShareMediaBtn: true,
        showDocumentPipBtn: true,
        showMySettingsBtn: true,
        showAboutBtn: true, // Please keep me always true, Thank you!
        showExtraBtn: true,
    },
    chat: {
        showTogglePinBtn: true,
        showMaxBtn: true,
        showSaveMessageBtn: true,
        showMarkDownBtn: true,
        showGifBtn: true,
        showTranslateBtn: true,
        showChatGPTBtn: true,
        showFileShareBtn: true,
        showShareVideoAudioBtn: true,
        showParticipantsBtn: true,
        chatTimeFormat: '24h', // 12h | 24h
    },
    caption: {
        showTogglePinBtn: true,
        showMaxBtn: true,
    },
    settings: {
        showActiveRoomsBtn: true,
        showMicOptionsBtn: true,
        showTabRoomPeerName: true,
        showTabRoomParticipants: true,
        showTabRoomSecurity: true,
        showTabEmailInvitation: true,
        showCaptionEveryoneBtn: true,
        showMuteEveryoneBtn: true,
        showHideEveryoneBtn: true,
        showStopScreenEveryoneBtn: true,
        showEjectEveryoneBtn: true,
        showLockRoomBtn: true,
        showUnlockRoomBtn: true,
        showJoinLockBtn: true,
        showLobbyBtn: true,
        showTabModerator: true,
        showShortcutsBtn: true,
        showRoomBackground: true,
        showVideoEffects: true,
        customNoiseSuppression: true,
        customNoiseSuppressionDefault: true,
    },
    remote: {
        showAudioVolume: true,
        audioBtnClickAllowed: true,
        videoBtnClickAllowed: true,
        showVideoPipBtn: true,
        showKickOutBtn: true,
        showPresenterRoleBtn: true,
        showSnapShotBtn: true,
        showFileShareBtn: true,
        showShareVideoAudioBtn: true,
        showGeoLocationBtn: true,
        showPrivateMessageBtn: true,
        showZoomInOutBtn: false,
        showVideoFocusBtn: true,
    },
    local: {
        showVideoPipBtn: true,
        showSnapShotBtn: true,
        showVideoCircleBtn: true,
        showZoomInOutBtn: false,
        showVideoFocusBtn: true,
    },
    whiteboard: {
        whiteboardLockBtn: false,
    },
    sounds: {
        chatPublic: true,
        chatPrivate: true,
        fileReceived: true,
        participants: true,
        raiseHand: true,
        reactions: true,
        lobby: true,
        recording: true,
        interface: true,
        chatInterval: 5, // seconds
        locked: false,
    },
};
