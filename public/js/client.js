/*
http://patorjk.com/software/taag/#p=display&f=ANSI%20Regular&t=Client

 ██████ ██      ██ ███████ ███    ██ ████████ 
██      ██      ██ ██      ████   ██    ██    
██      ██      ██ █████   ██ ██  ██    ██    
██      ██      ██ ██      ██  ██ ██    ██    
 ██████ ███████ ██ ███████ ██   ████    ██                                                
*/

/**
 * MiroTalk P2P - Client component
 *
 * @link    GitHub: https://github.com/miroslavpejic85/mirotalk
 * @link    Official Live demo: https://p2p.mirotalk.com
 * @license Open source: AGPLv3 | Commercial/closed source (official channel): https://docs.mirotalk.com/sites/p2p/
 * @author  Miroslav Pejic - miroslav.pejic.85@gmail.com
 * @version 2.4.34
 *
 */

'use strict';

// https://www.w3schools.com/js/js_strict.asp

// This room
const myRoomId = getId('myRoomId');
const copyRoomUrlBtn = getId('copyRoomUrlBtn');
const roomSessionDuration = getRoomDuration();
const BREAKOUT_TICKET_KEY = 'mirotalk_breakout_ticket';
const roomId = getRoomId();
const myRoomUrl = window.location.origin + getJoinRoomPath(roomId); // share room url

// Images
const images = {
    caption: '../images/caption.png',
    chatgpt: '../images/chatgpt.png',
    confirmation: '../images/image-placeholder.png',
    share: '../images/share.png',
    locked: '../images/locked.png',
    videoOff: '../images/cam-off.png',
    audioOff: '../images/audio-off.png',
    audioGif: '../images/audio.gif',
    screenOff: '../images/screen-off.png',
    delete: '../images/delete.png',
    message: '../images/message.png',
    leave: '../images/leave-room.png',
    about: '../images/mirotalk-logo.gif',
    feedback: '../images/feedback.png',
    forbidden: '../images/forbidden.png',
    banned: '../images/banned.svg',
    avatar: '../images/mirotalk-logo.png',
    recording: '../images/recording.png',
    poster: '../images/loader.gif',
    geoLocation: '../images/geolocation.png',
}; // nice free icon: https://www.iconfinder.com

const className = {
    user: 'fas fa-user',
    clock: 'fas fa-clock',
    hideMeOn: 'fas fa-user-slash',
    hideMeOff: 'fas fa-user',
    audioOn: 'fas fa-microphone',
    audioOff: 'fas fa-microphone-slash',
    videoOn: 'fas fa-video',
    videoOff: 'fas fa-video-slash',
    screenOn: 'fas fa-desktop',
    screenOff: 'fas fa-stop-circle',
    handPulsate: 'fas fa-hand-paper pulsate',
    privacy: 'far fa-circle',
    snapShot: 'fas fa-camera-retro',
    pinUnpin: 'fas fa-map-pin',
    mirror: 'fas fa-arrow-right-arrow-left',
    zoomIn: 'fas fa-magnifying-glass-plus',
    zoomOut: 'fas fa-magnifying-glass-minus',
    fullScreen: 'fas fa-expand',
    fsOn: 'fas fa-compress-alt',
    fsOff: 'fas fa-expand-alt',
    msgPrivate: 'fas fa-paper-plane',
    geoLocation: 'fas fa-location-dot',
    shareFile: 'fas fa-upload',
    shareVideoAudio: 'fab fa-youtube',
    kickOut: 'fas fa-sign-out-alt',
    ban: 'fas fa-ban',
    chatOn: 'fas fa-comment',
    chatOff: 'fas fa-comment',
    ghost: 'fas fa-ghost',
    undo: 'fas fa-undo',
    captionOn: 'fas fa-closed-captioning',
    trash: 'fas fa-trash',
    edit: 'fas fa-pen',
    copy: 'fas fa-copy',
    speech: 'fas fa-volume-high',
    heart: 'fas fa-heart',
    pip: 'fas fa-images',
    screenCamLayout: 'fas fa-clone',
    hideAll: 'fas fa-eye',
    up: 'fas fa-chevron-up',
    down: 'fas fa-chevron-down',
};
// https://fontawesome.com/search?o=r&m=free

const icons = {
    lock: '<i class="fas fa-lock"></i>',
    unlock: '<i class="fas fa-lock-open"></i>',
    pitchBar: '<i class="fas fa-microphone-lines"></i>',
    speakingHighlight: '<i class="fas fa-user-check"></i>',
    sounds: '<i class="fas fa-music"></i>',
    share: '<i class="fas fa-share-alt"></i>',
    user: '<i class="fas fa-user"></i>',
    fileSend: '<i class="fas fa-file-export"></i>',
    fileReceive: '<i class="fas fa-file-import"></i>',
    codecs: '<i class="fa-solid fa-film"></i>',
    theme: '<i class="fas fa-fill-drip"></i>',
    close: '<i class="fas fa-times"></i>',
    infoBrowser: '<i class="fa-solid fa-globe"></i>',
    infoCpu: '<i class="fa-solid fa-microchip"></i>',
    infoDevice: '<i class="fa-solid fa-laptop"></i>',
    infoEngine: '<i class="fa-solid fa-gear"></i>',
    infoOs: '<i class="fa-solid fa-layer-group"></i>',
    infoDefault: '<i class="fa-solid fa-circle-info"></i>',
};

// Whiteboard and fileSharing
const fileSharingInput = '*'; // allow all file extensions
const wbPdfInput = 'application/pdf';
// Per-page image budget (data URL chars), well under the server's 2 MB whiteboard message cap
const wbPdfMaxPageChars = 600_000;
const wbImageInput = 'image/*';

// Reference dimensions for whiteboard (16:9 aspect ratio)
const wbReferenceWidth = 1920;
const wbReferenceHeight = 1080;

// Peer infos
const extraInfo = getId('extraInfo');
const isWebRTCSupported = checkWebRTCSupported();
const userAgent = navigator.userAgent;
const parser = new UAParser(userAgent);
const parserResult = parser.getResult();
const deviceType = parserResult.device.type || 'desktop';
const isMobileDevice = deviceType === 'mobile';
const isMobileSafari = isMobileDevice && parserResult.browser.name.toLowerCase().includes('safari');
const isTabletDevice = deviceType === 'tablet';
const isIPadDevice = parserResult.device.model?.toLowerCase() === 'ipad';
const isDesktopDevice = deviceType === 'desktop';
const osName = parserResult.os.name;
// UAParser: every iOS/iPadOS browser is WebKit, and an iPad in desktop mode is still detected as iPad
const isIOSDevice = osName === 'iOS' || isIPadDevice;
const osVersion = parserResult.os.version;
const browserName = parserResult.browser.name;
const browserVersion = parserResult.browser.version;
const isFirefox = browserName.toLowerCase().includes('firefox');
const peerInfo = getPeerInfo();
const thisInfo = getInfo();

// Local Storage class
const lS = new LocalStorage();
const localStorageSettings = lS.getObjectLocalStorage('P2P_SETTINGS');
const lsSettings = { ...lS.P2P_SETTINGS, ...(localStorageSettings || {}) };
console.log('LOCAL_STORAGE_SETTINGS', lsSettings);

// Server-wide layout/media defaults for this device (config.conference), loaded with /buttons
let conferenceProfile = resolveConferenceProfile(null, isMobileDevice);

// Check if embedded inside an iFrame
const isEmbedded = window.self !== window.top;

// Check if PIP is supported by this browser
const showVideoPipBtn = document.pictureInPictureEnabled;

// Check if Document PIP is supported by this browser
const showDocumentPipBtn = !isEmbedded && 'documentPictureInPicture' in window;

// Loading div
const loadingDiv = getId('loadingDiv');

// Video/Audio media container
const videoMediaContainer = getId('videoMediaContainer');
const videoPinMediaContainer = getId('videoPinMediaContainer');
const audioMediaContainer = getId('audioMediaContainer');

// Share Room QR popup
const qrRoomPopupContainer = getId('qrRoomPopupContainer');

// Init audio-video
const initUser = getId('initUser');
const initVideoContainer = getQs('.init-video-container');
const initVideo = getId('initVideo');
const initVideoOff = getId('initVideoOff');
const initVideoOffAvatar = getId('initVideoOffAvatar');
const initVideoOffText = getId('initVideoOffText');
const initVideoBtn = getId('initVideoBtn');
const initAudioBtn = getId('initAudioBtn');
const initScreenShareBtn = getId('initScreenShareBtn');
const initVideoMirrorBtn = getId('initVideoMirrorBtn');
const initUsernameEmojiButton = getId('initUsernameEmojiButton');
const initExitBtn = getId('initExitBtn');
const initMediaNotice = getId('initMediaNotice');
const initMediaNoticeText = getId('initMediaNoticeText');
const initMediaRetryBtn = getId('initMediaRetryBtn');
const initVideoSelect = getId('initVideoSelect');
const initMicrophoneSelect = getId('initMicrophoneSelect');
const initSpeakerSelect = getId('initSpeakerSelect');
const usernameEmoji = getId('usernameEmoji');

// Buttons bar
const shareRoomBtn = getId('shareRoomBtn');
const recordStreamBtn = getId('recordStreamBtn');
const fullScreenBtn = getId('fullScreenBtn');
const chatRoomBtn = getId('chatRoomBtn');
const participantsSplit = getId('participantsSplit');
const participantsBtn = getId('participantsBtn');
const participantsCountBadge = getId('participantsCountBadge');
const participantsActionsDropdown = getId('participantsActionsDropdown');
const participantsActionsButton = getId('participantsActionsButton');
const participantsActionsMenu = getId('participantsActionsMenu');
const participantsInviteBtn = getId('participantsInviteBtn');
const participantsCopyInviteLinkBtn = getId('participantsCopyInviteLinkBtn');
const participantsEmailInviteBtn = getId('participantsEmailInviteBtn');
const captionBtn = getId('captionBtn');
const roomEmojiPickerBtn = getId('roomEmojiPickerBtn');
const whiteboardBtn = getId('whiteboardBtn');
const editorBtn = getId('editorBtn');
const pollBtn = getId('pollBtn');
const breakoutBtn = getId('breakoutBtn');
const snapshotRoomBtn = getId('snapshotRoomBtn');
const fileShareBtn = getId('fileShareBtn');
const shareMediaBtn = getId('shareMediaBtn');
const documentPiPBtn = getId('documentPiPBtn');
const openConnectivitySettingsBtn = getId('openConnectivitySettingsBtn');
const openNetworkSettingsBtn = getId('openNetworkSettingsBtn');
const aboutBtn = getId('aboutBtn');

// Buttons bottom
const bottomButtons = getId('bottomButtons');
const audioBtn = getId('audioBtn');
const videoBtn = getId('videoBtn');
const videoDropdown = getId('videoDropdown');
const audioDropdown = getId('audioDropdown');
const videoToggle = getId('videoToggle');
const audioToggle = getId('audioToggle');
const videoMenu = getId('videoMenu');
const audioMenu = getId('audioMenu');
const swapCameraBtn = getId('swapCameraBtn');
const hideMeBtn = getId('hideMeBtn');
const screenShareBtn = getId('screenShareBtn');
const myHandBtn = getId('myHandBtn');
const myHandSplit = getId('myHandSplit');
const myHandReactionsDropdown = getId('myHandReactionsDropdown');
const myHandReactionsBtn = getId('myHandReactionsBtn');
const myHandReactionsMenu = getId('myHandReactionsMenu');
const myHandRoomReactionsBtn = getId('myHandRoomReactionsBtn');
const myHandGestureBtn = getId('myHandGestureBtn');
const mySettingsBtn = getId('mySettingsBtn');
const settingsSplit = getId('settingsSplit');
const settingsExtraDropdown = getId('settingsExtraDropdown');
const settingsExtraToggle = getId('settingsExtraToggle');
const settingsExtraMenu = getId('settingsExtraMenu');
const leaveRoomBtn = getId('leaveRoomBtn');

const exitDropdown = getId('exitDropdown');
const exitMenu = getId('exitMenu');
const exitLeaveBtn = getId('exitLeaveBtn');
const exitLeaveAllBtn = getId('exitLeaveAllBtn');

// Room Emoji Picker
const closeEmojiPickerContainer = getId('closeEmojiPickerContainer');
const emojiPickerContainer = getId('emojiPickerContainer');
const userEmoji = getId(`userEmoji`);

// Chat room
const msgerDraggable = getId('msgerDraggable');
const msgerHeader = getId('msgerHeader');
const msgerTogglePin = getId('msgerTogglePin');
const msgerTheme = getId('msgerTheme');
const msgerCPBtn = getId('msgerCPBtn');
const msgerDropDownMenuBtn = getId('msgerDropDownMenuBtn');
const msgerDropDownContent = getId('msgerDropDownContent');
const msgerSidebarDropDownMenuBtn = getId('msgerSidebarDropDownMenuBtn');
const msgerSidebarDropDownContent = getId('msgerSidebarDropDownContent');

const msgerClean = getId('msgerClean');
const msgerSaveBtn = getId('msgerSaveBtn');
const msgerRoomChatItem = getId('msgerRoomChatItem');
const msgerConversationTitle = getId('msgerConversationTitle');
const msgerConversationMeta = getId('msgerConversationMeta');
const msgerChat = getId('msgerChat');
const msgerEmptyNotice = getId('msgerEmptyNotice');
const msgerEmptyParticipantsNotice = getId('msgerEmptyParticipantsNotice');
const msgerMain = document.querySelector('.msger-main');
const msgerEmojiBtn = getId('msgerEmojiBtn');
const msgerGifBtn = getId('msgerGifBtn');
const msgerTranslateBtn = getId('msgerTranslateBtn');
const msgerTranslateBadge = getId('msgerTranslateBadge');
const msgerTranslatePicker = getId('msgerTranslatePicker');
const msgerTranslateList = getId('msgerTranslateList');
const msgerMarkdownBtn = getId('msgerMarkdownBtn');
const msgerShareFileBtn = getId('msgerShareFileBtn');
const msgerVideoUrlBtn = getId('msgerVideoUrlBtn');
const msgerInput = getId('msgerInput');
const msgerCleanTextBtn = getId('msgerCleanTextBtn');
const msgerPasteBtn = getId('msgerPasteBtn');
const msgerShowChatOnMsgDiv = getId('msgerShowChatOnMsgDiv');
const msgerShowChatOnMsg = getId('msgerShowChatOnMsg');
const msgerSpeechMsgDiv = getId('msgerSpeechMsgDiv');
const msgerSpeechMsg = getId('msgerSpeechMsg');
const msgerTime12h = getId('msgerTime12h');
const msgerSendBtn = getId('msgerSendBtn');

const chatInputEmoji = {
    '<3': '❤️',
    '</3': '💔',
    ':D': '😀',
    ':)': '😃',
    ';)': '😉',
    ':(': '😒',
    ':p': '😛',
    ';p': '😜',
    ":'(": '😢',
    ':+1:': '👍',
    ':*': '😘',
    ':O': '😲',
    ':|': '😐',
    ':*(': '😭',
    XD: '😆',
    ':B': '😎',
    ':P': '😜',
    '<(': '👎',
    '>:(': '😡',
    ':S': '😟',
    ':X': '🤐',
    ';(': '😥',
    ':T': '😖',
    ':@': '😠',
    ':$': '🤑',
    ':&': '🤗',
    ':#': '🤔',
    ':!': '😵',
    ':W': '😷',
    ':%': '🤒',
    ':*!': '🤩',
    ':G': '😬',
    ':R': '😋',
    ':M': '🤮',
    ':L': '🥴',
    ':C': '🥺',
    ':F': '🥳',
    ':Z': '🤢',
    ':^': '🤓',
    ':K': '🤫',
    ':D!': '🤯',
    ':H': '🧐',
    ':U': '🤥',
    ':V': '🤪',
    ':N': '🥶',
    ':J': '🥴',
}; // https://github.com/wooorm/gemoji/blob/main/support.md

const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥'];
const CHAT_GPT_PEER_ID = 'chatgpt';
const CHAT_GPT_NAME = 'ChatGPT';

const roomEmojiBurstState = {
    startedAt: 0,
    anchorX: 0,
    anchorY: 0,
    count: 0,
};

// Chat room emoji picker
const msgerEmojiPicker = getId('msgerEmojiPicker');

// Chat room GIF picker (KLIPY)
const msgerGifPicker = getId('msgerGifPicker');
const msgerGifSearchInput = getId('msgerGifSearchInput');
const msgerGifResults = getId('msgerGifResults');
const msgerGifStatus = getId('msgerGifStatus');

// Chat room connected peers
const msgerCP = getId('msgerCP');
const msgerCPChat = getId('msgerCPChat');
const msgerCPHeader = getId('msgerCPHeader');
const msgerCPCloseBtn = getId('msgerCPCloseBtn');
const msgerCPList = getId('msgerCPList');
const msgerParticipantsList = getId('msgerParticipantsList');
const searchPeerBarName = getId('searchPeerBarName');
const msgerCPDropDownMenuBtn = getId('msgerCPDropDownMenuBtn');
const msgerCPDropDownContent = getId('msgerCPDropDownContent');

renderMsgerRoomActionsDropdown(msgerCPDropDownContent);
renderMsgerRoomActionsDropdown(msgerSidebarDropDownContent, 'Desktop');

// Caption section
const captionDraggable = getId('captionDraggable');
const captionHeader = getId('captionHeader');
const captionTogglePin = getId('captionTogglePin');
const captionTheme = getId('captionTheme');
const captionMaxBtn = getId('captionMaxBtn');
const captionMinBtn = getId('captionMinBtn');
const captionClean = getId('captionClean');
const captionSaveBtn = getId('captionSaveBtn');
const captionClose = getId('captionClose');
const captionDropDownMenuBtn = getId('captionDropDownMenuBtn');
const captionDropDownContent = getId('captionDropDownContent');
const transcriptShowOnMsgEl = getId('transcriptShowOnMsg');
const transcriptSendToAllEl = getId('transcriptSendToAll');
const transcriptWhisperModeEl = getId('transcriptWhisperMode');
const transcriptWhisperLi = getId('transcriptWhisperLi');
const captionChat = getId('captionChat');
const captionEmptyNotice = getId('captionEmptyNotice');
const captionFooter = getId('captionFooter');

// My settings
const mySettings = getId('mySettings');
const mySettingsHeader = getId('mySettingsHeader');
const mySessionTime = getId('mySessionTime'); // conference session time
const tabVideoBtn = getId('tabVideoBtn');
const tabAudioBtn = getId('tabAudioBtn');
const tabVideoShareBtn = getId('tabVideoShareBtn');
const tabRecordingBtn = getId('tabRecordingBtn');
const recordingTypeSelect = getId('recordingTypeSelect');
const recordingScreenOption = getId('recordingScreenOption');
const tabProfileBtn = getId('tabProfileBtn');
const tabShortcutsBtn = getId('tabShortcutsBtn');
const tabConnectivityBtn = getId('tabConnectivityBtn');
const tabNetworkBtn = getId('tabNetworkBtn');
const tabLayoutBtn = getId('tabLayoutBtn');
const networkIP = getId('networkIP');
const networkHost = getId('networkHost');
const networkStun = getId('networkStun');
const networkTurn = getId('networkTurn');
const tabRoomBtn = getId('tabRoomBtn');
const roomSendEmailBtn = getId('roomSendEmailBtn');
const tabStylingBtn = getId('tabStylingBtn');
const tabLanguagesBtn = getId('tabLanguagesBtn');
const mySettingsCloseBtn = getId('mySettingsCloseBtn');
const mySettingsNav = getId('mySettingsNav');
const mySettingsNavToggleBtn = getId('mySettingsNavToggleBtn');
const mySettingsNavBackdrop = getId('mySettingsNavBackdrop');
const myPeerNameSet = getId('myPeerNameSet');
const myPeerNameSetBtn = getId('myPeerNameSetBtn');
const myProfileAvatarUploadBtn = getId('myProfileAvatarUploadBtn');
const myProfileAvatarResetBtn = getId('myProfileAvatarResetBtn');
const switchSounds = getId('switchSounds');
const switchShare = getId('switchShare');
const switchKeepButtonsVisible = getId('switchKeepButtonsVisible');
const keepButtonsVisibleBtn = getId('keepButtonsVisibleBtn');
const switchKeepVideoButtonsVisible = getId('switchKeepVideoButtonsVisible');
const pinChatByDefaultRow = getId('pinChatByDefaultRow');
const switchPinChatByDefault = getId('switchPinChatByDefault');
const keepAwakeButton = getId('keepAwakeButton');
const switchKeepAwake = getId('switchKeepAwake');

const switchPushToTalk = getId('switchPushToTalk');
const switchAudioPitchBar = getId('switchAudioPitchBar');
const switchSpeakingHighlight = getId('switchSpeakingHighlight');
const audioInputSelect = getId('audioSource');
const audioOutputSelect = getId('audioOutput');
const audioOutputDiv = getId('audioOutputDiv');
const speakerTestBtn = getId('speakerTestBtn');
const speakerVolume = getId('speakerVolume');
const speakerVolumeValue = getId('speakerVolumeValue');
const videoSelect = getId('videoSource');
const settingsVideoPreview = getId('settingsVideoPreview');
const settingsVideoPreviewVideo = getId('settingsVideoPreviewVideo');
const videoQualitySelect = getId('videoQuality');
const backgroundEffectSelect = getId('backgroundEffectSelect');
const backgroundImageInput = getId('backgroundImageInput');
const backgroundImageGrid = getId('backgroundImageGrid');
const backgroundEffectsSection = getId('backgroundEffectsSection');
const backgroundEffectLoading = getId('backgroundEffectLoading');
const initBackgroundEffectSelect = getId('initBackgroundEffectSelect');
const initBackgroundImageInput = getId('initBackgroundImageInput');
const initBackgroundImageGrid = getId('initBackgroundImageGrid');
const initBackgroundEffectsSection = getId('initBackgroundEffectsSection');
const initBackgroundEffectLoading = getId('initBackgroundEffectLoading');
const initBackgroundError = getId('initBackgroundError');
const initBackgroundPicker = getId('initBackgroundPicker');
const initBackgroundPickerOpenBtn = getId('initBackgroundPickerOpenBtn');
const initBackgroundPickerCloseBtn = getId('initBackgroundPickerCloseBtn');
const autoFramingDiv = getId('autoFramingDiv');
const switchAutoFraming = getId('switchAutoFraming');
const initAutoFramingBtn = getId('initAutoFramingBtn');
const gestureHandRaiseDiv = getId('gestureHandRaiseDiv');
const switchGestureHandRaise = getId('switchGestureHandRaise');
let gestureHandRaiseEnabled = false;
let handGestureManager = null;
let cameraEffects = null;
let cameraAutoFraming = false; // keep me centered: crops the camera around the faces (with or without a background)
let backgroundImage = null; // decoded <img>, or a hidden looping <video> for video backgrounds
let backgroundImageSource = null; // { type: 'preset' | 'custom', url, video? }
let backgroundCustomImageUrl = null;
let backgroundCustomIsVideo = false;
let backgroundCustomPosterUrl = null; // thumbnail of an uploaded video
let backgroundEffectsBusy = false;
const cameraBackgroundDB = typeof createImageStore === 'function' ? createImageStore('cameraBackgroundDB') : null;
const CAMERA_BG_CUSTOM_KEY = 'custom';
const videoFpsSelect = getId('videoFps');
const videoFpsDiv = getId('videoFpsDiv');
const screenFpsSelect = getId('screenFps');
const screenQualitySelect = getId('screenQuality');
const pushToTalkDiv = getId('pushToTalkDiv');
const recordingActionBtn = getId('recordingActionBtn');
const pauseRecBtn = getId('pauseRecBtn');
const resumeRecBtn = getId('resumeRecBtn');
const recordingTime = getId('recordingTime');
const lastRecordingInfo = getId('lastRecordingInfo');
const themeSelect = getId('mirotalkTheme');
const videoObjFitSelect = getId('videoObjFitSelect');
const btnsBarSelect = getId('mainButtonsBarPosition');
const BtnAspectRatio = getId('BtnAspectRatio');
const participantViewDropdown = getId('participantViewDropdown');
const participantViewButton = getId('participantViewButton');
const participantViewMenu = getId('participantViewMenu');
const participantViewMode = getId('participantViewMode');
const screenCamLayoutSelect = getId('screenCamLayoutSelect');
const pinUnpinGridDiv = getId('pinUnpinGridDiv');
const pinVideoPositionSelect = getId('pinVideoPositionSelect');
const tabRoomPeerName = getId('tabRoomPeerName');
const tabRoomParticipants = getId('tabRoomParticipants');
const roomAccessSection = getId('roomAccessSection');
const tabRoomSecurity = getId('tabRoomSecurity');
const tabEmailInvitation = getId('tabEmailInvitation');
const noiseSuppressionBtn = getId('noiseSuppressionBtn');
const isPeerPresenter = getId('isPeerPresenter');
const peersCount = getId('peersCount');
const screenFpsDiv = getId('screenFpsDiv');
const screenQualityDiv = getId('screenQualityDiv');
const screenSharingSection = getId('screenSharingSection');
const screenSharingTitle = getId('screenSharingTitle');
const switchShortcuts = getId('switchShortcuts');

// Audio options
const micOptionsDiv = getId('micOptionsDiv');
const switchNoiseSuppression = getId('switchNoiseSuppression');
const labelNoiseSuppression = getId('labelNoiseSuppression');

// Tab Media
const shareMediaAudioVideoBtn = getId('shareMediaAudioVideoBtn');
const shareMediaUrlInput = getId('shareMediaUrlInput');
const shareMediaFileField = getId('shareMediaFileField');
const shareMediaFileBtn = getId('shareMediaFileBtn');

// My whiteboard
const whiteboard = getId('whiteboard');
const whiteboardHeader = getId('whiteboardHeader');
const whiteboardBottomDragHandle = getId('whiteboardBottomDragHandle');
const whiteboardBottomLeftDragHandle = getId('whiteboardBottomLeftDragHandle');
const whiteboardTitle = getId('whiteboardTitle');
const whiteboardOptions = getId('whiteboardOptions');
const wbDrawingColorEl = getId('wbDrawingColorEl');
const whiteboardGhostButton = getId('whiteboardGhostButton');
const whiteboardGridBtn = getId('whiteboardGridBtn');
const wbBackgroundColorEl = getId('wbBackgroundColorEl');
const whiteboardPencilBtn = getId('whiteboardPencilBtn');
const whiteboardVanishingBtn = getId('whiteboardVanishingBtn');
const whiteboardObjectBtn = getId('whiteboardObjectBtn');
const whiteboardEraserBtn = getId('whiteboardEraserBtn');
const whiteboardUndoBtn = getId('whiteboardUndoBtn');
const whiteboardRedoBtn = getId('whiteboardRedoBtn');
const whiteboardResponsiveActionsMenu = getId('whiteboardResponsiveActionsMenu');
const whiteboardDropDownMenuBtn = getId('whiteboardDropDownMenuBtn');
const whiteboardDropdownMenu = getId('whiteboardDropdownMenu');
const whiteboardParticipantNamesControl = getId('whiteboardParticipantNamesControl');
const whiteboardParticipantNamesSwitch = getId('whiteboardParticipantNamesSwitch');
const whiteboardImgFileBtn = getId('whiteboardImgFileBtn');
const whiteboardPdfFileBtn = getId('whiteboardPdfFileBtn');
const whiteboardImgUrlBtn = getId('whiteboardImgUrlBtn');
const whiteboardTextBtn = getId('whiteboardTextBtn');
const whiteboardStickyNoteBtn = getId('whiteboardStickyNoteBtn');
const whiteboardLineBtn = getId('whiteboardLineBtn');
const whiteboardArrowBtn = getId('whiteboardArrowBtn');
const whiteboardRectBtn = getId('whiteboardRectBtn');
const whiteboardDiamondBtn = getId('whiteboardDiamondBtn');
const whiteboardTriangleBtn = getId('whiteboardTriangleBtn');
const whiteboardCircleBtn = getId('whiteboardCircleBtn');
const whiteboardFrameBtn = getId('whiteboardFrameBtn');
const whiteboardGroupBtn = getId('whiteboardGroupBtn');
const whiteboardUngroupBtn = getId('whiteboardUngroupBtn');
const whiteboardSaveBtn = getId('whiteboardSaveBtn');
const whiteboardCleanBtn = getId('whiteboardCleanBtn');
const whiteboardLockBtn = getId('whiteboardLockBtn');
const whiteboardUnlockBtn = getId('whiteboardUnlockBtn');
const whiteboardCloseBtn = getId('whiteboardCloseBtn');
const whiteboardShortcutsBtn = getId('whiteboardShortcutsBtn');
const whiteboardShortcutsContent = getId('whiteboardShortcutsContent');
const whiteboardZoomOutBtn = getId('whiteboardZoomOutBtn');
const whiteboardZoomResetBtn = getId('whiteboardZoomResetBtn');
const whiteboardZoomInBtn = getId('whiteboardZoomInBtn');
const whiteboardZoomFitBtn = getId('whiteboardZoomFitBtn');

// Shared editor
const editorRoom = getId('editorRoom');
const editorHeader = getId('editorHeader');
const editorContainer = getId('editorContainer');
const editorLockStatus = getId('editorLockStatus');
const editorShareBtn = getId('editorShareBtn');
const editorLockBtn = getId('editorLockBtn');
const editorUnlockBtn = getId('editorUnlockBtn');
const editorCopyBtn = getId('editorCopyBtn');
const editorSaveBtn = getId('editorSaveBtn');
const editorClearBtn = getId('editorClearBtn');
const editorCloseBtn = getId('editorCloseBtn');

// Polls
const pollRoom = getId('pollRoom');
const pollHeader = getId('pollHeader');
const pollCount = getId('pollCount');
const pollNewBtn = getId('pollNewBtn');
const pollCloseBtn = getId('pollCloseBtn');
const pollEmptyNewBtn = getId('pollEmptyNewBtn');
const pollTabPolls = getId('pollTabPolls');
const pollTabQuiz = getId('pollTabQuiz');
const pollPanePolls = getId('pollPanePolls');
const pollPaneQuiz = getId('pollPaneQuiz');
const quizCount = getId('quizCount');
const quizEmptyNewBtn = getId('quizEmptyNewBtn');

// Breakout rooms
const breakoutRoom = getId('breakoutRoom');
const breakoutHeader = getId('breakoutHeader');
const breakoutCloseBtn = getId('breakoutCloseBtn');

// Room actions buttons
const captionEveryoneBtn = getId('captionEveryoneBtn');
const captionEveryoneStopBtn = getId('captionEveryoneStopBtn');
const noiseSuppressionOnEveryoneBtn = getId('noiseSuppressionOnEveryoneBtn');
const noiseSuppressionOffEveryoneBtn = getId('noiseSuppressionOffEveryoneBtn');
const noiseSuppressionOnEveryoneBtnDesktop = getId('noiseSuppressionOnEveryoneBtnDesktop');
const noiseSuppressionOffEveryoneBtnDesktop = getId('noiseSuppressionOffEveryoneBtnDesktop');
const muteEveryoneBtn = getId('muteEveryoneBtn');
const hideEveryoneBtn = getId('hideEveryoneBtn');
const stopScreenEveryoneBtn = getId('stopScreenEveryoneBtn');
const ejectEveryoneBtn = getId('ejectEveryoneBtn');
const captionEveryoneBtnDesktop = getId('captionEveryoneBtnDesktop');
const captionEveryoneStopBtnDesktop = getId('captionEveryoneStopBtnDesktop');
const muteEveryoneBtnDesktop = getId('muteEveryoneBtnDesktop');
const hideEveryoneBtnDesktop = getId('hideEveryoneBtnDesktop');
const stopScreenEveryoneBtnDesktop = getId('stopScreenEveryoneBtnDesktop');
const ejectEveryoneBtnDesktop = getId('ejectEveryoneBtnDesktop');
const activeRoomsBtn = getId('activeRoomsBtn');
const lockRoomBtn = getId('lockRoomBtn');
const unlockRoomBtn = getId('unlockRoomBtn');
const joinLockBtn = getId('joinLockBtn');
const joinUnlockBtn = getId('joinUnlockBtn');
const lobbyOnBtn = getId('lobbyOnBtn');
const lobbyOffBtn = getId('lobbyOffBtn');

// File send progress
const sendFileDiv = getId('sendFileDiv');
const sendFileDragHandle = getId('sendFileDragHandle');
const sendFilePercentage = getId('sendFilePercentage');
const sendFileInfo = getId('sendFileInfo');
const sendProgress = getId('sendProgress');
const sendAbortBtn = getId('sendAbortBtn');

// File receive progress
const receiveFileDiv = getId('receiveFileDiv');
const receiveFileDragHandle = getId('receiveFileDragHandle');
const receiveFilePercentage = getId('receiveFilePercentage');
const receiveFileInfo = getId('receiveFileInfo');
const receiveProgress = getId('receiveProgress');
const receiveHideBtn = getId('receiveHideBtn');
const receiveAbortBtn = getId('receiveAbortBtn');

// Speech recognition
const speechRecognitionIcon = getId('speechRecognitionIcon');
const speechRecognitionStart = getId('speechRecognitionStart');
const speechRecognitionStop = getId('speechRecognitionStop');

// Media
const sinkId = 'sinkId' in HTMLMediaElement.prototype;

// Disconnect banner
const banner = getId('disconnectBanner');
const icon = getId('disconnectBannerIcon');
const title = getId('disconnectBannerTitle');
const msg = getId('disconnectBannerMsg');
const spinner = getId('disconnectBannerSpinner');
let disconnectBannerRafId = null;
let disconnectBannerHideTimer = null;
let isServerRestarting = false; // Set when the server announces a planned shutdown (e.g. update/redeploy)
const defaultServerRestartBannerMessage =
    'MiroTalk is updating.\nYou may be briefly disconnected while the server restarts.\nPlease reconnect in a moment.';
let serverRestartBannerMessage = defaultServerRestartBannerMessage;

//....

const isRulesActive = true; // Presenter can do anything, guest is slightly moderate, if false no Rules for the room.
const forceCamMaxResolutionAndFps = false; // This force the webCam to max resolution as default, up to 8k and 60fps (very high bandwidth are required) if false, you can set it from settings
const useAvatarSvg = true; // if false the cam-Off avatar = images.avatar

// Gravatar URL -> initials avatar, used when the email has no Gravatar (see genGravatar)
const gravatarFallbacks = new Map();

document.addEventListener(
    'error',
    (e) => {
        const img = e.target;
        if (!(img instanceof HTMLImageElement)) return;
        const fallback = gravatarFallbacks.get(img.src);
        if (fallback) img.src = fallback;
    },
    true
);

/**
 * Determines the video zoom mode.
 * If set to true, the video zooms at the center of the frame.
 * If set to false, the video zooms at the cursor position.
 */
const ZOOM_CENTER_MODE = false;
const ZOOM_IN_OUT_ENABLED = true; // Video Zoom in/out default (true)

// Color Picker:

const keepCustomTheme = getId('keepCustomTheme');

const themeCustom = {
    input: getId('themeColorPicker'),
    color: lsSettings.theme_color ? lsSettings.theme_color : '#000000',
    keep: lsSettings.theme_custom ? lsSettings.theme_custom : false,
};

const pickr = Pickr.create({
    el: themeCustom.input,
    theme: 'classic', // or 'monolith', or 'nano'
    default: themeCustom.color,
    useAsButton: true,
    swatches: [
        'rgba(244, 67, 54, 1)',
        'rgba(233, 30, 99, 0.95)',
        'rgba(156, 39, 176, 0.9)',
        'rgba(103, 58, 183, 0.85)',
        'rgba(63, 81, 181, 0.8)',
        'rgba(33, 150, 243, 0.75)',
        'rgba(3, 169, 244, 0.7)',
        'rgba(0, 188, 212, 0.7)',
        'rgba(0, 150, 136, 0.75)',
        'rgba(76, 175, 80, 0.8)',
        'rgba(139, 195, 74, 0.85)',
        'rgba(205, 220, 57, 0.9)',
        'rgba(255, 235, 59, 0.95)',
        'rgba(255, 193, 7, 1)',
    ],
    components: {
        preview: true,
        opacity: true,
        hue: true,
    },
})
    .on('init', (pickr) => {
        themeCustom.input.value = pickr.getSelectedColor().toHEXA().toString(0);
    })
    .on('change', (color) => {
        themeCustom.color = color.toHEXA().toString();
        themeCustom.input.value = themeCustom.color;
        setCustomTheme();
    })
    .on('changestop', () => {
        lsSettings.theme_color = themeCustom.color;
        lS.setSettings(lsSettings);
    });

// Room
let thisMaxRoomParticipants = 8;

// misc
let swBg = 'rgba(0, 0, 0, 0.7)'; // swAlert background color
let isDocumentOnFullScreen = false;
let isToggleExtraBtnClicked = false;
let hasTemporaryAvatar = !!(lsSettings.peer_avatar && isValidAvatarURL(lsSettings.peer_avatar));

// peer
let myPeerId; // This socket.id
let myPeerUUID = getUUID(); // Unique peer id
let myPeerName = getPeerName();
let myPeerAvatar = getPeerAvatar();
let myToken = getPeerToken(); // peer JWT
let isPresenter = false; // True Who init the room (aka first peer joined)
let myHandStatus = false;
let myVideoStatus = false;
let myAudioStatus = false;
let myScreenStatus = false;
let isScreenEnabled = getScreenEnabled();
let notify = getNotify(); // popup room sharing on join
let chat = getChat(); // popup chat on join
let notifyBySound = true; // turn on - off sound notifications
let isPeerReconnected = false;

// media
let useAudio = true; // User allow for microphone usage
let useVideo = true; // User allow for camera usage
let isEnumerateVideoDevices = false;
let isEnumerateAudioDevices = false;
let mediaErrors = { audio: null, video: null }; // last getUserMedia error name per device type
let isRetryingMedia = false;

// video/audio player
let isVideoUrlPlayerOpen = false;
let videoUrlPlayerSync = null; // shared media play/pause/seek sync state
let pinnedVideoPlayerId = null;

// connection
let signalingSocket; // socket.io connection to our webserver
let peerConnections = {}; // keep track of our peer connections, indexed by peer_id == socket.io id
let chatDataChannels = {}; // keep track of our peer chat data channels
let fileDataChannels = {}; // keep track of our peer file sharing data channels
let networkGatheredIP = { address: '', priority: 0 }; // best own address from gathered ICE candidates (see getIceCandidateDisplayAddress)
let networkGatheredIPv4 = {}; // first own IPv4 address gathered per ICE candidate type (host/srflx/relay)
let networkActiveIP = ''; // own address of the ICE path in use, shown in Settings > Connectivity when known
let connectivityStatusSeq = 0; // drops stale async updateConnectivityStatus results
let allPeers = {}; // keep track of all peers in the room, indexed by peer_id == socket.io id
let pendingIceCandidates = {}; // keep track of pending ICE candidates before the peer connection is ready, indexed by peer_id == socket.io id

let lastStats = null;

// stream
let isRNNoiseSupported = true; // Built in noise supression
let initStream; // initial webcam stream
let initGravatarTimer = null;
let initGravatarToken = 0;
let localVideoMediaStream; // my webcam
let localScreenMediaStream; // my screen share
let localScreenDisplayStream; // raw getDisplayMedia stream (may include audio)
let localAudioMediaStream; // my microphone
let noiseProcessor = null; // RNNoise audio processing
let noiseSuppressionRequest = 0;
let noiseSuppressionConstraints = Promise.resolve();
let noiseSuppressionSwitchRequest = 0;
let microphoneRequest = 0;
let isMicReleasedOnMute = false;
let peerScreenMediaElements = {}; // keep track of our peer <video> tags, indexed by peer_id_screen
let peerVideoMediaElements = {}; // keep track of our peer <video> tags, indexed by peer_id_video
let peerAudioMediaElements = {}; // keep track of our peer <audio> tags, indexed by peer_id_audio

let masterOutputVolume = 1; // 0..1 master speaker volume, multiplied with each per-peer volume
let elementVolumeWritable; // HTMLMediaElement.volume is read-only on iOS
let outputAudioContext = null; // used to control the output volume where volume is read-only
const blockedAudioElements = new Set(); // remote <audio> blocked by the browser autoplay policy (e.g. Safari)
let audioUnlockPrompt = null;
let audioUnlockListening = false;
const SOUND_VOLUME = 0.5; // notification sounds volume
const SOUND_PRELOAD = [
    'addPeer',
    'alert',
    'click',
    'delete',
    'eject',
    'locked',
    'newMessage',
    'notify',
    'off',
    'on',
    'raiseHand',
    'removePeer',
    'switch',
]; // frequent notification sounds decoded on the first user gesture, the others on first use
const SOUND_UNLOCK_EVENTS = ['click', 'touchend', 'pointerup', 'keydown'];
const soundBuffers = new Map(); // sound url -> decoded AudioBuffer
const soundBuffersLoading = new Map(); // sound url -> Promise<AudioBuffer|null>
let soundContext = null; // AudioContext used to play notification sounds with low latency
let soundGain = null;

// main and bottom buttons
let mainButtonsBarPosition = 'horizontal'; // horizontal (bottom row) - vertical (side column)
let placement = 'right'; // https://atomiks.github.io/tippyjs/#placements
let bottomButtonsPlacement = 'right';
let isButtonsVisible = false;
let isButtonsBarOver = false;

// video
let myVideo;
let myScreen;
let myAudio;
let myVideoWrap;
let myVideoAvatarImage;
let myPrivacyBtn;
let myVideoPinBtn;
let myScreenPinBtn;
let myPitchBar;
let myVolumeTimer = null;
const peerVolumeTimers = {};
let myVideoPeerName;
let myScreenPeerName;
let myHandStatusIcon;
let myVideoStatusIcon;
let myAudioStatusIcon;
let isVideoPrivacyActive = false; // Video circle for privacy
let isVideoPinned = false;
let isApplyingParticipantViewMode = false;
let isPinSoundMuted = false;
let pinnedVideoPinButtonId = null;
let restorePinnedVideoToGrid = null;
let participantViewRestoreTimer = null;
let isVideoFullScreenSupported = true;
let isVideoOnFullScreen = false;
let isScreenSharingSupported = false;
let isScreenStreaming = false;
let localFileShare = null;
let isHideMeActive = getHideMeActive();
let remoteMediaControls = false; // enable - disable peers video player controls (default false)
let camera = 'user'; // user = front-facing camera on a smartphone. | environment = the back camera on a smartphone.

// chat
let leftChatAvatar;
let rightChatAvatar;
let chatMessagesId = 0;
let showChatOnMessage = true;
let transcriptShowOnMsg = true;
let transcriptSendToAll = true;
let isChatPinned = false;
let isCaptionPinned = false;
let chatSlideOutTimer = null;
let captionSlideOutTimer = null;
const PANEL_SLIDE_OUT_MS = 200; // keep in sync with .panel-slide-out in client.css
let isChatRoomVisible = false;
let isParticipantsVisible = false;
let isChatOpenedByParticipantsBtn = false;
let isOpeningParticipants = false;
let isCaptionBoxVisible = false;
let isChatEmojiVisible = false;
let isChatEmojiLocked = false; // a mouse click keeps the hover emoji picker open
let isChatGifVisible = false;
let gifSearchConfig = null; // KLIPY client config from serverInfo
let chatGifSearch = null; // GifSearch instance
let roomGifSearch = null; // GifSearch instance for the Room Reactions GIF tab
let chatTranslationConfig = null; // chat translation config from serverInfo
let chatTranslateLang = ''; // language picked by me for my outgoing messages ('' = off)
let isChatTranslating = false;
let isChatTranslateVisible = false;
let isChatMarkdownOn = false;
let isChatPasteTxt = false;
let pinChatByDefault = false;
let speechInMessages = false;
let speechUtterances = new Set(); // queued TTS, the mic stays silenced while not empty
let speechWatchdog = null;
let chatTime12h = false; // chat time in 12-hour AM/PM format
let isSpeechSynthesisSupported = 'speechSynthesis' in window;
let transcripts = []; // collect all the transcripts to save it later if you need
let chatMessages = []; // collect chat messages to save it later if want
let chatMessageRaw = new Map(); // msg_id -> original text of my own messages (for editing)
let chatGPTcontext = []; // keep chatGPT messages context

let activeConversation = {
    type: 'public',
    peerName: '',
    peerId: '',
};
let unreadMessages = {
    public: 0,
    private: {},
};
let activeMsgerParticipantDropdown = null;

// settings
let videoMaxFrameRate = 30;
let screenMaxFrameRate = 30;
let videoQualitySelectedIndex = 0; // default HD and 30fps
let videoFpsSelectedIndex = 1; // 30 fps
let screenFpsSelectedIndex = 1; // 30 fps
let screenQualitySelectedIndex = 0; // native
let isMySettingsVisible = false;
let thisRoomPassword = null;
let isRoomLocked = false;
let isJoinLocked = false;
// room lobby (waiting list kept by the signaling server)
let isLobbyEnabled = false;
// presenters can ban an ejected participant from rejoining the room
let isBanEnabled = false;
let isWaitingInLobby = false;
let roomLobby = null;
let isKeepButtonsVisible = false;
let isAudioPitchBar = true;
let isSpeakingHighlight = true;
const speakingTileTimers = new Map();
const speakingParticipantTimers = new Map();
let isPushToTalkActive = false;
let isPushToTalkPressed = false;
let pushToTalkAudioContext = null;
let isShortcutsEnabled = false;
let themeCardDebounce = null;

// recording
let mediaRecorder;
let recordedBlobs;
let audioRecorder; // helpers.js
let screenAudioRecorder; // helpers.js - mixes participant audio with system/tab audio
let recScreenStream; // screen media to recording
let recScreenAudioTracks = []; // raw system/tab audio tracks to stop on recording end
let recTimer;
let recCodecs;
let recElapsedTime;
let recStartTs = null;
let isStreamRecording = false;
let isStreamRecordingPaused = false;
let isRecScreenStream = false;
let recordingSavePromise = null;
let recordingSavePending = false;
let resolveRecordingSave;
let rejectRecordingSave;
let isLeavingRoom = false;
let pendingRecordingDownload = null;

// whiteboard
let wbCanvas = null;
let wbIsLock = false;
let wbIsDrawing = false;
let wbIsOpen = false;
let wbIsRedoing = false;
let wbIsObject = false;
let wbIsEraser = false;
let wbIsPencil = false;
let wbIsVanishing = false;
let wbIsBgTransparent = false;

// shared editor (synced over RTC data channels)
let roomEditor = null;
let editorIsOpen = false;

// room polls (state kept by the signaling server)
let roomPolls = null;
let pollIsOpen = false;
// room quizzes (same panel as the polls, state kept by the signaling server)
let roomQuizzes = null;
let pollActiveTab = 'polls'; // 'polls' | 'quiz'
let roomBreakouts = null;
let breakoutIsOpen = false;
let wbIsApplyingRemote = false;
let wbShowParticipantNames = false;
let wbObjectIdCounter = 0;
let wbLastPointerEmitAt = 0;
const wbTextSyncTimers = new Map();
const wbParticipantLabels = new Map();
let wbPop = [];
let wbVanishingObjects = [];
let wbGridSize = 20;
let wbStroke = '#cccccc63';
let wbGridVisible = false;
const wbMinZoom = 0.05;
const wbMaxZoom = 20;
let wbIsExporting = false;
// Set once the user zooms/pans: resizes then keep their view instead of fitting the board
let wbIsViewportCustom = false;
// Canvas settings saved while Space is held for panning
let wbSpacePanState = null;
let wbEditingNoteText = null;
// Pinned into the video layout (videoPinMediaContainer) instead of floating; wbHome restores it
let wbIsPinned = false;
let wbHome = null;
let isWhiteboardFs = false;

// file transfer
let fileToSend;
let fileReader;
let receiveBuffer = [];
let receivedSize = 0;
let incomingFileInfo;
let incomingFileData;
let sendInProgress = false;
let receiveInProgress = false;
/**
 * MTU 1kb/s to prevent drop.
 * Note: FireFox seems not supports chunkSize > 1024?
 */
const chunkSize = 1024; // 1024 * 16; // 16kb/s

// server
let isHostProtected = false; // Username and Password required to initialize room
let isPeerAuthEnabled = false; // Username and Password required in the URL params to join room

// survey
let surveyActive = true; // when leaving the room give a feedback, if false will be redirected to newcall page
let surveyURL = 'https://www.questionpro.com/t/AUs7VZq00L';

// Redirect on leave room
let redirectActive = false;
let redirectURL = '/newcall';

let needToCreateOfferByPeer = {};

// GeoLocation
const notificationService = new NotificationService({ Swal, swBg, images, playSound });
const geoService = GeoService;
let geo;

/**
 * Load GeoLocation service
 * @returns {void}
 */
function loadGeo() {
    geo = new PeerGeoLocation({
        room_id: roomId,
        peer_name: myPeerName,
        peer_id: myPeerId,
        peer_uuid: myPeerUUID,
        sendToServer,
        msgPopup,
        notificationService,
        geoService,
        openURL,
    });
}

/**
 * Load all Html elements by Id
 */
function getHtmlElementsById() {
    // My video elements
    myVideo = getId('myVideo');
    myScreen = getId('myScreen');
    myAudio = getId('myAudio');
    myVideoWrap = getId('myVideoWrap');
    myVideoAvatarImage = getId('myVideoAvatarImage');
    myPrivacyBtn = getId('myPrivacyBtn');
    myVideoPinBtn = getId('myVideoPinBtn');
    myScreenPinBtn = getId('myScreenPinBtn');
    myPitchBar = getId('myPitchBar');
    // My username, hand/video/audio status
    myVideoPeerName = getId('myVideoPeerName');
    myScreenPeerName = getId('myScreenPeerName');
    myHandStatusIcon = getId('myHandStatusIcon');
    myVideoStatusIcon = getId('myVideoStatusIcon');
    myAudioStatusIcon = getId('myAudioStatusIcon');
}

/**
 * Using tippy aka very nice tooltip!
 * https://atomiks.github.io/tippyjs/
 */
function setButtonsToolTip() {
    // Not need for mobile
    if (isMobileDevice) return;
    // Init buttons
    setTippy(initScreenShareBtn, 'Toggle screen sharing', 'top');
    setTippy(initVideoMirrorBtn, 'Toggle video mirror', 'top');
    setTippy(initAutoFramingBtn, 'Auto framing', 'top');
    setTippy(initUsernameEmojiButton, 'Toggle username emoji', 'top');
    setTippy(initExitBtn, 'Leave meeting', 'top');

    // Main buttons
    refreshMainButtonsToolTipPlacement();
    // Chat room buttons
    setTippy(msgerClose, 'Close', 'bottom');
    setTippy(msgerTogglePin, 'Toggle chat pin', 'bottom');
    setTippy(msgerMaxBtn, 'Maximize', 'bottom');
    setTippy(msgerMinBtn, 'Minimize', 'bottom');
    setTippy(msgerEmojiBtn, 'Emoji', 'top');
    setTippy(msgerGifBtn, 'GIF', 'top');
    setTippy(msgerTranslateBtn, 'Translate my messages', 'top');
    setTippy(msgerMarkdownBtn, 'Markdown', 'top');
    setTippy(msgerShareFileBtn, 'Share file', 'top');
    setTippy(msgerCPBtn, 'Participants', 'bottom');
    setTippy(msgerCleanTextBtn, 'Clear', 'top');
    setTippy(msgerPasteBtn, 'Paste', 'top');
    setTippy(msgerSendBtn, 'Send', 'top');
    // Chat participants buttons
    setTippy(msgerCPCloseBtn, 'Close', 'bottom');
    // Caption buttons
    setTippy(captionClose, 'Close', 'bottom');
    setTippy(captionMaxBtn, 'Maximize', 'bottom');
    setTippy(captionMinBtn, 'Minimize', 'bottom');
    setTippy(captionTogglePin, 'Toggle caption pin', 'bottom');
    setTippy(captionTheme, 'Ghost theme', 'bottom');
    setTippy(transcriptSendToAllEl, 'When enabled, your transcription will be sent to all participants', 'bottom');
    setTippy(
        transcriptWhisperModeEl,
        'When enabled, uses server-side Whisper for higher accuracy transcription',
        'bottom'
    );
    setTippy(speechRecognitionIcon, 'Status', 'bottom');
    setTippy(speechRecognitionStart, 'Start caption', 'top');
    setTippy(speechRecognitionStop, 'Stop caption', 'top');
    // Settings
    setTippy(mySettingsCloseBtn, 'Close', 'bottom');
    if (mySettingsNavToggleBtn) setTippy(mySettingsNavToggleBtn, 'Settings navigation', 'bottom');
    const copyRoomUrlLabel = 'Share room link';
    const translatedCopyRoomUrlLabel =
        window.i18n && typeof window.i18n.t === 'function'
            ? window.i18n.t(copyRoomUrlLabel, 'labels')
            : copyRoomUrlLabel;
    copyRoomUrlBtn.setAttribute('aria-label', translatedCopyRoomUrlLabel);
    setTippy(copyRoomUrlBtn, copyRoomUrlLabel, 'left');
    setTippy(mySessionTime, 'Session time', 'right');
    setTippy(
        switchNoiseSuppression,
        'If Active, the audio will be processed to reduce background noise, making the voice clearer',
        'right'
    );
    setTippy(
        switchPushToTalk,
        'If Active, When SpaceBar keydown the microphone will be activated, on keyup will be deactivated, like a walkie-talkie',
        'right'
    );
    setTippy(switchSounds, 'Toggle room notify sounds', 'right');
    setTippy(switchShare, "Show 'Share Room' popup on join.", 'right');
    setTippy(switchKeepButtonsVisible, 'Keep buttons always visible', 'right');
    setTippy(switchKeepVideoButtonsVisible, 'Keep video buttons always visible', 'right');
    setTippy(switchPinChatByDefault, 'Open chat pinned by default', 'right');
    setTippy(switchKeepAwake, 'Prevent the device from sleeping (if supported)', 'right');
    // Whiteboard buttons
    setTippy(whiteboardLockBtn, 'Toggle Lock whiteboard', 'right');
    setTippy(whiteboardUnlockBtn, 'Toggle Lock whiteboard', 'right');
    setTippy(whiteboardCloseBtn, 'Close', 'bottom');
    setTippy(whiteboardZoomOutBtn, 'Zoom out', 'top');
    setTippy(whiteboardZoomResetBtn, 'Reset zoom', 'top');
    setTippy(whiteboardZoomInBtn, 'Zoom in', 'top');
    setTippy(whiteboardZoomFitBtn, 'Zoom to fit content', 'top');
    // Editor buttons
    setTippy(editorShareBtn, 'Open the editor for everyone', 'bottom');
    setTippy(editorLockBtn, 'Lock the editor', 'bottom');
    setTippy(editorUnlockBtn, 'Unlock the editor', 'bottom');
    setTippy(editorCopyBtn, 'Copy text', 'bottom');
    setTippy(editorSaveBtn, 'Save as HTML', 'bottom');
    setTippy(editorClearBtn, 'Clear the editor', 'bottom');
    setTippy(editorCloseBtn, 'Close', 'bottom');
    // Poll buttons
    setTippy(pollNewBtn, 'New poll', 'bottom');
    setTippy(pollCloseBtn, 'Close', 'bottom');
    setTippy(wbDrawingColorEl, 'Drawing color', 'bottom');
    setTippy(whiteboardGhostButton, 'Toggle transparent background', 'bottom');
    setTippy(whiteboardGridBtn, 'Toggle whiteboard grid', 'bottom');
    setTippy(wbBackgroundColorEl, 'Background color', 'bottom');
    setTippy(whiteboardPencilBtn, 'Drawing mode', 'bottom');
    setTippy(whiteboardVanishingBtn, 'Vanishing pen (disappears in 5s)', 'bottom');
    setTippy(whiteboardObjectBtn, 'Object mode', 'bottom');
    setTippy(whiteboardEraserBtn, 'Eraser mode', 'bottom');
    setTippy(whiteboardUndoBtn, 'Undo', 'bottom');
    setTippy(whiteboardRedoBtn, 'Redo', 'bottom');
    // Video/audio URL player
    setTippy(msgerVideoUrlBtn, 'Share a video or audio to all participants', 'top');
}

/**
 * Refresh main buttons tooltips based of they position (vertical/horizontal)
 * @returns void
 */
function refreshMainButtonsToolTipPlacement() {
    // not need for mobile
    if (isMobileDevice) return;

    // ButtonsBar
    placement = btnsBarSelect.options[btnsBarSelect.selectedIndex].value == 'horizontal' ? 'right' : 'top';

    // BottomButtons
    bottomButtonsPlacement = btnsBarSelect.options[btnsBarSelect.selectedIndex].value == 'horizontal' ? 'top' : 'right';

    updateLeaveRoomTooltip(countPeerConnections() + 1);

    setTippy(audioBtn, useAudio ? 'Stop the audio (A)' : 'My audio is disabled', bottomButtonsPlacement);
    setTippy(videoBtn, useVideo ? 'Stop the video (V)' : 'My video is disabled', bottomButtonsPlacement);
    setTippy(screenShareBtn, 'Start screen sharing (S)', bottomButtonsPlacement);
    setTippy(myHandBtn, 'Raise your hand (H)', bottomButtonsPlacement);
    setTippy(chatRoomBtn, 'Open the chat (C)', bottomButtonsPlacement);
    setTippy(participantsBtn, 'Show participants', bottomButtonsPlacement);
    setTippy(participantViewButton, 'Change participant view', bottomButtonsPlacement);
    setTippy(mySettingsBtn, 'Open the settings (O)', bottomButtonsPlacement);
}

/**
 * Set nice tooltip to element
 * @param {object} element element
 * @param {string} content message to popup
 * @param {string} placement position
 */
function setTippy(element, content, placement) {
    if (element) syncTooltipAriaLabel(element, content);
    if (isMobileDevice) return;
    if (element) {
        if (element._tippy) {
            element._tippy.destroy();
        }
        try {
            tippy(element, {
                content: content,
                placement: placement,
            });
        } catch (err) {
            console.error('setTippy error', err.message);
        }
    } else {
        console.warn('setTippy element not found with content', content);
    }
}

/**
 * Give icon-only controls an accessible name that follows their tooltip text
 * (also on mobile, where tooltips are not rendered).
 * @param {HTMLElement} element
 * @param {string} content tooltip text
 */
function syncTooltipAriaLabel(element, content) {
    if (!element || typeof element.matches !== 'function') return;
    if (typeof content !== 'string' || !content.trim()) return;
    if (!element.matches('button, a[href], input, select, textarea, [role="button"]')) return;
    const ownedByTooltip = element.dataset.ariaFromTooltip === 'true';
    if (!ownedByTooltip && (element.hasAttribute('aria-label') || element.textContent.trim())) return;
    const label = window.i18n?.t ? window.i18n.t(content, 'tooltips') : content;
    element.setAttribute('aria-label', label);
    // Keep the English source so a live language switch re-translates the current state.
    element['__i18nAttr_aria-label'] = content;
    element.dataset.ariaFromTooltip = 'true';
}

/**
 * Update the leave room tooltip based on the user's role and number of participants.
 * The presenter sees it only while alone in the room.
 * @param {number} participantsCount the number of participants in the room
 */
function updateLeaveRoomTooltip(participantsCount) {
    if (!leaveRoomBtn || isMobileDevice) return;
    if (!isPresenter || participantsCount <= 1) {
        leaveRoomBtn._tippy
            ? leaveRoomBtn._tippy.setProps({ placement: bottomButtonsPlacement })
            : setTippy(leaveRoomBtn, 'Leave room', bottomButtonsPlacement);
        return;
    }
    if (leaveRoomBtn._tippy) leaveRoomBtn._tippy.destroy();
}

/**
 * Get peer info using D
 * @returns {object} peer info
 */
function getPeerInfo() {
    return {
        isDesktopDevice: isDesktopDevice,
        isMobileDevice: isMobileDevice,
        isTabletDevice: isTabletDevice,
        isIPadDevice: isIPadDevice,
        osName: osName,
        osVersion: osVersion,
        browserName: browserName,
        browserVersion: browserVersion,
        extras: {},
    };
}

/**
 * Get Extra info
 * @returns object info
 */
function getInfo() {
    try {
        console.log('Info', parserResult);

        // Filter out properties with 'Unknown' values
        const filterUnknown = (obj) => {
            const filtered = {};
            for (const [key, value] of Object.entries(obj)) {
                if (value && value !== 'Unknown') {
                    filtered[key] = value;
                }
            }
            return filtered;
        };

        const filteredResult = {
            //ua: parserResult.ua,
            browser: filterUnknown(parserResult.browser),
            cpu: filterUnknown(parserResult.cpu),
            device: filterUnknown(parserResult.device),
            engine: filterUnknown(parserResult.engine),
            os: filterUnknown(parserResult.os),
        };

        const sectionMeta = {
            browser: { iconMarkup: icons.infoBrowser, label: 'Browser' },
            cpu: { iconMarkup: icons.infoCpu, label: 'CPU info' },
            device: { iconMarkup: icons.infoDevice, label: 'Device' },
            engine: { iconMarkup: icons.infoEngine, label: 'Engine' },
            os: { iconMarkup: icons.infoOs, label: 'OS info' },
        };

        const rows = Object.entries(filteredResult)
            .filter(([, data]) => Object.keys(data).length > 0)
            .map(([section, data]) => {
                const { iconMarkup, label } = sectionMeta[section] || {
                    iconMarkup: icons.infoDefault,
                    label: section,
                };
                const badges = Object.entries(data)
                    .filter(([key]) => key !== 'major')
                    .map(([, val]) => `<span class="extra-info-badge">${val}</span>`)
                    .join('');
                return `
                    <div class="extra-info-row extra-info-row--${section}">
                        <div class="extra-info-label">
                            ${iconMarkup}
                            <span>${label}</span>
                        </div>
                        <div class="extra-info-values">${badges}</div>
                    </div>`;
            })
            .join('');

        extraInfo.innerHTML = renderRoomTemplate('tpl-extra-info-grid', {
            html: {
                rows,
            },
        });

        return parserResult;
    } catch (error) {
        console.error('Error parsing user agent:', error);
    }
}

/**
 * Generate random Room id if not set
 * @returns {string} Room Id
 */
function getRoomId() {
    // check if passed as params /join?room=id
    let queryRoomId = getQueryParam('room');

    // skip /join/
    let roomId = queryRoomId ? queryRoomId : decodeRoomPath(window.location.pathname.split('/join/')[1]);

    // if not specified room id or 'random', create one random
    if (roomId == '' || roomId === 'random') {
        roomId = makeId(20);
        // Preserve existing query params (audio, video, name, duration, notify, etc.) and set `room` as query param
        const url = new URL(window.location.href);

        // Force join route to query-based format: /join?room=...
        url.pathname = `/join`;

        // Ensure room is in query string
        url.searchParams.set('room', roomId);

        const newUrl = url.toString();
        window.history.pushState({ url: newUrl }, roomId, newUrl);
    }
    // Moved by a breakout ticket: use the exact room id it was issued for (the URL may encode it differently)
    roomId = getBreakoutTicketRoom(roomId);

    console.log('Direct join', { room: roomId });

    // Update Room name in settings
    if (myRoomId) myRoomId.innerText = roomId;

    // Save room name in local storage
    window.localStorage.lastRoom = roomId;
    return roomId;
}

/**
 * Decode a /join/<room> path segment back to the original room name (abc%25 -> abc%)
 * @param {string} roomPath
 * @returns {string} room name
 */
function decodeRoomPath(roomPath) {
    if (!roomPath) return roomPath;
    try {
        return filterXSS(decodeURIComponent(roomPath));
    } catch {
        return roomPath; // malformed percent-encoding: keep the raw value
    }
}

/**
 * Room Session Duration
 */
function getRoomDuration() {
    const roomDuration = getQueryParam('duration');

    if (roomDuration && isValidDuration(roomDuration) && roomDuration !== 'unlimited') {
        console.log('Direct join', { duration: roomDuration, timeLimit: timeToMilliseconds(roomDuration) });
        return roomDuration;
    }
    console.log('The room has no time limit');
    return 'unlimited';
}

/**
 * Room time limit (duration=HH:MM:SS)
 */
let roomTimeLimitInterval = null;
let roomTimeLimitEndsAt = 0;
let roomTimeLimitShared = false;
let roomTimeLimitEnded = false;
let roomTimeLimitLastWarning = Infinity;

/**
 * Init the room time limit on join
 * @param {object|null} timeLimit room-wide limit from the server { durationMs, remainingMs, reached }
 */
function initRoomTimeLimit(timeLimit) {
    if (timeLimit) {
        return handleRoomTimeLimit({ action: timeLimit.reached ? 'end' : 'start', ...timeLimit });
    }
    // No room-wide limit (not set by a presenter): keep the personal limit requested via URL
    if (roomSessionDuration !== 'unlimited') {
        startRoomTimeLimit(timeToMilliseconds(roomSessionDuration), false);
    }
}

/**
 * Handle the room-wide time limit from the server
 * @param {object} data { action: 'start' | 'end', remainingMs }
 */
function handleRoomTimeLimit(data) {
    if (!data) return;
    console.log('Room time limit', data);
    switch (data.action) {
        case 'start':
            startRoomTimeLimit(Number(data.remainingMs), true);
            break;
        case 'end':
            endRoomTimeLimit();
            break;
        default:
            break;
    }
}

/**
 * Start or sync the countdown
 * @param {number} remainingMs
 * @param {boolean} shared true if room-wide, false if personal
 */
function startRoomTimeLimit(remainingMs, shared) {
    if (roomTimeLimitEnded || !Number.isFinite(remainingMs) || remainingMs < 0) return;
    // The room-wide limit always takes precedence over a personal one
    if (roomTimeLimitShared && !shared) return;

    roomTimeLimitShared = shared;
    roomTimeLimitEndsAt = Date.now() + remainingMs;
    roomTimeLimitLastWarning = Math.ceil(remainingMs / 1000);

    const timerEl = getId('roomTimeLimit');
    if (timerEl) {
        timerEl.classList.remove('hidden');
        setTippy(timerEl, shared ? 'Meeting time remaining' : 'Your time remaining', 'bottom');
    }

    clearInterval(roomTimeLimitInterval);
    roomTimeLimitInterval = setInterval(tickRoomTimeLimit, 1000);
    tickRoomTimeLimit();

    console.log('Room time limit started', { remainingMs, shared });
}

function tickRoomTimeLimit() {
    const remaining = Math.max(0, Math.ceil((roomTimeLimitEndsAt - Date.now()) / 1000));

    const timerEl = getId('roomTimeLimit');
    const displayEl = getId('roomTimeLimitDisplay');
    if (displayEl) displayEl.textContent = getTimeToString(remaining * 1000);
    if (timerEl) timerEl.classList.toggle('room-time-limit-warning', remaining <= 60);

    notifyRoomTimeLimit(remaining);

    if (remaining <= 0) endRoomTimeLimit();
}

/**
 * Warn about the time left
 * @param {number} remaining seconds
 */
function notifyRoomTimeLimit(remaining) {
    // Each threshold is announced once, also when ticks are skipped (e.g. background tab)
    const crossed = (threshold) => remaining <= threshold && roomTimeLimitLastWarning > threshold;
    const [warn10s, warn1m, warn5m] = [crossed(10), crossed(60), crossed(300)];
    roomTimeLimitLastWarning = remaining;

    if (remaining <= 0 || !(warn10s || warn1m || warn5m)) return;

    if (warn10s) {
        userLog('warning', 'The meeting ends in 10 seconds', 'top-end', 5000);
    } else if (warn1m) {
        userLog('warning', 'The meeting ends in 1 minute', 'top-end', 6000);
    } else {
        userLog('warning', 'The meeting ends in 5 minutes', 'top-end', 6000);
    }
    playSound('notify');
}

function endRoomTimeLimit() {
    if (roomTimeLimitEnded) return;
    roomTimeLimitEnded = true;

    clearInterval(roomTimeLimitInterval);
    roomTimeLimitInterval = null;

    const displayEl = getId('roomTimeLimitDisplay');
    if (displayEl) displayEl.textContent = getTimeToString(0);

    playSound('eject');
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Time Limit Reached',
        text: 'The room has reached its time limit and will close shortly',
        icon: 'warning',
        timer: 6000, // 6 seconds
        timerProgressBar: true,
        showConfirmButton: false,
        allowOutsideClick: false,
        didOpen: () => {
            Swal.showLoading();
        },
        willClose: () => {
            exitRoom();
        },
    });
}

/**
 * The room has reached its time limit, new participants can't join
 */
function handleRoomTimeLimitReached() {
    playSound('alert');
    console.log('Room has reached its time limit');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: 'center',
        icon: 'warning',
        title: 'Time Limit Reached',
        text: 'The room has reached its time limit and is closing, new participants are not allowed to join.',
        confirmButtonText: `OK`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        openURL('/');
    });
}

/**
 * Convert HH:MM:SS to milliseconds
 * @param {string} timeString Time string in HH:MM:SS format
 * @returns {integer} milliseconds
 */
function timeToMilliseconds(timeString) {
    const [hours, minutes, seconds] = timeString.split(':').map(Number);
    return (hours * 3600 + minutes * 60 + seconds) * 1000;
}

/**
 * Validate duration format
 * @param {string} duration Duration string
 * @returns {boolean} true/false
 */
function isValidDuration(duration) {
    if (duration === 'unlimited') return true;
    // Check if the format is HH:MM:SS
    const regex = /^(\d{2}):(\d{2}):(\d{2})$/;
    const match = duration.match(regex);
    if (!match) return false;
    const [hours, minutes, seconds] = match.slice(1).map(Number);
    // Validate ranges: hours, minutes, and seconds
    if (hours < 0 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
        return false;
    }
    return true;
}

/**
 * Generate random Id
 * @param {integer} length
 * @returns {string} random id
 */
function makeId(length) {
    let result = '';
    let characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
}

/**
 * Get UUID4
 * @returns uuid4
 */
function getUUID() {
    const uuid4 = ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
    );
    if (window.localStorage.uuid) {
        return window.localStorage.uuid;
    }
    window.localStorage.uuid = uuid4;
    return uuid4;
}

/**
 * Check if notify is set
 * @returns {boolean} true/false (default true)
 */
function getNotify() {
    let notify = getQueryParam('notify');
    if (notify) {
        let queryNotify = notify === '1' || notify === 'true';
        if (queryNotify != null) {
            console.log('Direct join', { notify: queryNotify });
            return queryNotify;
        }
    }
    notify = lsSettings.share_on_join;
    console.log('Direct join', { notify: notify });
    return notify;
}

/**
 * Check if chat is set
 * @returns {boolean} true/false
 */
function getChat() {
    let chat = getQueryParam('chat');
    if (chat) {
        let queryChat = chat === '1' || chat === 'true';
        if (queryChat != null) {
            console.log('Direct join', { chat: queryChat });
            notify = false; // From widget disable notify on join...
            return queryChat;
        }
    }
    console.log('Direct join', { chat: chat });
    return chat;
}

// Priority: URL param (?noiseSuppression=0|1), then the user's own saved choice, then the server default
function applyNoiseSuppressionDefault() {
    let enabled;
    const queryValue = getQueryParam('noiseSuppression');
    if (queryValue) {
        const value = queryValue.toLowerCase();
        enabled = value === '1' || value === 'true';
    } else if (!lsSettings.mic_noise_suppression_user_set) {
        enabled = buttons.settings.customNoiseSuppressionDefault !== false;
    } else {
        return;
    }

    lsSettings.mic_noise_suppression = enabled;
    console.log('Noise suppression default', { enabled });
}

/**
 * Get Peer JWT
 * @returns {mixed} boolean false or token string
 */
function getPeerToken() {
    if (window.sessionStorage.peer_token) return window.sessionStorage.peer_token;
    let token = getQueryParam('token');
    let queryToken = false;
    if (token) {
        queryToken = token;
    }
    console.log('Direct join', { token: queryToken });
    return queryToken;
}

/**
 * Check if peer name is set
 * @returns {string} Peer Name
 */
function getPeerName() {
    const name = getQueryParam('name');
    if (isHtml(name)) {
        console.log('Direct join', { name: 'Invalid name' });
        return 'Invalid name';
    }

    if (name === 'random') {
        const randomName = generateRandomName();
        console.log('Direct join', { name: randomName });
        return randomName;
    }

    console.log('Direct join', { name: name });
    return name;
}

/**
 * Generate random peer name
 * @returns {string} Random Peer Name
 */
function generateRandomName() {
    const adjectives = ['Quick', 'Lazy', 'Happy', 'Sad', 'Brave', 'Clever', 'Witty', 'Calm', 'Bright', 'Charming'];
    const nouns = ['Fox', 'Dog', 'Cat', 'Mouse', 'Lion', 'Tiger', 'Bear', 'Wolf', 'Eagle', 'Shark'];
    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const number = Math.floor(Math.random() * 1000);
    return `${adjective}${noun}${number}`;
}

/**
 * Check if peer avatar is set
 * @returns {string} Peer Avatar
 */
function getPeerAvatar() {
    const avatar = getQueryParam('avatar');
    const avatarDisabled = avatar === '0' || avatar === 'false';
    const isBase64Avatar = typeof avatar === 'string' && avatar.startsWith('data:image/');

    console.log('Direct join', { avatar: avatar });

    if (avatarDisabled || isBase64Avatar || !isValidAvatarURL(avatar)) {
        const saved = lsSettings.peer_avatar;
        if (saved && isValidAvatarURL(saved)) {
            console.log('Restored avatar from localStorage', { avatar: saved });
            return saved;
        }
        return false;
    }
    return avatar;
}

/**
 * Is screen enabled on join room
 * @returns {boolean} true/false
 */
function getScreenEnabled() {
    let screen = getQueryParam('screen');
    if (screen) {
        screen = screen.toLowerCase();
        let queryPeerScreen = screen === '1' || screen === 'true';
        console.log('Direct join', { screen: queryPeerScreen });
        return queryPeerScreen;
    }
    console.log('Direct join', { screen: false });
    return false;
}

/**
 * Hide myself from the meeting view
 * @returns {boolean} true/false
 */
function getHideMeActive() {
    let hide = getQueryParam('hide');
    let queryHideMe = false;
    if (hide) {
        hide = hide.toLowerCase();
        queryHideMe = hide === '1' || hide === 'true';
    }
    console.log('Direct join', { hide: queryHideMe });
    return queryHideMe;
}

/**
 * Get query parameter from URL
 * @param {string} param parameter name
 * @returns {string} parameter value
 */
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return filterXSS(urlParams.get(param));
}

/**
 * Check if there is peer connections
 * @returns {boolean} true/false
 */
function thereArePeerConnections() {
    if (Object.keys(peerConnections).length === 0) return false;
    return true;
}

/**
 * Count the peer connections
 * @returns peer connections count
 */
function countPeerConnections() {
    return Object.keys(peerConnections).length;
}

/**
 * Get Started...
 */
document.addEventListener('DOMContentLoaded', function () {
    initCursorLightEffect();
    initClientPeer();
    initDocumentListeners();
});

/**
 * Document listeners
 */
function initDocumentListeners() {
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.navbar-dropdown')) {
            document.querySelectorAll('.navbar-dropdown-content.show').forEach((el) => el.classList.remove('show'));
        }
    });
}

/**
 * Initialize cursor light effect on video container
 */
function initCursorLightEffect() {
    if (!videoMediaContainer || !isDesktopDevice) return;
    videoMediaContainer.classList.add('mouse-light');
    videoMediaContainer.addEventListener('mousemove', function (e) {
        const rect = videoMediaContainer.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        videoMediaContainer.style.setProperty('--mouse-x', x + '%');
        videoMediaContainer.style.setProperty('--mouse-y', y + '%');
    });
}

/**
 * On body load Get started
 */
async function initClientPeer() {
    await getThemes();
    setTheme();

    if (!isWebRTCSupported) {
        return userLog('error', 'This browser seems not supported WebRTC!');
    }

    // Check if video full screen is supported by the browser
    isVideoFullScreenSupported =
        typeof document !== 'undefined' &&
        ('fullscreenEnabled' in document ||
            'webkitFullscreenEnabled' in document ||
            'mozFullScreenEnabled' in document ||
            'msFullscreenEnabled' in document);

    console.log('01. Connecting to signaling server');

    // Disable the HTTP long-polling transport
    signalingSocket = io({ transports: ['websocket'] });

    const transport = signalingSocket.io.engine.transport.name; // in most cases, "polling"
    console.log('02. Connection transport', transport);

    // Check upgrade transport
    signalingSocket.io.engine.on('upgrade', () => {
        const upgradedTransport = signalingSocket.io.engine.transport.name; // in most cases, "websocket"
        console.log('Connection upgraded transport', upgradedTransport);
    });

    // async - await requests
    signalingSocket.request = function request(type, data = {}) {
        return new Promise((resolve, reject) => {
            signalingSocket.emit(type, data, (data) => {
                if (data.error) {
                    console.error('signalingSocket.request error', data.error);
                    reject(data.error);
                } else {
                    console.log('signalingSocket.request data', data);
                    resolve(data);
                }
            });
        });
    };

    // on receiving data from signaling server...
    signalingSocket.on('connect', handleConnect);
    signalingSocket.on('unauthorized', handleUnauthorized);
    signalingSocket.on('roomNotAllowed', handleRoomNotAllowed);
    signalingSocket.on('roomIsLocked', handleUnlockTheRoom);
    signalingSocket.on('roomIsJoinLocked', handleRoomJoinLocked);
    signalingSocket.on('roomBanned', handleRoomBanned);
    signalingSocket.on('lobby', handleLobby);
    signalingSocket.on('roomTimeLimitReached', handleRoomTimeLimitReached);
    signalingSocket.on('roomTimeLimit', handleRoomTimeLimit);
    signalingSocket.on('roomAction', handleRoomAction);
    signalingSocket.on('poll', handlePoll);
    signalingSocket.on('quiz', handleQuiz);
    signalingSocket.on('breakout', handleBreakout);
    signalingSocket.on('addPeer', handleAddPeer);
    signalingSocket.on('serverInfo', handleServerInfo);
    signalingSocket.on('sessionDescription', handleSessionDescription);
    signalingSocket.on('iceCandidate', handleIceCandidate);
    signalingSocket.on('peerName', handlePeerName);
    signalingSocket.on('peerStatus', handlePeerStatus);
    signalingSocket.on('peerAction', handlePeerAction);
    signalingSocket.on('cmd', handleCmd);
    signalingSocket.on('message', handleMessage);
    signalingSocket.on('caption', handleCaptionActions);
    signalingSocket.on('videoPlayer', handleVideoPlayer);
    signalingSocket.on('wbCanvasToJson', handleJsonToWbCanvas);
    signalingSocket.on('whiteboardObject', handleWhiteboardObject);
    signalingSocket.on('whiteboardPointer', handleWhiteboardPointer);
    signalingSocket.on('whiteboardAction', handleWhiteboardAction);
    signalingSocket.on('videoDrawing', (data) => VideoDrawingOverlay.receive(data));
    signalingSocket.on('fileInfo', handleFileInfo);
    signalingSocket.on('fileAbort', handleFileAbort);
    signalingSocket.on('fileReceiveAbort', abortFileTransfer);
    signalingSocket.on('kickOut', handleKickedOut);
    signalingSocket.on('disconnect', handleDisconnect);
    signalingSocket.on('serverShutdown', handleServerShutdown);
    signalingSocket.on('removePeer', handleRemovePeer);

    VideoDrawingOverlay.onEmitDrawing = (data) => {
        sendToServer('videoDrawing', { room_id: roomId, ...data });
    };
    VideoDrawingOverlay.getLocalDrawerId = () => myPeerId;
    VideoDrawingOverlay.resolveDrawerName = (drawerId) =>
        drawerId === myPeerId ? myPeerName : allPeers?.[drawerId]?.peer_name || 'Participant';
} // end [initClientPeer]

/**
 * Send async data to signaling server (server.js)
 * @param {string} msg msg to send to signaling server
 * @param {object} config data to send to signaling server
 */
async function sendToServer(msg, config = {}) {
    await signalingSocket.emit(msg, config);
}

/**
 * Send async data through RTC Data Channels
 * @param {object} config data
 */
async function sendToDataChannel(config) {
    if (thereArePeerConnections() && typeof config === 'object' && config !== null) {
        for (let peer_id in chatDataChannels) {
            if (chatDataChannels[peer_id].readyState === 'open')
                await chatDataChannels[peer_id].send(JSON.stringify(config));
        }
    }
}

/**
 * Connected to Signaling Server. Once the user has given us access to their
 * microphone/cam, join the channel and start peering up
 */
async function handleConnect() {
    console.log('03. Connected to signaling server');

    isServerRestarting = false;
    serverRestartBannerMessage = defaultServerRestartBannerMessage;
    hideDisconnectBanner();
    myPeerId = signalingSocket.id;
    console.log('04. My peer id [ ' + myPeerId + ' ]');

    await getButtons();
    applyNoiseSuppressionDefault();

    // If reconnecting, force rejoin to properly sync with other peers
    if (localVideoMediaStream && localAudioMediaStream) {
        await joinToChannel();
    } else {
        await initEnumerateDevices();
        await restoreCameraBackground().catch((error) => console.warn('Unable to restore camera background', error));
        await setupLocalVideoMedia();
        await setupLocalAudioMedia();
        // Create camera tile (even if no camera, to show avatar)
        if (!useVideo || (!useVideo && !useAudio)) {
            await loadLocalMedia(new MediaStream(), 'video');
        }
        getHtmlElementsById();
        setButtonsToolTip();
        handleUsernameEmojiPicker();
        manageButtons();
        handleButtonsRule();
        setupMySettings();
        loadSettingsFromLocalStorage();
        initRoomBackground();
        handleDropdownHover();
        setupQuickDeviceSwitchDropdowns();
        startSessionTime();
        await whoAreYou();
    }
}

/**
 * Handle some signaling server info
 * @param {object} config data
 */
function handleServerInfo(config) {
    console.log('13. Server info', config);

    const {
        peers_count,
        host_protected,
        user_auth,
        is_presenter,
        survey,
        redirect,
        maxRoomParticipants,
        join_locked,
        lobby,
        ban,
        time_limit,
    } = config;

    isHostProtected = host_protected;
    isPeerAuthEnabled = user_auth;

    // Get survey settings from server
    surveyActive = survey.active;
    surveyURL = survey.url;

    // Get redirect settings from server
    redirectActive = redirect.active;
    redirectURL = redirect.url;

    // Whisper (server-side) transcription capability. Only a capability flag +
    // segment length are sent; the API key/basePath stay on the server.
    if (config.whisper && typeof setWhisperServerConfig === 'function') {
        setWhisperServerConfig(config.whisper);
        applyWhisperUiAvailability();
    }

    // GIF search (KLIPY) is only delivered to joined peers.
    gifSearchConfig = config.gifSearch?.enabled && config.gifSearch?.apiKey ? config.gifSearch : null;
    initChatGif();
    initRoomGif();

    // Chat translation is only delivered as a capability flag, limits and the language list.
    chatTranslationConfig = config.chatTranslation?.enabled ? config.chatTranslation : null;
    initChatTranslate();

    // Limit room to n peers
    if (maxRoomParticipants) thisMaxRoomParticipants = maxRoomParticipants;
    if (peers_count > thisMaxRoomParticipants) {
        return roomIsBusy();
    }

    initRoomTimeLimit(time_limit);

    // Let start with some basic rules
    isPresenter = is_presenter;
    isJoinLocked = join_locked === true;
    isLobbyEnabled = lobby === true;
    isBanEnabled = ban === true;
    closeLobbyWaiting();
    if (!isPresenter) roomLobby?.clear();
    console.log('New connection - presenter status from server:', isPresenter);
    isPeerPresenter.innerText = isPresenter;
    setPresenterBadge(myVideoPeerName, isPresenter);
    setPresenterBadge(getId('myScreenPeerName'), isPresenter);
    updateEditorLockUI();
    roomPolls?.render(); // presenter can manage every poll

    // Peer identified if presenter or not then....
    handleShortcuts();

    if (isRulesActive) {
        handleRules(isPresenter);
    }

    if (notify && peers_count == 1) {
        shareRoomMeetingURL(true);
    } else {
        checkShareScreen();
    }

    checkChatOnJoin();
}

/**
 * HOST_USER_AUTH enabled and peer not match valid username and password
 */
function handleUnauthorized() {
    playSound('alert');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.forbidden,
        title: 'Ops, Unauthorized',
        text: 'The host has user authentication enabled',
        confirmButtonText: `Login`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        // Login required to join room
        openURL(`/login/?room=${encodeURIComponent(roomId)}`);
    });
}

/**
 * HOST_USERS allowed_rooms: the logged-in user can't open or join this room
 */
function handleRoomNotAllowed() {
    playSound('alert');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.forbidden,
        title: 'Room not allowed',
        text: 'Your account is not allowed to join this room',
        confirmButtonText: `OK`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        openURL('/');
    });
}

/**
 * Room is busy, disconnect me and alert the user that
 * will be redirected to home page
 */
function roomIsBusy() {
    signalingSocket.disconnect();
    playSound('alert');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.forbidden,
        position: 'center',
        title: 'Room is busy',
        html: renderRoomTemplate('tpl-room-busy-message', {
            text: {
                maxUsers: String(thisMaxRoomParticipants),
            },
        }),
        showDenyButton: false,
        confirmButtonText: `OK`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            openURL('/');
        }
    });
}

/**
 * Presenter can do anything, for others you can limit
 * some functions by hidden the buttons etc.
 *
 * @param {boolean} isPresenter true/false
 */
function handleRules(isPresenter) {
    console.log('14. Peer isPresenter: ' + isPresenter + ' Reconnected to signaling server: ' + isPeerReconnected);
    if (!isPresenter) {
        buttons.settings.showTabRoomParticipants = false;
        buttons.settings.showTabRoomSecurity = false;
        buttons.settings.showTabEmailInvitation = false;
        buttons.remote.showKickOutBtn = false;
        buttons.remote.showGeoLocationBtn = false;
        buttons.whiteboard.whiteboardLockBtn = false;
        //...
    } else {
        buttons.main.showShareRoomBtn = true;
        buttons.settings.showMicOptionsBtn = true;
        buttons.settings.showTabRoomParticipants = true;
        buttons.settings.showTabRoomSecurity = true;
        buttons.settings.showTabEmailInvitation = true;
        buttons.settings.showLockRoomBtn = !isRoomLocked;
        buttons.settings.showUnlockRoomBtn = isRoomLocked;
        buttons.remote.audioBtnClickAllowed = true;
        buttons.remote.videoBtnClickAllowed = true;
        buttons.remote.showKickOutBtn = true;
        buttons.whiteboard.whiteboardLockBtn = true;
    }

    handleButtonsRule();
}

/**
 * Hide not desired buttons
 */
function handleButtonsRule() {
    const showExtraBtn =
        buttons.main.showExtraBtn &&
        Array.from(settingsExtraMenu.children).filter((el) => el.style.display !== 'none').length > 0;
    if (!showExtraBtn) {
        mySettingsBtn.style.borderRadius = '10px';
    }

    // Camera/microphone stay visible when blocked/unavailable (shown as unavailable); only the config hides them
    const showAudio = buttons.main.showAudioBtn;
    const showVideo = buttons.main.showVideoBtn;
    const showRoomReactions = buttons.main.showMyHandBtn && buttons.main.showRoomEmojiPickerBtn;
    const showGestureHandRaise = isGestureHandRaiseAvailable();
    const showHandReactions = isDesktopDevice && (showRoomReactions || showGestureHandRaise);
    myHandSplit.classList.toggle('no-toggle', !showHandReactions);

    // Main buttons
    displayElements([
        { element: shareRoomBtn, display: buttons.main.showShareRoomBtn },
        { element: hideMeBtn, display: buttons.main.showHideMeBtn },
        { element: fullScreenBtn, display: buttons.main.showFullScreenBtn },
        { element: settingsExtraDropdown, display: showExtraBtn },
        { element: audioBtn, display: showAudio },
        { element: videoBtn, display: showVideo },
        { element: getId('audioSplit'), display: showAudio, mode: 'inline-flex' },
        { element: getId('videoSplit'), display: showVideo, mode: 'inline-flex' },
        //{ element: screenShareBtn, display: buttons.main.showScreenBtn }, // auto-detected
        { element: recordStreamBtn, display: buttons.main.showRecordStreamBtn },
        { element: recordingActionBtn, display: buttons.main.showRecordStreamBtn },
        { element: chatRoomBtn, display: buttons.main.showChatRoomBtn },
        { element: participantsSplit, display: buttons.main.showParticipantsBtn, mode: 'inline-flex' },
        {
            element: captionBtn,
            display: buttons.main.showCaptionRoomBtn && (speechRecognition || isWhisperAvailable()),
        }, // auto-detected
        { element: getId('voiceCommandsBtn'), display: buttons.main.showVoiceCommandsBtn && !!speechRecognition }, // auto-detected
        { element: roomEmojiPickerBtn, display: buttons.main.showRoomEmojiPickerBtn },
        { element: myHandSplit, display: buttons.main.showMyHandBtn, mode: 'inline-flex' },
        { element: myHandBtn, display: buttons.main.showMyHandBtn },
        // Desktop only: on mobile the chevron is too small to tap and the picker covers the screen
        { element: myHandReactionsDropdown, display: showHandReactions, mode: 'inline-flex' },
        { element: myHandRoomReactionsBtn, display: showRoomReactions, mode: 'flex' },
        { element: myHandGestureBtn, display: showGestureHandRaise, mode: 'flex' },
        { element: whiteboardBtn, display: buttons.main.showWhiteboardBtn },
        { element: editorBtn, display: buttons.main.showEditorBtn && RoomEditor.isSupported() },
        { element: pollBtn, display: buttons.main.showPollBtn },
        { element: breakoutBtn, display: isBreakoutBtnVisible() },
        { element: snapshotRoomBtn, display: buttons.main.showSnapshotRoomBtn && !isMobileDevice },
        { element: fileShareBtn, display: buttons.main.showFileShareBtn },
        { element: shareMediaBtn, display: buttons.main.showShareMediaBtn },
        { element: documentPiPBtn, display: showDocumentPipBtn && buttons.main.showDocumentPipBtn },
        { element: mySettingsBtn, display: buttons.main.showMySettingsBtn },
        { element: aboutBtn, display: buttons.main.showAboutBtn },
    ]);
    // Compact screens hide swap camera / screen share from the bar only when the extra menu can host them
    bottomButtons.classList.toggle('has-toolbar-overflow', showExtraBtn);

    // Chat buttons
    displayElements([
        { element: msgerTogglePin, display: !isMobileDevice && buttons.chat.showTogglePinBtn },
        { element: msgerMaxBtn, display: !isMobileDevice && buttons.chat.showMaxBtn },
        { element: msgerSaveBtn, display: buttons.chat.showSaveMessageBtn },
        { element: msgerMarkdownBtn, display: buttons.chat.showMarkDownBtn },
        { element: msgerShareFileBtn, display: buttons.chat.showFileShareBtn },
        { element: msgerVideoUrlBtn, display: buttons.chat.showShareVideoAudioBtn },
        { element: msgerCPBtn, display: buttons.chat.showParticipantsBtn },
    ]);

    // Caption buttons
    displayElements([
        { element: captionTogglePin, display: !isMobileDevice && buttons.caption.showTogglePinBtn },
        { element: captionMaxBtn, display: !isMobileDevice && buttons.caption.showMaxBtn },
    ]);

    // Hide settings tabs when corresponding main buttons are disabled
    if (!buttons.main.showVideoBtn) {
        displayElements([
            { element: tabVideoBtn, display: false },
            { element: videoDropdown, display: false },
            { element: getId('videoSourceDiv'), display: false },
            { element: getId('videoFitDiv'), display: false },
            { element: videoFpsDiv, display: false },
        ]);
    }
    if (!buttons.main.showAudioBtn) {
        displayElements([
            { element: tabAudioBtn, display: false },
            { element: audioDropdown, display: false },
        ]);
    }

    // Camera not allowed/available: hide the camera settings, keep the screen sharing ones if supported
    if (!useVideo) {
        displayElements([
            { element: swapCameraBtn, display: false },
            { element: videoDropdown, display: false },
            { element: getId('cameraSettingsSection'), display: false },
        ]);
        if (!isScreenSharingSupported) elemDisplay(tabVideoBtn, false);
    }
    // Microphone not allowed/available: hide the audio settings
    if (!useAudio) {
        displayElements([
            { element: tabAudioBtn, display: false },
            { element: audioDropdown, display: false },
        ]);
    }
    if (tabVideoBtn.style.display === 'none' && tabAudioBtn.style.display === 'none') {
        elemDisplay(getId('settingsDevicesLabel'), false);
    }
    updateMediaUnavailableUI();

    // Settings buttons
    displayElements([
        { element: activeRoomsBtn, display: buttons.settings.showActiveRoomsBtn },
        { element: micOptionsDiv, display: buttons.settings.showMicOptionsBtn || isPresenter, mode: 'block' },
        { element: captionEveryoneBtn, display: buttons.settings.showCaptionEveryoneBtn, mode: 'grid' },
        { element: muteEveryoneBtn, display: buttons.settings.showMuteEveryoneBtn, mode: 'grid' },
        { element: hideEveryoneBtn, display: buttons.settings.showHideEveryoneBtn, mode: 'grid' },
        { element: stopScreenEveryoneBtn, display: buttons.settings.showStopScreenEveryoneBtn !== false, mode: 'grid' },
        { element: ejectEveryoneBtn, display: buttons.settings.showEjectEveryoneBtn, mode: 'grid' },
        { element: lockRoomBtn, display: buttons.settings.showLockRoomBtn },
        { element: unlockRoomBtn, display: buttons.settings.showUnlockRoomBtn },
        { element: tabRoomPeerName, display: buttons.settings.showTabRoomPeerName },
        { element: tabRoomParticipants, display: buttons.settings.showTabRoomParticipants },
        { element: tabRoomSecurity, display: buttons.settings.showTabRoomSecurity, mode: 'grid' },
        { element: tabEmailInvitation, display: buttons.settings.showTabEmailInvitation, mode: 'block' },
        {
            element: roomAccessSection,
            display: buttons.settings.showTabRoomSecurity || buttons.settings.showTabEmailInvitation,
            mode: 'block',
        },
        {
            element: noiseSuppressionBtn,
            display: buttons.settings.customNoiseSuppression && isRNNoiseSupported,
            mode: 'table-row',
        },
    ]);

    [
        noiseSuppressionOnEveryoneBtn,
        noiseSuppressionOffEveryoneBtn,
        noiseSuppressionOnEveryoneBtnDesktop,
        noiseSuppressionOffEveryoneBtnDesktop,
    ].forEach((btn) => elemDisplay(btn.closest('li'), !!buttons.settings.customNoiseSuppression, 'list-item'));

    updateJoinLockButtons();
    updateLobbyButtons();

    // Whiteboard
    elemDisplay(
        whiteboardLockBtn,
        buttons.whiteboard.whiteboardLockBtn,
        buttons.whiteboard.whiteboardLockBtn ? 'flex' : undefined
    );
    elemDisplay(whiteboardParticipantNamesControl, isPresenter, isPresenter ? 'flex' : undefined);

    // Shared editor
    updateEditorLockUI();
}

/**
 * Get Buttons config from server side and apply to current client
 */
async function getButtons() {
    try {
        const response = await axios.get('/buttons', {
            timeout: 5000,
        });
        const serverButtons = response.data.message;
        if (serverButtons) {
            // Merge serverButtons into BUTTONS, keeping nested keys intact by performing a deep merge
            buttons = mergeConfig(buttons || {}, serverButtons);
            console.log('AXIOS ROOM BUTTONS SETTINGS', {
                serverButtons: serverButtons,
                clientButtons: buttons,
            });
        }
        conferenceProfile = resolveConferenceProfile(response.data.conference, isMobileDevice);
        console.log('CONFERENCE PROFILE', conferenceProfile);
    } catch (error) {
        console.error('AXIOS GET CONFIG ERROR', error.message);
    }
    // The camera opens before the settings are loaded: start it with the server frame rate or the user's choice
    if (conferenceProfile.lockVideoQuality || !lsSettings.video_fps_user_set) {
        videoMaxFrameRate = conferenceProfile.videoFps;
    } else {
        videoMaxFrameRate = parseInt(videoFpsSelect.options[lsSettings.video_fps]?.value, 10) || videoMaxFrameRate;
    }
}

/**
 * Get Themes config from server side and merge with built-in defaults
 */
async function getThemes() {
    try {
        const response = await axios.get('/themes', {
            timeout: 5000,
        });
        const serverThemes = response.data.message;
        if (serverThemes) {
            // Deep merge each theme: server overrides take precedence
            for (const [name, vars] of Object.entries(serverThemes)) {
                themeMap[name] = themeMap[name] ? { ...themeMap[name], ...vars } : vars;
            }
            renderDynamicThemeCards();
            console.log('AXIOS ROOM THEMES SETTINGS', {
                serverThemes: serverThemes,
                clientThemes: Object.keys(themeMap),
            });
        }
    } catch (error) {
        console.error('AXIOS GET THEMES ERROR', error.message);
    }
}

/**
 * Dynamically add theme cards & dropdown options for server-defined themes
 * that are not part of the built-in defaults.
 */
function renderDynamicThemeCards() {
    const grid = getId('themeCardsGrid');
    if (!grid) return;

    const builtInThemes = new Set(Array.from(themeSelect.options).map((opt) => opt.value));

    const iconPool = [
        'fa-solid fa-wand-magic-sparkles',
        'fa-solid fa-palette',
        'fa-solid fa-paint-roller',
        'fa-solid fa-swatchbook',
        'fa-solid fa-brush',
        'fa-solid fa-eye-dropper',
        'fa-solid fa-fill-drip',
        'fa-solid fa-circle-half-stroke',
    ];
    let iconIndex = 0;

    for (const [name, vars] of Object.entries(themeMap)) {
        if (builtInThemes.has(name)) continue;

        // Add <option> to the hidden select
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name.charAt(0).toUpperCase() + name.slice(1);
        themeSelect.appendChild(option);

        const index = themeSelect.options.length - 1;

        // Pick an icon and a color from the theme's --dd-color
        const iconClass = iconPool[iconIndex % iconPool.length];
        iconIndex++;
        const iconColor = vars['--dd-color'] || '#c0c0c0';

        // Create the card
        const card = document.createElement('div');
        card.className = 'theme-card';
        card.dataset.theme = name;
        card.dataset.index = index;
        card.innerHTML = renderRoomTemplate('tpl-theme-card-content', {
            text: {
                label: option.textContent,
            },
            attrs: {
                iconClass,
            },
        });

        // Apply dynamic icon color via inline style
        const icon = card.querySelector('i');
        icon.style.color = iconColor;

        // Set dynamic active border color
        card.style.setProperty('--dynamic-theme-color', iconColor);

        // Click handler (same logic as built-in cards)
        card.onclick = () => {
            if (card.classList.contains('disabled')) return;
            themeSelect.selectedIndex = index;
            updateThemeCardsActive();
            if (themeCardDebounce) clearTimeout(themeCardDebounce);
            themeCardDebounce = setTimeout(() => {
                themeCardDebounce = null;
                themeSelect.dispatchEvent(new Event('change'));
            }, 200);
        };

        grid.appendChild(card);
    }
}

/**
 * Deep merge two objects
 * @param {object} target target object
 * @param {object} source source object
 * @returns {object} merged object
 */
function mergeConfig(target, source) {
    if (typeof target !== 'object' || target === null) return source;
    if (typeof source !== 'object' || source === null) return source;
    const output = Array.isArray(target) ? target.slice() : { ...target };
    for (const key of Object.keys(source)) {
        const srcVal = source[key];
        const tgtVal = output[key];
        if (srcVal && typeof srcVal === 'object' && !Array.isArray(srcVal)) {
            output[key] = mergeConfig(tgtVal || {}, srcVal);
        } else {
            output[key] = srcVal;
        }
    }
    return output;
}

// Name verified by the server: OIDC provider (OIDC_LOCK_USERNAME) or HOST_USERS displayname.
// The server enforces it, the UI shows it read-only
let oidcIdentity = { checked: false, name: null, token: null };

/**
 * Load the verified identity (fresh OIDC token on every call while the lock is active)
 */
async function loadOidcIdentity() {
    if (oidcIdentity.checked && !oidcIdentity.name) return;
    try {
        const response = await fetch('/oidcIdentity', { credentials: 'same-origin' });
        const data = response.ok ? await response.json() : null;
        oidcIdentity = data?.locked
            ? { checked: true, name: filterXSS(data.name), token: data.token }
            : { checked: true, name: null, token: null };
    } catch (err) {
        console.warn('OIDC identity not available', err);
        oidcIdentity = { checked: true, name: null, token: null };
    }
    if (!oidcIdentity.name && myToken) {
        try {
            const response = await fetch('/hostIdentity', {
                credentials: 'same-origin',
                headers: { Authorization: `Bearer ${myToken}` },
            });
            const data = response.ok ? await response.json() : null;
            if (data?.locked && data.name) oidcIdentity = { checked: true, name: filterXSS(data.name), token: null };
        } catch (err) {
            console.warn('Host identity not available', err);
        }
    }
    if (oidcIdentity.name) {
        myPeerNameSet.value = oidcIdentity.name;
        myPeerNameSet.disabled = true;
        elemDisplay(myPeerNameSetBtn, false);
    }
}

/**
 * Get user name from OIDC profile
 * @returns {string} Peer Name
 */
async function getUserName() {
    if (oidcIdentity.name) return oidcIdentity.name;
    try {
        const { data: profile } = await axios.get('/profile', { timeout: 5000 });
        if (profile && profile.name) {
            console.log('AXIOS GET OIDC Profile retrieved successfully', profile);
            window.localStorage.peer_name = profile.name;
        }
    } catch (error) {
        console.error('AXIOS OIDC Error fetching profile', error.message || error);
    }
    return window.localStorage.peer_name || '';
}

/**
 * set your name for the conference
 */
async function whoAreYou() {
    console.log('11. Who are you?');

    document.body.style.background = 'var(--body-bg)';

    await loadOidcIdentity();
    if (oidcIdentity.name && myPeerName) myPeerName = oidcIdentity.name;

    if (myPeerName) {
        elemDisplay(loadingDiv, false);

        myPeerName = filterXSS(myPeerName);

        console.log(`11.1 Check if ${myPeerName} exist in the room`, roomId);

        if (await checkUserName()) {
            if (!myToken) return userNameAlreadyInRoom(); // #209 Hack...
        }

        checkPeerAudioVideo();
        whoAreYouJoin();
        playSound('addPeer');
        return;
    }

    playSound('newMessage');

    // init buttons click events

    initVideoBtn.onclick = async (e) => {
        if (!useVideo) return showMediaUnavailable('video');
        await handleVideo(e, true);
    };
    initAudioBtn.onclick = (e) => {
        if (!useAudio) return showMediaUnavailable('audio');
        handleAudio(e, true);
    };
    initVideoMirrorBtn.onclick = (e) => {
        toggleInitVideoMirror();
    };
    initUsernameEmojiButton.onclick = (e) => {
        getId('usernameInput').value = '';
        updateInitVideoOffAvatar();
        toggleUsernameEmoji();
    };
    if (oidcIdentity.name) elemDisplay(initUsernameEmojiButton, false);
    initExitBtn.onclick = (e) => {
        initExitMeeting();
    };
    initMediaRetryBtn.onclick = () => retryMediaAccess(getUnavailableMediaKinds());
    initBackgroundPickerOpenBtn.onclick = () => setInitBackgroundPickerOpen(true);
    initBackgroundPickerCloseBtn.onclick = () => setInitBackgroundPickerOpen(false);
    initVideoOff.onclick = handleInitVideoOffClick;
    initVideoOff.onkeydown = (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        e.stopPropagation();
        handleInitVideoOffClick();
    };

    setupBackgroundControls();
    await loadLocalStorage();

    // detect low quality bluetooth headset
    detectBluetoothHeadset(true);

    if (!useVideo || !buttons.main.showVideoBtn) {
        displayElements([
            { element: getId('initVideo'), display: false },
            { element: getId('initVideoMirrorBtn'), display: false },
            { element: getId('initVideoSelect'), display: false },
        ]);
        // When the camera is only blocked/unavailable the button stays visible as unavailable
        if (!buttons.main.showVideoBtn) {
            displayElements([
                { element: getId('initVideoBtn'), display: false },
                { element: getId('tabVideoBtn'), display: false },
            ]);
        }
        // Disable camera settings, keep screen available
        displayElements([
            { element: getId('videoDropdown'), display: false },
            { element: getId('videoSourceDiv'), display: false },
            { element: getId('videoFitDiv'), display: false },
            { element: getId('videoFpsDiv'), display: false },
        ]);
    }
    if (!useAudio || !buttons.main.showAudioBtn) {
        displayElements([
            { element: getId('initMicrophoneSelect'), display: false },
            { element: getId('initSpeakerSelect'), display: false },
            { element: getId('tabAudioBtn'), display: false },
            { element: getId('audioDropdown'), display: false },
        ]);
        if (!buttons.main.showAudioBtn) elemDisplay(getId('initAudioBtn'), false);
    }
    if (!buttons.main.showScreenBtn) {
        elemDisplay(getId('initScreenShareBtn'), false);
    }
    updateMediaUnavailableUI();

    initVideoContainerShow(myVideoStatus);

    window.localStorage.peer_name = await getUserName();

    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        title: brand.app?.name || 'MiroTalk P2P',
        position: 'center',
        input: 'text',
        inputLabel: 'Display name',
        inputPlaceholder: 'Enter your email or name',
        inputAttributes: { maxlength: 254, id: 'usernameInput', ...(oidcIdentity.name && { readonly: 'true' }) },
        inputValue: window.localStorage.peer_name ? window.localStorage.peer_name : '',
        html: initUser, // inject html
        confirmButtonText: `Join meeting`,
        customClass: { popup: 'init-modal-size', confirmButton: 'init-join-button' },
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        willOpen: (popup) => {
            elemDisplay(loadingDiv, false);
            // SweetAlert2 replaces the input id when inputLabel is set; restore it for existing lookups.
            const usernameInput = Swal.getInput();
            if (usernameInput) {
                usernameInput.id = 'usernameInput';
                usernameInput.addEventListener('input', updateInitVideoOffAvatar);
                const label = popup.querySelector('.swal2-input-label');
                if (label) label.htmlFor = 'usernameInput';
            }
        },
        inputValidator: async (value) => {
            if (oidcIdentity.name) value = oidcIdentity.name;
            if (!value) return 'Please enter your email or name';

            // Long email or name
            const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
            if ((isEmail && value.length > 254) || (!isEmail && value.length > 32)) {
                return isEmail ? 'Email must be max 254 char' : 'Name must be max 32 char';
            }

            // prevent xss execution itself
            myPeerName = filterXSS(value);

            // prevent XSS injection to remote peer
            if (isHtml(myPeerName)) {
                myPeerName = '';
                return 'Invalid name!';
            }

            // check if peer name is already in use in the room
            if (await checkUserName()) {
                return 'Username is already in use!';
            } else {
                // Hide username emoji
                if (!usernameEmoji.classList.contains('hidden')) {
                    usernameEmoji.classList.add('hidden');
                }
                window.localStorage.peer_name = myPeerName;
                whoAreYouJoin();
            }
        },
    }).then(() => {
        playSound('addPeer');
    });

    // Show initUser injected into Swal html
    initUser.classList.toggle('hidden');

    // select video - audio

    initVideoSelect.onchange = async () => {
        await changeInitCamera(initVideoSelect.value);
        await handleLocalCameraMirror();
        videoSelect.selectedIndex = initVideoSelect.selectedIndex;
        refreshLsDevices();
    };
    initMicrophoneSelect.onchange = async () => {
        detectBluetoothHeadset(true);
        await changeLocalMicrophone(initMicrophoneSelect.value);
        audioInputSelect.selectedIndex = initMicrophoneSelect.selectedIndex;
        refreshLsDevices();
    };
    initSpeakerSelect.onchange = async () => {
        await changeAudioDestination();
        audioOutputSelect.selectedIndex = initSpeakerSelect.selectedIndex;
        refreshLsDevices();
    };

    // init video -audio buttons
    if (!useVideo) {
        initVideoBtn.className = className.videoOff;
        setMyVideoStatus(useVideo);
    }
    if (!useAudio) {
        initAudioBtn.className = className.audioOff;
        setMyAudioStatus(useAudio);
    }

    // Camera off: keep the preview area with a placeholder (computed once initUser is visible)
    if (!myVideoStatus) initVideoOffShow();

    setTippy(initAudioBtn, useAudio ? 'Stop the audio' : 'My audio is disabled', 'top');
    setTippy(initVideoBtn, useVideo ? 'Stop the video' : 'My video is disabled', 'top');
}

/**
 * Refresh all LS devices
 */
async function refreshLsDevices() {
    lS.setLocalStorageDevices(lS.MEDIA_TYPE.video, videoSelect.selectedIndex, videoSelect.value);
    lS.setLocalStorageDevices(lS.MEDIA_TYPE.audio, audioInputSelect.selectedIndex, audioInputSelect.value);
    lS.setLocalStorageDevices(lS.MEDIA_TYPE.speaker, audioOutputSelect.selectedIndex, audioOutputSelect.value);
}

/**
 * Check if UserName already exist in the room
 * @param {string} peer_name
 * @returns boolean
 */
async function checkUserName(peer_name = null) {
    return signalingSocket
        .request('data', {
            room_id: roomId,
            peer_id: myPeerId,
            peer_name: peer_name ? peer_name : myPeerName,
            method: 'checkPeerName',
            params: {},
        })
        .then((response) => response);
}

/**
 * Username already in the room
 */
function userNameAlreadyInRoom() {
    signalingSocket.disconnect();
    playSound('alert');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.forbidden,
        position: 'center',
        title: 'Username',
        html: renderRoomTemplate('tpl-username-in-use-message'),
        showDenyButton: false,
        confirmButtonText: `OK`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            openURL('/');
        }
    });
}

/**
 * Load settings from Local Storage
 */
async function loadLocalStorage() {
    const localStorageDevices = lS.getLocalStorageDevices();
    console.log('12. Get Local Storage Devices before', localStorageDevices);
    if (localStorageDevices) {
        //
        const initMicrophoneExist = selectOptionByValueExist(initMicrophoneSelect, localStorageDevices.audio.select);
        const initSpeakerExist = selectOptionByValueExist(initSpeakerSelect, localStorageDevices.speaker.select);
        const initVideoExist = selectOptionByValueExist(initVideoSelect, localStorageDevices.video.select);
        //
        const audioInputExist = selectOptionByValueExist(audioInputSelect, localStorageDevices.audio.select);
        const audioOutputExist = selectOptionByValueExist(audioOutputSelect, localStorageDevices.speaker.select);
        const videoExist = selectOptionByValueExist(videoSelect, localStorageDevices.video.select);

        console.log('Check for audio changes', {
            previous: localStorageDevices.audio.select,
            current: audioInputSelect.value,
        });

        if (!initMicrophoneExist || !audioInputExist) {
            console.log('12.1 Audio devices seems changed, use default index 0');
            initMicrophoneSelect.selectedIndex = 0;
            audioInputSelect.selectedIndex = 0;
            refreshLsDevices();
        }

        console.log('Check for speaker changes', {
            previous: localStorageDevices.speaker.select,
            current: audioOutputSelect.value,
        });

        if (!initSpeakerExist || !audioOutputExist) {
            console.log('12.2 Speaker devices seems changed, use default index 0');
            initSpeakerSelect.selectedIndex = 0;
            audioOutputSelect.selectedIndex = 0;
            refreshLsDevices();
        }

        console.log('Check for video changes', {
            previous: localStorageDevices.video.select,
            current: videoSelect.value,
        });

        if (!initVideoExist || !videoExist) {
            console.log('12.3 Video devices seems changed, use default index 0');
            initVideoSelect.selectedIndex = 0;
            videoSelect.selectedIndex = 0;
            refreshLsDevices();
        }

        //
        console.log('12.4 Get Local Storage Devices after', lS.getLocalStorageDevices());
    }
    // Start init cam
    if (useVideo && initVideoSelect.value) {
        await changeInitCamera(initVideoSelect.value);
        await handleLocalCameraMirror();
    }
    // Refresh audio — skip if the current mic already matches the stored device
    // to avoid tearing down and rebuilding the noise-suppression pipeline unnecessarily.
    if (useAudio && audioInputSelect.value) {
        const currentMicStream = noiseProcessor?.originalStream || localAudioMediaStream;
        const currentMicDeviceId = getAudioTrack(currentMicStream)?.getSettings?.()?.deviceId;
        if (currentMicDeviceId !== audioInputSelect.value) {
            await changeLocalMicrophone(audioInputSelect.value);
        }
    }
    // Refresh speaker
    if (audioOutputSelect.value) await changeAudioDestination();

    // Check init audio/video
    await checkInitConfig();
}

/**
 * Use the select element to check if a specific option value exists,
 * and if it does, automatically set it as the selected option.
 * @param {object} selectElement
 * @param {string} value
 * @return boolean
 */
function selectOptionByValueExist(selectElement, value) {
    let foundValue = false;
    for (let i = 0; i < selectElement.options.length; i++) {
        if (selectElement.options[i].value === value) {
            selectElement.selectedIndex = i;
            foundValue = true;
            break;
        }
    }
    return foundValue;
}

/**
 * Check int config from local storage
 */
async function checkInitConfig() {
    const initConfig = lS.getInitConfig();
    console.log('Get init config', initConfig);
    if (initConfig) {
        if (useAudio && !initConfig.audio) initAudioBtn.click();
        if (useVideo && !initConfig.video) initVideoBtn.click();
    }
}

function setupBackgroundControls() {
    const supported = BackgroundEffects.supported();
    backgroundEffectsSection.hidden = !supported;
    initBackgroundEffectsSection.hidden = !supported || !useVideo || !buttons.main.showVideoBtn;
    autoFramingDiv.hidden = !isAutoFramingAvailable();
    if (typeof gestureHandRaiseDiv !== 'undefined' && gestureHandRaiseDiv) {
        gestureHandRaiseDiv.hidden = !useVideo || !buttons.main.showVideoBtn;
    }
    if (typeof switchGestureHandRaise !== 'undefined' && switchGestureHandRaise) {
        gestureHandRaiseEnabled = Boolean(typeof lsSettings !== 'undefined' && lsSettings?.gesture_hand_raise);
        refreshGestureHandRaiseSwitches();
        switchGestureHandRaise.onchange = () => setGestureHandRaise(switchGestureHandRaise.checked);
    }
    switchAutoFraming.onchange = () => setCameraAutoFraming(switchAutoFraming.checked);
    initAutoFramingBtn.onclick = () => setCameraAutoFraming(!cameraAutoFraming);
    backgroundEffectSelect.onchange = changeCameraBackground;
    initBackgroundEffectSelect.onchange = changeCameraBackground;
    backgroundImageInput.onchange = loadCameraBackgroundImage;
    initBackgroundImageInput.onchange = loadCameraBackgroundImage;
    createCameraBackgroundGrid(backgroundImageGrid, backgroundImageInput);
    createCameraBackgroundGrid(initBackgroundImageGrid, initBackgroundImageInput);
    updateBackgroundControls();
}

function getCameraBackgroundPresets() {
    return typeof ROOM_BG_PRESETS !== 'undefined' && Array.isArray(ROOM_BG_PRESETS) ? ROOM_BG_PRESETS : [];
}

// Animated presets ({ src, poster }), for the camera background only
function getCameraBackgroundVideoPresets() {
    return typeof CAMERA_BG_VIDEO_PRESETS !== 'undefined' && Array.isArray(CAMERA_BG_VIDEO_PRESETS)
        ? CAMERA_BG_VIDEO_PRESETS
        : [];
}

function isCameraBackgroundVideoPreset(url) {
    return getCameraBackgroundVideoPresets().some((preset) => preset.src === url);
}

function isCameraBackgroundVideoFile(file) {
    return ['video/mp4', 'video/webm'].includes(file?.type);
}

/**
 * Thumbnail picker shared by pre-join, Settings > Video and the video dropdown:
 * None (same as Off), Upload, the last uploaded image or video (if any), the bundled room background presets
 * and the animated (video) presets.
 */
function createCameraBackgroundGrid(grid, fileInput) {
    if (!grid) return;
    grid.replaceChildren();

    const createCard = (type, value) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'camera-bg-card';
        card.dataset.bgType = type;
        if (value) card.dataset.bgValue = value;
        card.setAttribute('aria-pressed', 'false');
        grid.appendChild(card);
        return card;
    };
    const appendImage = (card, src) => {
        const img = document.createElement('img');
        img.alt = '';
        img.setAttribute('loading', 'lazy');
        img.setAttribute('decoding', 'async');
        if (src) img.src = src;
        card.appendChild(img);
    };
    const appendPlayMark = (card) => {
        const play = document.createElement('i');
        play.className = 'fas fa-play camera-bg-play';
        play.setAttribute('aria-hidden', 'true');
        card.appendChild(play);
        return play;
    };

    const createIconCard = (type, iconClass, label) => {
        const card = createCard(type);
        const icon = document.createElement('i');
        icon.className = iconClass;
        icon.setAttribute('aria-hidden', 'true');
        const span = document.createElement('span');
        span.textContent = label;
        card.append(icon, span);
        return card;
    };

    // "None" is the same as choosing Off in the Background select.
    const noneCard = createIconCard('none', 'fas fa-ban', 'None');
    noneCard.addEventListener('click', () => {
        if (backgroundEffectsBusy || backgroundEffectSelect.value === 'off') return;
        backgroundEffectSelect.value = 'off';
        changeCameraBackground();
    });

    const uploadCard = createIconCard('upload', 'fas fa-upload', 'Upload');
    uploadCard.addEventListener('click', () => fileInput?.click());

    const customCard = createCard('custom');
    customCard.setAttribute('aria-label', 'Background image');
    customCard.hidden = true;
    appendImage(customCard);
    appendPlayMark(customCard).hidden = true;
    customCard.addEventListener('click', () => {
        if (!backgroundCustomImageUrl) return;
        selectCameraBackgroundImage({ type: 'custom', url: backgroundCustomImageUrl, video: backgroundCustomIsVideo });
    });

    for (const url of getCameraBackgroundPresets()) {
        const card = createCard('preset', url);
        card.setAttribute('aria-label', 'Background image');
        appendImage(card, url);
        card.addEventListener('click', () => selectCameraBackgroundImage({ type: 'preset', url }));
    }

    for (const { src, poster } of getCameraBackgroundVideoPresets()) {
        const card = createCard('preset', src);
        card.setAttribute('aria-label', 'Background video');
        appendImage(card, poster);
        appendPlayMark(card);
        card.addEventListener('click', () => selectCameraBackgroundImage({ type: 'preset', url: src, video: true }));
    }

    grid.ondragover = (event) => {
        event.preventDefault();
        grid.classList.add('drag-over');
    };
    grid.ondragleave = () => grid.classList.remove('drag-over');
    grid.ondrop = (event) => {
        event.preventDefault();
        grid.classList.remove('drag-over');
        const [file] = event.dataTransfer?.files || [];
        if (file && !backgroundEffectSelect.disabled) useCameraBackgroundFile(file);
    };
}

function updateCameraBackgroundGrid(grid) {
    if (!grid) return;
    const imageMode = backgroundEffectSelect.value === 'image';
    grid.hidden = !imageMode;
    for (const card of grid.querySelectorAll('.camera-bg-card')) {
        const type = card.dataset.bgType;
        if (type === 'custom') {
            card.hidden = !backgroundCustomImageUrl;
            // An uploaded video shows its poster once made
            const thumbnail = backgroundCustomIsVideo ? backgroundCustomPosterUrl : backgroundCustomImageUrl;
            const img = card.querySelector('img');
            if (img && img.getAttribute('src') !== thumbnail) {
                if (thumbnail) img.src = thumbnail;
                else img.removeAttribute('src');
            }
            const play = card.querySelector('.camera-bg-play');
            if (play) play.hidden = !backgroundCustomIsVideo;
            card.setAttribute('aria-label', backgroundCustomIsVideo ? 'Background video' : 'Background image');
        }
        const source = backgroundImageSource;
        const active =
            type === 'none'
                ? backgroundEffectSelect.value === 'off'
                : imageMode &&
                  !!backgroundImage &&
                  !!source &&
                  source.type === type &&
                  (type === 'custom' || card.dataset.bgValue === source.url);
        card.classList.toggle('active', active);
        card.setAttribute('aria-pressed', String(active));
        card.disabled = backgroundEffectSelect.disabled;
    }
}

function updateBackgroundControls() {
    initBackgroundEffectSelect.value = backgroundEffectSelect.value;
    const disabled = backgroundEffectsBusy || !useVideo || !myVideoStatus;
    for (const select of [backgroundEffectSelect, initBackgroundEffectSelect]) {
        select.disabled = disabled;
    }
    for (const input of [backgroundImageInput, initBackgroundImageInput]) {
        input.disabled = disabled;
    }
    for (const grid of [backgroundImageGrid, initBackgroundImageGrid]) {
        updateCameraBackgroundGrid(grid);
    }
    for (const loading of [backgroundEffectLoading, initBackgroundEffectLoading]) {
        loading.hidden = !backgroundEffectsBusy;
    }
    for (const section of [backgroundEffectsSection, initBackgroundEffectsSection]) {
        section.setAttribute('aria-busy', String(backgroundEffectsBusy));
    }
    updateAutoFramingControls();
    backgroundEffectSelect.dispatchEvent(new Event('background-effects-change'));
}

let autoFramingSupported = null;

// Same requirements as the camera background (it runs on its pipeline); the check creates a WebGL context, once
function isAutoFramingAvailable() {
    autoFramingSupported ??= BackgroundEffects.supported();
    return autoFramingSupported && !!useVideo && !!buttons.main.showVideoBtn;
}

// Settings switch and pre-join button (shown with the camera on, like the mirror button)
function updateAutoFramingControls() {
    const disabled = backgroundEffectsBusy || !useVideo;
    switchAutoFraming.checked = cameraAutoFraming;
    switchAutoFraming.disabled = disabled;
    initAutoFramingBtn.hidden = !isAutoFramingAvailable() || !myVideoStatus;
    initAutoFramingBtn.disabled = disabled;
    initAutoFramingBtn.setAttribute('aria-pressed', String(cameraAutoFraming));
}

// Image mode without a picked image is the same as Off
function getCameraBackgroundMode() {
    const mode = backgroundEffectSelect.value;
    return mode === 'image' && !backgroundImage ? 'off' : mode;
}

/**
 * Auto framing on or off. Remembered for the next meetings; applied to the running camera on the same
 * pipeline when one runs (no new track), otherwise the camera is (re)started with or without the pipeline.
 */
async function setCameraAutoFraming(enabled) {
    if (backgroundEffectsBusy) {
        updateBackgroundControls();
        return;
    }
    setBackgroundError();
    cameraAutoFraming = Boolean(enabled) && isAutoFramingAvailable();
    lsSettings.camera_auto_framing = cameraAutoFraming;
    lS.setSettings(lsSettings);
    backgroundEffectsBusy = true;
    updateBackgroundControls();
    try {
        const effects = cameraEffects;
        const running = effects?.canSwapBackground() && getVideoTrack(localVideoMediaStream) === effects.outputTrack;
        // Turning it off without a background ends the pipeline: the camera goes back to the peers unprocessed
        if (running && (cameraAutoFraming || getCameraBackgroundMode() !== 'off')) {
            try {
                await effects.setFraming(cameraAutoFraming);
            } catch (error) {
                autoFramingUnavailable(error);
            }
        } else {
            await applyCameraBackground();
        }
    } catch (error) {
        // Not a framing problem (e.g. the camera preview): keep the choice, like a background change does
        console.error('Unable to change auto framing', error);
        setBackgroundError('Unable to change camera background.');
    } finally {
        backgroundEffectsBusy = false;
        updateBackgroundControls();
    }
}

// Off for this meeting only: the saved choice is kept, so the next join tries again
function autoFramingUnavailable(error) {
    console.warn('Auto framing unavailable', error);
    cameraAutoFraming = false;
    updateBackgroundControls();
    userLog('warning', 'Auto framing is not available on this device.', 'top-end', 6000);
}

// The running pipeline cannot frame (no face detector): drop it if it only served the framing
async function handleAutoFramingError(effects, error) {
    if (cameraEffects !== effects) return;
    autoFramingUnavailable(error);
    if (getCameraBackgroundMode() !== 'off' || backgroundEffectsBusy) return;
    try {
        await applyCameraBackground();
    } catch (err) {
        console.error('Unable to restore camera after auto framing failed', err);
    }
}

/**
 * Hand Gesture Detection (Open palm held for 2s triggers raise/lower hand)
 */
function createGestureHandProgress(parentWrap) {
    if (!parentWrap || parentWrap.querySelector('.gesture-hand-progress')) return null;
    const container = document.createElement('div');
    container.className = 'gesture-hand-progress';
    container.setAttribute('hidden', '');
    container.setAttribute('aria-hidden', 'true');

    const icon = document.createElement('div');
    icon.className = 'gesture-hand-icon';
    icon.innerText = '✋';

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'gesture-hand-svg');
    svg.setAttribute('viewBox', '0 0 36 36');

    const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bgCircle.setAttribute('class', 'gesture-hand-circle-bg');
    bgCircle.setAttribute('cx', '18');
    bgCircle.setAttribute('cy', '18');
    bgCircle.setAttribute('r', '15.9155');

    const fillCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    fillCircle.setAttribute('class', 'gesture-hand-circle-fill');
    fillCircle.setAttribute('cx', '18');
    fillCircle.setAttribute('cy', '18');
    fillCircle.setAttribute('r', '15.9155');

    svg.appendChild(bgCircle);
    svg.appendChild(fillCircle);
    container.appendChild(icon);
    container.appendChild(svg);
    parentWrap.appendChild(container);

    return { container, fillCircle };
}

function setGestureHandRaise(enabled) {
    gestureHandRaiseEnabled = Boolean(enabled);
    if (typeof lsSettings !== 'undefined' && lsSettings) {
        lsSettings.gesture_hand_raise = gestureHandRaiseEnabled;
        lS.setSettings(lsSettings);
    }
    refreshGestureHandRaiseSwitches();
    if (typeof syncGestureHandRaise === 'function') {
        syncGestureHandRaise();
    }
}

// Quick switches in the Raise Hand and camera menus (desktop), the setting itself lives in Settings > Video
function isGestureHandRaiseAvailable() {
    return typeof HandGesture !== 'undefined' && !!useVideo && buttons.main.showVideoBtn && buttons.main.showMyHandBtn;
}

function refreshGestureHandRaiseSwitches() {
    if (typeof switchGestureHandRaise !== 'undefined' && switchGestureHandRaise) {
        switchGestureHandRaise.checked = gestureHandRaiseEnabled;
    }
    document.querySelectorAll('.gesture-hand-raise-switch').forEach((el) => {
        el.checked = gestureHandRaiseEnabled;
        el.closest('button')?.setAttribute('aria-pressed', String(gestureHandRaiseEnabled));
    });
}

function syncGestureHandRaise() {
    if (typeof HandGesture === 'undefined') return;
    const isPreJoin = Boolean(typeof Swal !== 'undefined' && Swal.getPopup?.()?.contains(initUser));
    const myVideoEl = getId('myVideo');
    const myVideoWrapEl = getId('myVideoWrap');

    if (!gestureHandRaiseEnabled) {
        // Setting turned off: also free the worker and the model
        handGestureManager?.dispose();
        return;
    }
    if (!myVideoStatus || !myVideoEl || isPreJoin) {
        if (handGestureManager) {
            handGestureManager.stop();
        }
        return;
    }

    if (!handGestureManager) {
        handGestureManager = new HandGesture.HandGestureManager();
    }

    let progressUI = myVideoWrapEl?.querySelector('.gesture-hand-progress');
    let fillCircle = progressUI?.querySelector('.gesture-hand-circle-fill');
    if (!progressUI && myVideoWrapEl) {
        const created = createGestureHandProgress(myVideoWrapEl);
        if (created) {
            progressUI = created.container;
            fillCircle = created.fillCircle;
        }
    }

    handGestureManager.attachElements({
        video: myVideoEl,
        progressContainer: progressUI,
        progressFill: fillCircle,
        onTrigger: () => {
            if (typeof Swal !== 'undefined' && Swal.getPopup?.()?.contains(initUser)) {
                return;
            }
            if (isRulesActive && !isPresenter && !buttons.main.showMyHandBtn) {
                toastMessage('warning', 'The presenter has disabled your ability to raise your hand');
                return;
            }
            setMyHandStatus();
        },
    });

    handGestureManager.start();
}

/**
 * Pre-join background picker panel. On desktop the open panel replaces the device column, so focus moves
 * into it (or back to the reopen button) instead of being lost on a hidden control.
 */
function setInitBackgroundPickerOpen(open) {
    if (!initBackgroundPicker) return;
    const hadFocus = initBackgroundPicker.contains(document.activeElement);
    initBackgroundPicker.classList.toggle('is-collapsed', !open);
    initBackgroundPickerOpenBtn?.setAttribute('aria-expanded', String(open));
    if (open) {
        initBackgroundImageGrid?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
        if (document.activeElement && document.activeElement.offsetParent === null) {
            initBackgroundPickerCloseBtn?.focus({ preventScroll: true });
        }
    } else if (hadFocus) {
        initBackgroundPickerOpenBtn?.focus({ preventScroll: true });
    }
}

function setBackgroundError(message = '') {
    initBackgroundError.textContent = '';
    initBackgroundError.hidden = true;
    if (!message) return;
    if (Swal.getPopup()?.contains(initUser)) {
        initBackgroundError.textContent = window.i18n?.t(message, 'toasts') || message;
        initBackgroundError.firstChild.__i18nSrc = message;
        initBackgroundError.hidden = false;
        return;
    }
    userLog('warning', message);
}

function attachCameraBackgroundStream(stream, previousStream) {
    if (localVideoMediaStream !== previousStream) return;
    localVideoMediaStream = stream;
    // Re-assigning the same stream would reload the element
    if (myVideo.srcObject !== stream) myVideo.srcObject = stream;
    if (initStream === previousStream) {
        initStream = stream;
        if (initVideo.srcObject !== stream) initVideo.srcObject = stream;
    }
}

async function prepareCameraBackground(stream) {
    setBackgroundError();
    cameraEffects?.stop(false);
    cameraEffects = null;
    const mode = getCameraBackgroundMode();
    const framing = cameraAutoFraming && isAutoFramingAvailable();
    if (mode === 'off' && !framing) return stream;
    const onError = async (error) => {
        if (cameraEffects !== effects) return;
        console.error('Background effects error', error);
        const previousStream = localVideoMediaStream;
        const rawStream = new MediaStream([effects.cameraTrack]);
        effects.stop(false);
        cameraEffects = null;
        backgroundEffectSelect.value = 'off';
        cameraAutoFraming = false;
        attachCameraBackgroundStream(rawStream, previousStream);
        updateBackgroundControls();
        setBackgroundError('Background effects unavailable. Continuing without effects.');
        try {
            await refreshMyStreamToPeers(rawStream);
        } catch (err) {
            console.error('Unable to restore camera to peers', err);
        }
    };
    const effects = new BackgroundEffects(onError, {
        onFramingError: (error) => handleAutoFramingError(effects, error),
    });
    cameraEffects = effects;
    try {
        const processedStream = await effects.start(stream);
        await effects.setMode(mode, backgroundImage);
        if (framing) {
            try {
                await effects.setFraming(true);
            } catch (error) {
                autoFramingUnavailable(error);
                // Nothing else to do for this camera: send it unprocessed
                if (mode === 'off') {
                    effects.stop(false);
                    if (cameraEffects === effects) cameraEffects = null;
                    return stream;
                }
            }
        }
        if (effects.stopped) return stream;
        return processedStream;
    } catch (error) {
        effects.stop(false);
        if (cameraEffects === effects) {
            cameraEffects = null;
            backgroundEffectSelect.value = 'off';
            cameraAutoFraming = false;
            updateBackgroundControls();
            setBackgroundError('Background effects unavailable. Continuing without effects.');
            console.error('Background effects error', error);
        }
        return stream;
    }
}

// Switch between backgrounds on the running pipeline, keeping the camera, previews and peer tracks.
// Resolves false when the effect must be (re)started instead, e.g. when turning it on or off.
async function swapCameraBackground() {
    const effects = cameraEffects;
    const mode = getCameraBackgroundMode();
    // Off keeps a running auto framing pipeline
    if (!effects || (mode === 'off' && !(cameraAutoFraming && effects.framing))) return false;
    if (getVideoTrack(localVideoMediaStream) !== effects.outputTrack) return false;
    try {
        return (await effects.setBackground(mode, backgroundImage)) && cameraEffects === effects;
    } catch (error) {
        console.warn('Background swap failed, restarting the camera background', error);
        return false;
    }
}

async function applyCameraBackground() {
    if (await swapCameraBackground()) return;
    const previousStream = localVideoMediaStream;
    const cameraTrack = cameraEffects?.cameraTrack || getVideoTrack(previousStream);
    if (!cameraTrack || cameraTrack.readyState === 'ended') return;
    const stream = await prepareCameraBackground(new MediaStream([cameraTrack]));
    attachCameraBackgroundStream(stream, previousStream);
    await refreshMyStreamToPeers(localVideoMediaStream);
}

async function changeCameraBackground(event) {
    if (backgroundEffectsBusy) return;
    setBackgroundError();
    if (event?.target === initBackgroundEffectSelect) backgroundEffectSelect.value = initBackgroundEffectSelect.value;
    const requestedMode = backgroundEffectSelect.value;
    const previousImage = backgroundImage;
    // Choosing "Image" only opens the picker: the camera stays plain until an image tile is picked.
    if (requestedMode === 'image') backgroundImage = null;
    backgroundEffectsBusy = true;
    updateBackgroundControls();
    if (event?.target === initBackgroundEffectSelect) setInitBackgroundPickerOpen(requestedMode === 'image');
    try {
        await applyCameraBackground();
    } catch (error) {
        console.error('Unable to change camera background', error);
        setBackgroundError('Unable to change camera background.');
    } finally {
        releaseCameraBackgroundMedia(previousImage);
        backgroundEffectsBusy = false;
        // Image mode without a picked image is effectively Off, so the next join starts plain.
        saveCameraBackground(requestedMode === 'image' && !backgroundImage ? 'off' : requestedMode);
        updateBackgroundControls();
    }
}

/**
 * Remember the user's background choice, so the next join reapplies it.
 * Saves the requested mode (not a temporary failure fallback) so a flaky network doesn't erase the preference.
 */
function saveCameraBackground(mode = backgroundEffectSelect.value) {
    const source = backgroundImageSource;
    let image = null;
    if (source?.type === 'preset') image = { type: 'preset', url: source.url };
    if (source?.type === 'custom') image = { type: 'custom' };
    lsSettings.camera_background = { mode, image };
    lS.setSettings(lsSettings);
}

/**
 * Restore the remembered background before the camera starts, so every camera (pre-join, room, device switch)
 * comes up with it. The user can still pick Off in the pre-join (or anytime), which is remembered too.
 */
async function restoreCameraBackground() {
    cameraAutoFraming = Boolean(lsSettings.camera_auto_framing) && isAutoFramingAvailable();
    updateBackgroundControls();
    const saved = lsSettings.camera_background;
    if (!saved || !useVideo || !buttons.main.showVideoBtn || !BackgroundEffects.supported()) return;

    try {
        const blob = await cameraBackgroundDB?.get(CAMERA_BG_CUSTOM_KEY);
        if (blob && typeof blob.type === 'string' && blob.type.startsWith('image/')) {
            setCameraBackgroundCustom(URL.createObjectURL(blob), false);
        } else if (isCameraBackgroundVideoFile(blob)) {
            setCameraBackgroundCustom(URL.createObjectURL(blob), true);
        }
    } catch (error) {
        console.warn('Camera background: unable to read the saved image', error);
    }

    const { image } = saved;
    if (image?.type === 'preset' && getCameraBackgroundPresets().includes(image.url)) {
        backgroundImageSource = { type: 'preset', url: image.url };
    } else if (image?.type === 'preset' && isCameraBackgroundVideoPreset(image.url)) {
        backgroundImageSource = { type: 'preset', url: image.url, video: true };
    } else if (image?.type === 'custom' && backgroundCustomImageUrl) {
        backgroundImageSource = { type: 'custom', url: backgroundCustomImageUrl };
        if (backgroundCustomIsVideo) backgroundImageSource.video = true;
    }

    let mode = ['off', 'blur', 'image'].includes(saved.mode) ? saved.mode : 'off';
    if (mode === 'image') {
        try {
            if (!backgroundImageSource) throw new Error('Saved background image is no longer available');
            backgroundImage = await loadCameraBackgroundMedia(backgroundImageSource);
        } catch (error) {
            console.warn('Camera background: unable to restore the saved image', error);
            mode = 'off';
        }
    }
    backgroundEffectSelect.value = mode;
    updateBackgroundControls();
}

async function storeCameraBackgroundFile(file) {
    try {
        await cameraBackgroundDB?.put(CAMERA_BG_CUSTOM_KEY, file);
    } catch (error) {
        console.warn('Camera background: unable to save the image in this browser', error);
    }
}

function loadCameraBackgroundImageElement(url) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error('Unable to load background image'));
        image.src = url;
    });
}

function createCameraBackgroundVideoElement(url) {
    const video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
    video.src = url;
    return video;
}

/**
 * Resolve a hidden, muted, looping <video> once its first frame is decoded. It stays paused:
 * the camera background effect plays it only while it shows it.
 */
function loadCameraBackgroundVideoElement(url, timeoutMs = 20000) {
    const video = createCameraBackgroundVideoElement(url);
    document.body.appendChild(video);
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => fail(new Error('Background video load timed out')), timeoutMs);
        const cleanup = () => {
            clearTimeout(timer);
            video.removeEventListener('loadeddata', onLoaded);
            video.removeEventListener('error', onError);
        };
        const onLoaded = () => {
            cleanup();
            video.pause();
            resolve(video);
        };
        const fail = (error) => {
            cleanup();
            releaseCameraBackgroundMedia(video);
            reject(error);
        };
        const onError = () => fail(new Error('Unable to load background video'));
        video.addEventListener('loadeddata', onLoaded);
        video.addEventListener('error', onError);
        // Some browsers (iOS) decode nothing until the video plays: muted playback needs no user gesture
        try {
            video.play()?.catch(() => {});
        } catch (error) {
            // loadeddata or the timeout settles the load
        }
    });
}

function loadCameraBackgroundMedia(source) {
    return source.video ? loadCameraBackgroundVideoElement(source.url) : loadCameraBackgroundImageElement(source.url);
}

// Free a background video nothing shows anymore
function releaseCameraBackgroundMedia(media) {
    if (media?.nodeName !== 'VIDEO' || media === backgroundImage) return;
    media.pause();
    media.removeAttribute('src');
    media.load();
    media.remove();
}

// Poster (JPEG data URL) of an uploaded video, shown as its tile: resolves null when it cannot be made
function createCameraBackgroundPoster(url, width = 320, timeoutMs = 10000) {
    return new Promise((resolve) => {
        const video = createCameraBackgroundVideoElement(url);
        video.loop = false;
        video.preload = 'metadata';
        const timer = setTimeout(() => done(null), timeoutMs);
        const done = (poster) => {
            clearTimeout(timer);
            video.removeAttribute('src');
            video.load();
            resolve(poster);
        };
        const capture = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = Math.max(1, Math.round((width * (video.videoHeight || 9)) / (video.videoWidth || 16)));
                canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
                done(canvas.toDataURL('image/jpeg', 0.75));
            } catch (error) {
                console.warn('Camera background: unable to make the video poster', error);
                done(null);
            }
        };
        video.addEventListener('error', () => done(null), { once: true });
        video.addEventListener(
            'loadeddata',
            () => {
                // The very first frame is often black: show one a bit into the video
                const time = Number.isFinite(video.duration) ? Math.min(1, video.duration / 4) : 0;
                if (time <= 0) return capture();
                video.addEventListener('seeked', capture, { once: true });
                video.currentTime = time;
            },
            { once: true }
        );
    });
}

// The uploaded background (one per browser): its URL, whether it is a video, and the video poster
function setCameraBackgroundCustom(url, isVideo) {
    if (backgroundCustomImageUrl && backgroundCustomImageUrl !== url) URL.revokeObjectURL(backgroundCustomImageUrl);
    backgroundCustomImageUrl = url;
    backgroundCustomIsVideo = !!isVideo;
    backgroundCustomPosterUrl = null;
    if (!isVideo) return;
    createCameraBackgroundPoster(url).then((poster) => {
        if (backgroundCustomImageUrl !== url) return;
        backgroundCustomPosterUrl = poster;
        updateBackgroundControls();
    });
}

/**
 * Load and apply a background image or video ({ type: 'preset' | 'custom', url, video? }).
 * Returns false (keeping the current background) if it cannot be decoded.
 */
async function selectCameraBackgroundImage(source) {
    if (backgroundEffectsBusy) return false;
    setBackgroundError();
    backgroundEffectsBusy = true;
    updateBackgroundControls();
    const previousImage = backgroundImage;
    try {
        let image;
        try {
            // Picking the playing video again keeps it
            const reuse =
                source.video && previousImage?.nodeName === 'VIDEO' && backgroundImageSource?.url === source.url;
            image = reuse ? previousImage : await loadCameraBackgroundMedia(source);
        } catch (error) {
            console.error('Unable to load background image', error);
            setBackgroundError(source.video ? 'Unable to load background video.' : 'Unable to load background image.');
            return false;
        }
        if (source.type === 'custom' && source.url !== backgroundCustomImageUrl) {
            setCameraBackgroundCustom(source.url, source.video);
        }
        backgroundImage = image;
        backgroundImageSource = { type: source.type, url: source.url };
        if (source.video) backgroundImageSource.video = true;
        backgroundEffectSelect.value = 'image';
        try {
            await applyCameraBackground();
        } catch (error) {
            console.error('Unable to change camera background', error);
            setBackgroundError('Unable to change camera background.');
        }
        releaseCameraBackgroundMedia(previousImage);
        saveCameraBackground('image');
        return true;
    } finally {
        backgroundEffectsBusy = false;
        updateBackgroundControls();
    }
}

async function useCameraBackgroundFile(file) {
    if (!file || backgroundEffectsBusy) return;
    setBackgroundError();
    const isVideo = isCameraBackgroundVideoFile(file);
    const isImage = ['image/png', 'image/jpeg', 'image/webp'].includes(file.type);
    if ((!isImage && !isVideo) || file.size > (isVideo ? 50 : 10) * 1024 * 1024) {
        setBackgroundError('Choose a PNG, JPEG or WebP image up to 10 MB, or an MP4 or WebM video up to 50 MB.');
        return;
    }
    const url = URL.createObjectURL(file);
    if (await selectCameraBackgroundImage({ type: 'custom', url, ...(isVideo && { video: true }) })) {
        await storeCameraBackgroundFile(file);
    } else {
        URL.revokeObjectURL(url);
    }
}

async function loadCameraBackgroundImage(event) {
    const input = event?.target === initBackgroundImageInput ? initBackgroundImageInput : backgroundImageInput;
    const [file] = input.files || [];
    // Reset so picking the same file again still fires "change".
    input.value = '';
    await useCameraBackgroundFile(file);
}

window.addEventListener('pagehide', () => cameraEffects?.stop());

/**
 * Detects whether the camera stream is front-facing ('user') or rear-facing ('environment').
 * Defaults to 'user' (front-facing) if detection fails (e.g., desktop cameras).
 * @param {MediaStream} stream - The video stream from `getUserMedia`.
 * @returns {string} 'user' (front) or 'environment' (rear).
 */
function detectCameraFacingMode(stream) {
    if (!stream || !stream.getVideoTracks().length) {
        console.warn("No video track found in the stream. Defaulting to 'user'.");
        return 'user';
    }
    const videoTrack = stream.getVideoTracks()[0];
    const settings = videoTrack.getSettings();
    const capabilities = videoTrack.getCapabilities?.() || {};
    // Priority: settings.facingMode (actual) → capabilities.facingMode (possible) → default 'user'
    const facingMode = settings.facingMode || capabilities.facingMode?.[0] || 'user';
    return facingMode === 'environment' ? 'environment' : 'user'; // Force valid output
}

/**
 * Change init camera by device id
 * @param {string} deviceId
 */
async function changeInitCamera(deviceId) {
    initVideoOffShow(false);
    // Show the loader spinner while switching camera
    const initVideoLoader = getId('initVideoLoader');
    if (initVideoLoader) initVideoLoader.style.display = '';

    // Stop media tracks to avoid issue on mobile (a pre-join screen share owns initStream: keep it)
    if (initStream && !isScreenStreaming) {
        await stopTracks(initStream);
    }
    if (localVideoMediaStream) {
        await stopVideoTracks(localVideoMediaStream);
    }

    // Get video constraints
    const videoConstraints = getVideoConstraints('default');
    videoConstraints['deviceId'] = { exact: deviceId };

    await navigator.mediaDevices
        .getUserMedia({ video: videoConstraints })
        .then(async (camStream) => {
            await updateInitLocalVideoMediaStream(camStream);
        })
        .catch(async (err) => {
            console.error('Error accessing init video device', err);
            console.warn('Fallback to default constraints');
            try {
                const camStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        deviceId: {
                            exact: deviceId, // Specify the exact device ID you want to access
                        },
                    },
                }); // Fallback to default constraints
                await updateInitLocalVideoMediaStream(camStream);
            } catch (fallbackErr) {
                console.error('Error accessing init video device with default constraints', fallbackErr);
                reloadBrowser(err);
            }
        });

    /**
     * Update Init/Local Video Stream
     * @param {MediaStream} camStream
     */
    async function updateInitLocalVideoMediaStream(camStream) {
        if (camStream) {
            // Detect camera
            camera = detectCameraFacingMode(camStream);
            console.log('Detect Camera facing mode', camera);
            camStream = await prepareCameraBackground(camStream);
            // Screen sharing started while the camera was still opening (slow on mobile): keep its preview
            if (!isScreenStreaming) {
                // We going to update init video stream
                initVideo.srcObject = camStream;
                // Hide the CSS loader overlay once camera stream is attached
                const initVideoLoader = getId('initVideoLoader');
                if (initVideoLoader) initVideoLoader.style.display = 'none';
                initStream = camStream;
                const initVideoTrack = getVideoTrack(initStream);
                if (initVideoTrack) {
                    console.log('Success attached init video stream', initVideoTrack.getSettings());
                }
            }
            // We going to update also the local video stream
            myVideo.srcObject = camStream;
            localVideoMediaStream = camStream;
            const localVideoTrack = getVideoTrack(localVideoMediaStream);
            if (localVideoTrack) {
                console.log('Success attached local video stream', localVideoTrack.getSettings());
            }
        }
    }

    /**
     * Something going wrong
     * @param {object} err
     */
    function reloadBrowser(err) {
        console.error('[Error] changeInitCamera', err);
        userLog('error', 'Error while swapping init camera' + err);
        initVideoSelect.selectedIndex = 0;
        videoSelect.selectedIndex = 0;
        refreshLsDevices();
        // Refresh page...
        setTimeout(function () {
            location.reload();
        }, 3000);
    }
}

/**
 * Change local camera by device id
 * @param {string} deviceId
 */
async function changeLocalCamera(deviceId) {
    // Show loading spinner while switching camera
    const myVideoWrap = getId('myVideoWrap');
    const spinner = myVideoWrap ? myVideoWrap.querySelector('.video-loading-spinner') : null;
    if (spinner) elemDisplay(spinner, true, 'flex');

    const previousTrack = cameraEffects?.cameraTrack || getVideoTrack(localVideoMediaStream);
    const previousDeviceId = previousTrack?.getSettings?.().deviceId;

    if (localVideoMediaStream) {
        await stopVideoTracks(localVideoMediaStream);
    }

    // Get video constraints
    const videoConstraints = getVideoConstraints(videoQualitySelect.value ? videoQualitySelect.value : 'default');
    videoConstraints['deviceId'] = { exact: deviceId };
    console.log('videoConstraints', videoConstraints);

    await navigator.mediaDevices
        .getUserMedia({ video: videoConstraints })
        .then(async (camStream) => {
            await updateLocalVideoMediaStream(camStream);
        })
        .catch(async (err) => {
            console.error('Error accessing local video device:', err);
            console.warn('Fallback to default constraints');
            try {
                const camStream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        deviceId: {
                            exact: deviceId, // Specify the exact device ID you want to access
                        },
                    },
                });
                await updateLocalVideoMediaStream(camStream);
            } catch (fallbackErr) {
                console.error('Error accessing init video device with default constraints', fallbackErr);
                printError(err);
                // Don't leave the user without a camera: go back to the previous one
                if (previousDeviceId && previousDeviceId !== deviceId) {
                    try {
                        const prevStream = await navigator.mediaDevices.getUserMedia({
                            video: { ...getVideoConstraints('default'), deviceId: { exact: previousDeviceId } },
                        });
                        await updateLocalVideoMediaStream(prevStream);
                        selectDeviceInSelects([videoSelect, initVideoSelect], previousDeviceId);
                        return;
                    } catch (restoreErr) {
                        console.error('[Error] unable to restore previous camera', restoreErr);
                    }
                }
                if (spinner) elemDisplay(spinner, false);
            }
        });

    /**
     * Update Local Video Media Stream
     * @param {MediaStream} camStream
     */
    async function updateLocalVideoMediaStream(camStream) {
        if (camStream) {
            camera = detectCameraFacingMode(camStream);
            console.log('Detect Camera facing mode', camera);
            camStream = await prepareCameraBackground(camStream);
            myVideo.srcObject = camStream;
            localVideoMediaStream = camStream;
            logStreamSettingsInfo('Success attached local video stream', camStream);
            await refreshMyStreamToPeers(camStream);
            setLocalMaxFps(videoMaxFrameRate);
        }
        if (spinner) elemDisplay(spinner, false);
    }

    /**
     * SOmething going wrong
     * @param {object} err
     */
    function printError(err) {
        console.error('[Error] changeLocalCamera', err);
        userLog('error', 'Error while swapping local camera ' + err);
    }
}

/**
 * Change local microphone by device id
 * @param {string} deviceId
 */
async function changeLocalMicrophone(deviceId) {
    // A muted mic released on iOS stays released: the selected device is captured on unmute
    if (isMicReleasedOnMute && !myAudioStatus) return;
    const request = ++microphoneRequest;
    // If noise suppression is active, localAudioMediaStream may be the processed stream.
    // Stop the RNNoise pipeline first and stop the *original* microphone tracks.
    const oldMicStream = noiseProcessor?.originalStream || noiseProcessor?.mediaStream || localAudioMediaStream;

    const previousDeviceId = getStreamDeviceId(oldMicStream);

    stopNoiseSuppressionPipeline();

    if (oldMicStream) {
        await stopAudioTracks(oldMicStream);
    }

    // Get audio constraints
    const audioConstraints = getAudioConstraints(deviceId);
    console.log('audioConstraints', audioConstraints);

    try {
        const micStream = await navigator.mediaDevices.getUserMedia(audioConstraints);
        await attachLocalMicrophone(micStream);
    } catch (err) {
        console.error('[Error] changeLocalMicrophone', err);
        userLog('error', 'Error while swapping local microphone' + err);
        // Don't leave the user without a microphone: go back to the previous one
        if (request !== microphoneRequest || !previousDeviceId || previousDeviceId === deviceId) return;
        try {
            const micStream = await navigator.mediaDevices.getUserMedia(getAudioConstraints(previousDeviceId));
            await attachLocalMicrophone(micStream);
            selectDeviceInSelects([audioInputSelect, initMicrophoneSelect], previousDeviceId);
        } catch (restoreErr) {
            console.error('[Error] unable to restore previous microphone', restoreErr);
        }
    }

    /**
     * Attach the new microphone stream and share it with the peers
     * @param {MediaStream} micStream
     */
    async function attachLocalMicrophone(micStream) {
        if (request !== microphoneRequest) {
            await stopAudioTracks(micStream);
            return;
        }
        micStream.getAudioTracks().forEach((track) => {
            track.enabled = myAudioStatus;
        });
        myAudio.srcObject = micStream;
        localAudioMediaStream = micStream;
        syncRecordingAudio();
        logStreamSettingsInfo('Success attached local microphone stream', micStream);
        getMicrophoneVolumeIndicator(micStream);

        if (isRNNoiseSupported && buttons.settings.customNoiseSuppression) {
            await enableNoiseSuppression();
        } else {
            await refreshMyStreamToPeers(micStream, true);
        }
    }
}

/**
 * Check peer audio and video &audio=1&video=1
 * 1/true = enabled / 0/false = disabled
 */
function checkPeerAudioVideo() {
    let audio = getQueryParam('audio');
    let video = getQueryParam('video');
    if (audio) {
        audio = audio.toLowerCase();
        let queryPeerAudio = useAudio && buttons.main.showAudioBtn ? audio === '1' || audio === 'true' : false;
        if (queryPeerAudio != null) handleAudio(audioBtn, false, queryPeerAudio);
        //elemDisplay(tabAudioBtn, queryPeerAudio);
        console.log('Direct join', { audio: queryPeerAudio });
    }
    if (video) {
        video = video.toLowerCase();
        let queryPeerVideo = useVideo && buttons.main.showVideoBtn ? video === '1' || video === 'true' : false;
        if (queryPeerVideo != null) handleVideo(videoBtn, false, queryPeerVideo);
        //elemDisplay(tabVideoBtn, queryPeerVideo);
        console.log('Direct join', { video: queryPeerVideo });
    }
}

/**
 * Initialize RNNoise suppression: check availability early and mark
 * the feature as unsupported when the processor class is missing or
 * the browser lacks AudioWorklet / WebAssembly.
 * Call once during startup, before any audio stream is created.
 */
async function initRNNoiseSuppression() {
    if (typeof RNNoiseProcessor === 'undefined') {
        console.warn('RNNoiseProcessor class is not available (script not loaded).');
        handleRNNoiseNotSupported();
        return;
    }

    if (!RNNoiseProcessor.isSupported()) {
        console.warn('RNNoise: AudioWorklet or WebAssembly not supported on this device, skipping.');
        handleRNNoiseNotSupported();
        return;
    }

    const supports48k = await RNNoiseProcessor.isSampleRateSupported();
    if (!supports48k) {
        console.warn('RNNoise: device does not support 48 kHz sample rate, skipping.');
        handleRNNoiseNotSupported();
        return;
    }

    // Tear down any leftover processor from a previous session / hot-reload.
    stopNoiseSuppressionPipeline();

    console.log('RNNoise suppression initialized — ready to activate.');
}

/**
 * Noise suppression not supported — hide the UI toggle and flag it.
 */
function handleRNNoiseNotSupported() {
    isRNNoiseSupported = false;
    // Uncheck the toggle so localStorage stays consistent
    if (switchNoiseSuppression) switchNoiseSuppression.checked = false;
    lsSettings.mic_noise_suppression = false;
    lS.setSettings(lsSettings);
    // Hide the custom noise suppression toggle in audio settings
    elemDisplay(noiseSuppressionBtn, false);
}

/**
 * Start the RNNoise audio processing pipeline and publish its output.
 * RNNoise suppresses only when selected by the user, otherwise it passes the audio through,
 * so later toggles are instant. Returns true on success, false on failure.
 */
async function enableNoiseSuppression() {
    const originalStream = noiseProcessor?.originalStream || localAudioMediaStream;
    stopNoiseSuppressionPipeline();
    const request = noiseSuppressionRequest;
    // A pending browser noise suppression switch may be re-capturing the raw microphone: let it settle
    await noiseSuppressionConstraints.catch(() => {});
    if (request !== noiseSuppressionRequest) return false;
    if (!originalStream || !originalStream.getAudioTracks().some((track) => track.readyState !== 'ended')) {
        console.warn('enableNoiseSuppression: no local audio stream available.');
        return false;
    }

    // Guard: processor class must exist and be supported
    if (typeof RNNoiseProcessor === 'undefined' || !RNNoiseProcessor.isSupported()) {
        console.warn('RNNoise: not available or not supported on this device, skipping.');
        const wasSelected = !!lsSettings.mic_noise_suppression;
        handleRNNoiseNotSupported();
        return fallbackNoiseSuppression(null, request, wasSelected);
    }

    let processor;
    try {
        processor = new RNNoiseProcessor();
        noiseProcessor = processor;
        processor.originalStream = originalStream;
        processor.onError = () => {
            fallbackNoiseSuppression(processor, request).catch((error) =>
                console.error('RNNoise fallback error:', error)
            );
        };
        await setMicrophoneNoiseSuppression(!isRNNoiseSuppressionSelected(), () => request === noiseSuppressionRequest);
        if (request !== noiseSuppressionRequest || noiseProcessor !== processor) return false;

        const processedStream = await processor.startProcessing(originalStream);
        if (request !== noiseSuppressionRequest || noiseProcessor !== processor) {
            processor.stopProcessing();
            return false;
        }

        if (!processedStream || processedStream.getAudioTracks().length === 0) {
            console.warn('Noise suppression returned no usable stream, falling back to raw mic.');
            return fallbackNoiseSuppression(processor, request);
        }

        processedStream.getAudioTracks().forEach((track) => {
            track.enabled = myAudioStatus;
        });
        originalStream.getAudioTracks().forEach((track) => {
            track.enabled = true;
        });
        processor.processedStream = processedStream;
        processor.setNoiseSuppression(isRNNoiseSuppressionSelected());
        localAudioMediaStream = processedStream;
        await refreshMyStreamToPeers(processedStream, true, () => request === noiseSuppressionRequest);
        if (request !== noiseSuppressionRequest || noiseProcessor !== processor) return false;
        logNoiseSuppressionState();
        return true;
    } catch (err) {
        console.error('enableNoiseSuppression error:', err);
        return fallbackNoiseSuppression(processor || null, request);
    }
}

/**
 * True when RNNoise is available and selected by the user.
 */
function isRNNoiseSuppressionSelected() {
    return !!(buttons.settings.customNoiseSuppression && isRNNoiseSupported && lsSettings.mic_noise_suppression);
}

/**
 * Raw microphone stream (before RNNoise).
 */
function getRawMicrophoneStream() {
    return noiseProcessor?.originalStream || localAudioMediaStream;
}

/**
 * True while a local microphone is captured, including while it is muted or being re-captured.
 */
function hasLocalMicrophone() {
    return !!(useAudio && getRawMicrophoneStream()?.getAudioTracks?.().length);
}

/**
 * Live raw microphone track (before RNNoise), so other consumers never need to open the device a second time.
 */
function getMicrophoneInputTrack() {
    const track = getRawMicrophoneStream()?.getAudioTracks?.()[0];
    return track?.readyState === 'live' ? track : null;
}

/**
 * Log the effective RNNoise and browser (native) noise suppression state.
 */
function logNoiseSuppressionState() {
    console.log('Noise suppression state', {
        rnnoise: !!noiseProcessor?.noiseSuppressionEnabled,
        native: getRawMicrophoneStream()?.getAudioTracks?.()[0]?.getSettings?.().noiseSuppression ?? 'not reported',
    });
}

/**
 * RNNoise and browser noise suppression are mutually exclusive on the raw microphone track:
 * native suppression is turned off while RNNoise runs, and back on when RNNoise is switched off.
 * Updates are chained so rapid toggles always settle on the latest state.
 * Resolves true when the raw microphone reports the wanted native suppression state.
 */
function setMicrophoneNoiseSuppression(enabled, isCurrent) {
    const operation = noiseSuppressionConstraints
        .catch(() => {})
        .then(async () => {
            if (!isCurrent()) return false;
            const stream = getRawMicrophoneStream();
            const track = stream?.getAudioTracks?.()[0];
            if (!track || track.readyState === 'ended' || typeof track.applyConstraints !== 'function') return false;
            if (track.getSettings?.().noiseSuppression === enabled) return true;
            const supported = track.getCapabilities?.().noiseSuppression;
            if (Array.isArray(supported) && !supported.includes(enabled)) {
                console.warn('Browser noise suppression cannot be changed on this device', { enabled, supported });
                return false;
            }
            try {
                await track.applyConstraints({ ...track.getConstraints?.(), noiseSuppression: enabled });
            } catch (err) {
                console.warn('Browser noise suppression could not be updated live:', err);
            }
            const applied = track.getSettings?.().noiseSuppression;
            if (applied === enabled) return true;
            if (applied === undefined || !isCurrent()) return false;
            // Chromium ignores audio processing changes via applyConstraints (crbug.com/390804131): re-capture the mic
            return recaptureMicrophoneNoiseSuppression(stream, track, enabled);
        });
    noiseSuppressionConstraints = operation;
    return operation;
}

/**
 * Re-capture the raw microphone with the wanted browser noise suppression and
 * swap the new track into the existing stream(s) in place.
 * Resolves true when the new track reports the wanted state.
 */
async function recaptureMicrophoneNoiseSuppression(stream, track, enabled) {
    const request = microphoneRequest;
    const deviceId = track.getSettings?.().deviceId;
    const getMic = (id) => {
        const { audio } = getAudioConstraints(id);
        return navigator.mediaDevices.getUserMedia({ audio: { ...audio, noiseSuppression: enabled } });
    };
    // Chromium hands back the already open source (and its processing) while the old track is live: release it first
    track.stop();
    let newStream;
    try {
        newStream = await getMic(deviceId);
    } catch (err) {
        console.warn('Microphone re-capture failed, retrying without device id:', err);
        try {
            newStream = await getMic();
        } catch (retryErr) {
            console.warn('Browser noise suppression could not be updated:', retryErr);
            return false;
        }
    }
    const newTrack = newStream?.getAudioTracks?.()[0];
    // Drop it if the microphone was replaced meanwhile
    if (!newTrack || request !== microphoneRequest || stream.getAudioTracks()[0] !== track) {
        newStream?.getTracks?.().forEach((t) => t.stop());
        return false;
    }
    newTrack.enabled = track.enabled;
    for (const holder of new Set([stream, localAudioMediaStream])) {
        if (holder?.getAudioTracks?.()[0] !== track) continue;
        holder.removeTrack(track);
        holder.addTrack(newTrack);
    }
    // A running RNNoise worklet is still bound to the old track: feed it the new one
    if (noiseProcessor?.isProcessing && noiseProcessor.originalStream === stream) noiseProcessor.replaceInput(stream);
    getMicrophoneVolumeIndicator(stream);
    syncRecordingAudio();
    logStreamSettingsInfo('Re-captured microphone to switch browser noise suppression', stream);
    const applied = newTrack.getSettings?.().noiseSuppression;
    if (applied !== undefined && applied !== enabled) {
        console.warn('Browser noise suppression did not change', { wanted: enabled, applied });
    }
    return applied === enabled;
}

async function fallbackNoiseSuppression(processor, request, wasSelected = !!lsSettings.mic_noise_suppression) {
    if (request !== noiseSuppressionRequest || noiseProcessor !== processor) return false;
    stopNoiseSuppressionPipeline();
    const fallbackRequest = noiseSuppressionRequest;
    const isCurrent = () => fallbackRequest === noiseSuppressionRequest;
    const stream = localAudioMediaStream;
    lsSettings.mic_noise_suppression = false;
    lS.setSettings(lsSettings);
    syncNoiseSuppressionUI();
    let nativeSuppressionEnabled = false;
    try {
        nativeSuppressionEnabled = await setMicrophoneNoiseSuppression(true, isCurrent);
    } catch (error) {
        console.warn('Native noise suppression fallback failed:', error);
    }
    if (!isCurrent() || stream !== localAudioMediaStream) return false;
    // The raw mic track may have been re-captured to switch browser noise suppression on
    const track = stream?.getAudioTracks()[0];
    if (track) track.enabled = myAudioStatus;
    await refreshMyStreamToPeers(stream, true, isCurrent);
    if (fallbackRequest !== noiseSuppressionRequest) return false;
    logNoiseSuppressionState();
    // The pipeline also runs (bypassed) when the user has RNNoise off: only warn if they asked for it
    if (!wasSelected) return false;
    toastMessage(
        'warning',
        nativeSuppressionEnabled
            ? 'Noise suppression is not supported on this device. Using default WebRTC noise suppression instead.'
            : 'Noise suppression could not be enabled. Using the microphone without noise suppression.'
    );
    return false;
}

/**
 * Disable RNNoise audio processing for noise suppression
 */
async function disableNoiseSuppression(restoreOriginalStream = true) {
    stopNoiseSuppressionPipeline();
    const request = noiseSuppressionRequest;
    if (restoreOriginalStream) {
        const isCurrent = () => request === noiseSuppressionRequest;
        // RNNoise is off: switch the browser noise suppression back on for the raw microphone
        await setMicrophoneNoiseSuppression(!isRNNoiseSuppressionSelected(), isCurrent);
        if (!isCurrent()) return;
        await refreshMyStreamToPeers(localAudioMediaStream, true, isCurrent);
        if (isCurrent()) logNoiseSuppressionState();
    }
}

/**
 * Stop RNNoise audio processing pipeline and release all references.
 */
function stopNoiseSuppressionPipeline() {
    noiseSuppressionRequest++;
    if (!noiseProcessor) return;
    const processor = noiseProcessor;
    noiseProcessor = null;
    const originalStream = processor.originalStream || processor.mediaStream;
    if (
        originalStream &&
        (localAudioMediaStream === processor.processedStream || localAudioMediaStream === originalStream)
    ) {
        localAudioMediaStream = originalStream;
        originalStream.getAudioTracks().forEach((track) => {
            track.enabled = myAudioStatus;
        });
    }
    try {
        processor.stopProcessing();
    } catch (err) {
        console.warn('stopNoiseSuppressionPipeline: cleanup error ignored', err);
    }
    // Drop the reference to the original mic stream so it can be GC'd.
    processor.originalStream = null;
}

/**
 * Restart noise suppression (e.g. after changing mic)
 */
async function restartNoiseSuppression() {
    if (!lsSettings.mic_noise_suppression) return;
    // Do not restore the old microphone stream when restarting.
    await disableNoiseSuppression(false);
    await enableNoiseSuppression();
}

/**
 * Switch a running RNNoise pipeline on/off without rebuilding it: the worklet just bypasses,
 * so peers keep the same processed track. Browser noise suppression follows in the background.
 */
function switchRNNoiseSuppression(processor, enabled) {
    processor.setNoiseSuppression(enabled);
    const request = ++noiseSuppressionSwitchRequest;
    const isCurrent = () => request === noiseSuppressionSwitchRequest && noiseProcessor === processor;
    return setMicrophoneNoiseSuppression(!enabled, isCurrent)
        .then(() => {
            if (isCurrent()) logNoiseSuppressionState();
        })
        .catch((err) => console.warn('Browser noise suppression sync failed:', err));
}

/**
 * Apply the noise suppression state and keep all UI toggles in sync.
 * Shared by the audio settings switch and the audio dropdown menu switch.
 * Returns the final effective state.
 */
async function applyNoiseSuppression(enabled) {
    if (!buttons.settings.customNoiseSuppression) return false;

    if (noiseProcessor?.isProcessing && noiseProcessor.processedStream) {
        lsSettings.mic_noise_suppression = enabled;
        lS.setSettings(lsSettings);
        switchRNNoiseSuppression(noiseProcessor, enabled);
        userLog(
            'switch',
            enabled ? 'Noise suppression enabled' : 'Noise suppression disabled',
            undefined,
            undefined,
            enabled
        );
        syncNoiseSuppressionUI();
        return enabled;
    }

    if (enabled) {
        lsSettings.mic_noise_suppression = true;
        lS.setSettings(lsSettings);

        const operation = enableNoiseSuppression();
        const request = noiseSuppressionRequest;
        const ok = await operation;
        if (request !== noiseSuppressionRequest) return lsSettings.mic_noise_suppression;
        if (!ok) {
            lsSettings.mic_noise_suppression = false;
            lS.setSettings(lsSettings);
        } else {
            userLog('switch', 'Noise suppression enabled', undefined, undefined, true);
        }
    } else {
        lsSettings.mic_noise_suppression = false;
        lS.setSettings(lsSettings);
        const operation = disableNoiseSuppression(true);
        const request = noiseSuppressionRequest;
        await operation;
        if (request !== noiseSuppressionRequest) return lsSettings.mic_noise_suppression;
        userLog('switch', 'Noise suppression disabled', undefined, undefined, false);
    }

    syncNoiseSuppressionUI();
    return lsSettings.mic_noise_suppression;
}

/**
 * Presenter: enable or disable noise suppression for everyone except yourself.
 * @param {boolean} enabled
 */
function setNoiseSuppressionForAllPeers(enabled) {
    if (!buttons.settings.customNoiseSuppression) return;
    if (!thereArePeerConnections()) {
        return toastMessage('info', 'No participants detected');
    }
    emitPeersAction(enabled ? 'noiseSuppressionOn' : 'noiseSuppressionOff');
    userLog('toast', enabled ? 'Noise suppression enabled for everyone' : 'Noise suppression disabled for everyone');
}

/**
 * Apply a noise suppression change requested by the presenter.
 * @param {boolean} enabled
 */
async function handleNoiseSuppressionRequest(enabled) {
    if (!buttons.settings.customNoiseSuppression || !isRNNoiseSupported) return;
    if (!!lsSettings.mic_noise_suppression === enabled) return;
    await applyNoiseSuppression(enabled);
    userLog(
        'toast',
        enabled ? 'The presenter enabled noise suppression for you' : 'The presenter disabled noise suppression for you'
    );
}

/**
 * Reflect the current noise suppression state on every UI toggle.
 */
function syncNoiseSuppressionUI() {
    const state = !!lsSettings.mic_noise_suppression;
    if (switchNoiseSuppression) switchNoiseSuppression.checked = state;
    const menuToggle = getId('audioMenuNoiseSuppression');
    if (menuToggle) menuToggle.checked = state;
}

/**
 * Room and Peer name are ok Join Channel
 */
async function whoAreYouJoin() {
    myVideoPeerName.innerText = myPeerName + ' (me)';
    setPeerAvatarImgName('myVideoAvatarImage', myPeerName, myPeerAvatar);
    setPeerAvatarImgName('myProfileAvatar', myPeerName, myPeerAvatar);
    setPeerChatAvatarImgName('right', myPeerName, myPeerAvatar);
    joinToChannel();
    handleHideMe(isHideMeActive);
    loadGeo();

    // Load screen media if needed
    await loadScreenMedia();

    // Refresh camera if screen streaming
    if (isScreenStreaming && useVideo) {
        await changeLocalCamera(videoSelect.value);
    }
    if (useAudio && localAudioMediaStream) {
        getMicrophoneVolumeIndicator(localAudioMediaStream);
    }
    if (typeof syncGestureHandRaise === 'function') {
        syncGestureHandRaise();
    }
}

/**
 * Short-lived token proving the HTTP room creation policy (e.g. OIDC) allows this user to open the room
 * @param {string} room_id
 * @returns {Promise<string|null>} token or null
 */
async function getCreateRoomToken(room_id) {
    try {
        const response = await fetch(`/createRoomToken?room=${encodeURIComponent(room_id)}`, {
            credentials: 'same-origin',
        });
        if (!response.ok) return null;
        const data = await response.json();
        return data?.token || null;
    } catch (err) {
        console.warn('Create room token not available', err);
        return null;
    }
}

/**
 * Short-lived token proving the OIDC session is a configured presenter (PRESENTERS), null otherwise
 * @param {string} room_id
 * @returns {Promise<string|null>} token or null
 */
async function getOidcPresenterToken(room_id) {
    try {
        const response = await fetch(`/oidcPresenterToken?room=${encodeURIComponent(room_id)}`, {
            credentials: 'same-origin',
        });
        if (!response.ok) return null;
        const data = await response.json();
        return data?.token || null;
    } catch (err) {
        console.warn('OIDC presenter token not available', err);
        return null;
    }
}

/**
 * join to channel and send some peer info
 */
async function joinToChannel() {
    console.log('12. join to channel', roomId);
    await loadOidcIdentity();
    const [createRoomToken, oidcPresenterToken] = await Promise.all([
        getCreateRoomToken(roomId),
        getOidcPresenterToken(roomId),
    ]);
    sendToServer('join', {
        join_data_time: getDataTimeString(),
        channel: roomId,
        channel_password: thisRoomPassword,
        peer_info: peerInfo,
        peer_uuid: myPeerUUID,
        peer_name: myPeerName,
        peer_avatar: myPeerAvatar,
        peer_token: myToken,
        create_room_token: createRoomToken,
        identity_token: oidcIdentity.token,
        oidc_presenter_token: oidcPresenterToken,
        peer_video: useVideo,
        peer_audio: useAudio,
        peer_video_status: myVideoStatus,
        peer_audio_status: myAudioStatus,
        peer_screen_status: myScreenStatus,
        peer_hand_status: myHandStatus,
        peer_rec_status: isStreamRecording,
        peer_privacy_status: isVideoPrivacyActive,
        userAgent: userAgent,
        // Room-wide time limit request, applied by the server only for presenters
        ...(roomSessionDuration !== 'unlimited' && { room_duration: roomSessionDuration }),
        // Proof that the server moved me to this (breakout or main) room
        breakout_token: getBreakoutTicket(),
    });
    handleBodyOnMouseMove(); // show/hide bottomButtons ...
    makeRoomPopupQR();
}

/**
 * When we join a group, our signaling server will send out 'addPeer' events to each pair of users in the group (creating a fully-connected graph of users,
 * ie if there are 6 people in the channel you will connect directly to the other 5, so there will be a total of 15 connections in the network).
 * @param {object} config data
 */
async function handleAddPeer(config) {
    //console.log("addPeer", JSON.stringify(config));

    const { peer_id, should_create_offer, iceServers, peers } = config;

    const peer_name = peers[peer_id]['peer_name'];
    const peer_video = peers[peer_id]['peer_video'];
    const peer_video_status = peers[peer_id]['peer_video_status'];
    const peer_screen_status = peers[peer_id]['peer_screen_status'];

    if (peer_id in peerConnections) {
        // This could happen if the user joins multiple channels where the other peer is also in.
        console.log('Already connected to peer', peer_id);
        return;
    }

    // Re-broadcast current profile to ensure late joiners receive latest avatar/name.
    // This uses the existing peerName signaling path.
    emitMyPeerProfile();

    console.log('iceServers', iceServers[0]);

    // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection
    const peerConnection = new RTCPeerConnection({ iceServers: iceServers });
    peerConnections[peer_id] = peerConnection;
    // New senders get their encodings once negotiated: apply this viewer's video wishes then
    peerConnection.addEventListener('signalingstatechange', () => {
        if (peerConnection.signalingState === 'stable') applyPeerVideoView(peer_id);
    });

    allPeers = peers;
    // Ensure extras object exists for every peer to avoid undefined checks later
    try {
        for (const id in allPeers) {
            if (!allPeers[id]) continue;
            if (!allPeers[id].extras) allPeers[id].extras = {};
        }
    } catch (e) {
        console.warn('[INIT EXTRAS] failed to normalize peers extras', e);
    }

    console.log('[RTCPeerConnection] - PEER_ID', peer_id); // the connected peer_id
    console.log('[RTCPeerConnection] - PEER-CONNECTIONS', peerConnections); // all peers connections in the room expect myself
    console.log('[RTCPeerConnection] - PEERS', peers); // all peers in the room

    // As P2P check who I am connected with
    let connectedPeersName = [];
    for (const id in peerConnections) {
        // A connection left behind for a peer no longer in the room must not abort the join
        if (peers[id]) connectedPeersName.push(peers[id]['peer_name']);
    }
    console.log('[RTCPeerConnection] - CONNECTED TO PEERS', JSON.stringify(connectedPeersName));
    // userLog('info', 'Connected to: ' + JSON.stringify(connectedPeersName));

    await handlePeersConnectionStatus(peer_id);
    await msgerAddPeers(peers);
    await handleOnIceCandidate(peer_id);
    await handleRTCDataChannels(peer_id);
    await handleOnTrack(peer_id, peers);

    if ((!peer_video_status || !peer_screen_status) && !needToCreateOfferByPeer[peer_id]) {
        needToCreateOfferByPeer[peer_id] = true;
    }
    if (should_create_offer) {
        await handleRtcOffer(peer_id);
        console.log('[RTCPeerConnection] - SHOULD CREATE OFFER', {
            peer_id: peer_id,
            peer_name: peer_name,
            role: 'offerer',
        });
    }

    // Add tracks (this will trigger onnegotiationneeded if needed)
    await handleAddTracks(peer_id);

    // Create camera tile for peer without camera to show their avatar or has screen sharing on but camera off
    if (!peer_video || (peer_screen_status && !peer_video_status)) {
        await loadRemoteMediaStream(new MediaStream(), peers, peer_id, 'video');
    }

    await wbUpdate();
    playSound('addPeer');

    // Screen reader announcement for peer joined
    screenReaderAccessibility.announceMessage(`${peer_name} joined the room`);
}

/**
 * Broadcast my current profile (name + avatar) to room peers
 */
function emitMyPeerProfile() {
    sendToServer('peerName', {
        room_id: roomId,
        peer_name_old: myPeerName,
        peer_name_new: myPeerName,
        peer_avatar: myPeerAvatar,
    });
}

/**
 * Handle peers connection state
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/connectionstatechange_event
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/connectionState
 * @param {string} peer_id socket.id
 */
async function handlePeersConnectionStatus(peer_id) {
    peerConnections[peer_id].onconnectionstatechange = function (event) {
        const connectionStatus = event.currentTarget.connectionState;
        const signalingState = event.currentTarget.signalingState;
        const peerName = allPeers[peer_id]['peer_name'];
        console.log('[RTCPeerConnection] - CONNECTION', {
            peer_id: peer_id,
            peer_name: peerName,
            connectionStatus: connectionStatus,
            signalingState: signalingState,
        });
        updateConnectivityStatus();
    };
}

/**
 * Handle ICE candidate
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/onicecandidate
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/icecandidateerror_event
 * @param {string} peer_id socket.id
 */
async function handleOnIceCandidate(peer_id) {
    peerConnections[peer_id].onicecandidate = (event) => {
        if (!event.candidate || !event.candidate.candidate) return;

        const { candidate, sdpMLineIndex } = event.candidate;

        //console.log('[ICE-CANDIDATE] ---->', { type, address, candidate });

        sendToServer('relayICE', {
            peer_id,
            ice_candidate: {
                sdpMLineIndex,
                candidate,
            },
        });

        // Fallback IP until the path in use is known: the client's own address, never the TURN server's relay address
        const candidateInfo = parseIceCandidate(event.candidate);
        const displayAddress = getIceCandidateDisplayAddress(candidateInfo);
        if (displayAddress && isIPv4DisplayAddress(displayAddress) && !networkGatheredIPv4[candidateInfo.type]) {
            networkGatheredIPv4[candidateInfo.type] = displayAddress;
        }
        if (displayAddress && displayAddress.priority >= networkGatheredIP.priority) {
            networkGatheredIP = displayAddress;
            if (!networkActiveIP) networkIP.innerText = displayAddress.address;
        }
    };

    // handle ICE candidate errors
    peerConnections[peer_id].onicecandidateerror = (event) => {
        const { url, errorText } = event;

        // Gathering errors from one server/interface (e.g. unreachable IPv6) don't break the path in use,
        // which is what Settings > Connectivity shows (see updateConnectivityStatus).
        console.warn('[ICE candidate] error', { url, error: errorText });

        //msgPopup('warning', `${url}: ${errorText}`, 'top-end', 6000);
    };
}

/**
 * Parse an RTCIceCandidate, falling back to the SDP candidate string when fields are missing
 * candidate:<foundation> <component> <protocol> <priority> <address> <port> typ <type> [raddr <addr> rport <port>]
 * @param {RTCIceCandidate|object} iceCandidate
 * @returns {{type: string, address: string, relatedAddress: string}}
 */
function parseIceCandidate(iceCandidate) {
    const tokens = (iceCandidate?.candidate || '').trim().split(/\s+/);
    const typIndex = tokens.indexOf('typ');
    const raddrIndex = tokens.indexOf('raddr');
    return {
        type: iceCandidate?.type || (typIndex !== -1 ? tokens[typIndex + 1] : '') || '',
        address: iceCandidate?.address || tokens[4] || '',
        relatedAddress: iceCandidate?.relatedAddress || (raddrIndex !== -1 ? tokens[raddrIndex + 1] : '') || '',
    };
}

/**
 * Pick the client's own address from an ICE candidate. Any IPv4 address outranks any IPv6 address;
 * within the same family: srflx address (public IP seen by STUN) > relay raddr (public IP seen by TURN) > host address.
 * The relay candidate's own address belongs to the TURN server, so it is never used.
 * @param {{type: string, address: string, relatedAddress: string}} info
 * @returns {{address: string, priority: number}|null}
 */
function getIceCandidateDisplayAddress({ type, address, relatedAddress }) {
    const normalize = (addr) => (addr || '').replace(/^\[|\]$/g, '');
    const isUsable = (addr) => !!addr && !addr.endsWith('.local') && addr !== '0.0.0.0' && addr !== '::';
    const typeRank = { srflx: 3, relay: 2, host: 1 }[type];
    if (!typeRank) return null;
    const candidateAddress = normalize(type === 'relay' ? relatedAddress : address);
    if (!isUsable(candidateAddress)) return null;
    const isIPv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(candidateAddress);
    return { address: candidateAddress, priority: typeRank + (isIPv4 ? 3 : 0) };
}

/**
 * @param {{address: string, priority: number}} displayAddress result of getIceCandidateDisplayAddress
 * @returns {boolean} true for IPv4 (getIceCandidateDisplayAddress ranks every IPv4 above 3)
 */
function isIPv4DisplayAddress(displayAddress) {
    return displayAddress.priority > 3;
}

/**
 * Find the ICE candidate pair a peer connection is currently using
 * @param {RTCStatsReport} stats from RTCPeerConnection.getStats()
 * @returns {{local: object, remote: object}|null} local and remote candidate stats
 */
function getSelectedCandidatePair(stats) {
    let pair = null;
    stats.forEach((report) => {
        if (!pair && report.type === 'transport' && report.selectedCandidatePairId) {
            pair = stats.get(report.selectedCandidatePairId) || null;
        }
    });
    // Firefox has no transport stats: it flags the pair itself
    if (!pair) {
        stats.forEach((report) => {
            if (
                !pair &&
                report.type === 'candidate-pair' &&
                (report.selected || (report.nominated && report.state === 'succeeded'))
            ) {
                pair = report;
            }
        });
    }
    const local = pair && stats.get(pair.localCandidateId);
    const remote = pair && stats.get(pair.remoteCandidateId);
    return local && remote ? { local, remote } : null;
}

/**
 * Classify the route of a selected candidate pair: 'relay' (TURN) if either side is relayed, 'srflx' (STUN)
 * if NAT traversal was needed, otherwise 'host' (direct). A remote prflx alone stays 'host': that is also how a
 * remote host candidate shows up before its mDNS name is resolved.
 * @param {object} local local candidate stats
 * @param {object} remote remote candidate stats
 * @returns {'host'|'srflx'|'relay'}
 */
function getIcePathType(local, remote) {
    const localType = local?.candidateType;
    const remoteType = remote?.candidateType;
    if (localType === 'relay' || remoteType === 'relay') return 'relay';
    if (localType === 'srflx' || localType === 'prflx' || remoteType === 'srflx') return 'srflx';
    return 'host';
}

/**
 * Settings > Connectivity: green only for the ICE path(s) the connected peers are actually using
 */
async function updateConnectivityStatus() {
    const seq = ++connectivityStatusSeq;
    const activePaths = new Set();
    let activeIP = null;

    await Promise.all(
        Object.values(peerConnections).map(async (peerConnection) => {
            if (peerConnection.connectionState !== 'connected') return;
            try {
                const pair = getSelectedCandidatePair(await peerConnection.getStats());
                if (!pair) return;
                activePaths.add(getIcePathType(pair.local, pair.remote));
                const localType = pair.local.candidateType;
                let ip = getIceCandidateDisplayAddress({
                    type: localType,
                    address: pair.local.address || pair.local.ip,
                    relatedAddress: pair.local.relatedAddress,
                });
                // Prefer IPv4: if the path runs over IPv6, show this device's IPv4 address of the same kind
                if ((!ip || !isIPv4DisplayAddress(ip)) && networkGatheredIPv4[localType]) {
                    ip = networkGatheredIPv4[localType];
                }
                if (ip && (!activeIP || ip.priority > activeIP.priority)) activeIP = ip;
            } catch (err) {
                console.warn('[Connectivity] getStats failed', err);
            }
        })
    );

    if (seq !== connectivityStatusSeq) return;

    networkHost.innerText = activePaths.has('host') ? '🟢' : '🔴';
    networkStun.innerText = activePaths.has('srflx') ? '🟢' : '🔴';
    networkTurn.innerText = activePaths.has('relay') ? '🟢' : '🔴';
    networkActiveIP = activeIP ? activeIP.address : '';
    networkIP.innerText = networkActiveIP || networkGatheredIP.address;
}

/**
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/ontrack
 * @param {string} peer_id socket.id
 * @param {object} peers all peers info connected to the same room
 */
async function handleOnTrack(peer_id, peers) {
    peerConnections[peer_id].ontrack = (event) => {
        if (!event.streams?.[0]) {
            console.warn('[ON TRACK] No streams found', event);
            return;
        }

        const kind = event.track?.kind;
        if (!kind) {
            console.warn('[ON TRACK] Unable to determine track kind', event);
            return;
        }

        const peerInfo = allPeers?.[peer_id] || peers?.[peer_id] || {};
        const peer_name = peerInfo.peer_name || 'Unknown';
        const inbound = event.streams[0];

        // Helper to load or attach stream
        const handleStream = (elementId, streamType) => {
            const element = getId(`${peer_id}___${elementId}`);

            if (!element) {
                // Tile doesn't exist yet — create everything
                loadRemoteMediaStream(inbound, allPeers || peers, peer_id, streamType);
            } else {
                // Tile already exists (e.g. peer joined with camera off) — just attach the new stream
                attachMediaStream(element, inbound);
                elemDisplay(element, true, 'block');
                // Safari requires an explicit play() after srcObject is reassigned
                element.play().catch(() => {});
            }
        };

        if (kind === 'audio') {
            if (isRemoteScreenAudio(peer_id, peerInfo, inbound)) {
                loadRemoteScreenAudio(inbound, peer_id, peer_name);
                return;
            }

            const audioElement = getId(`${peer_id}___audio`);

            if (audioElement) {
                attachMediaStream(audioElement, inbound);
                audioElement._peerName = peer_name;
                // Always call play() — srcObject was just assigned so the old check (!srcObject) was always false
                playRemoteAudio(audioElement);
            } else {
                loadRemoteMediaStream(inbound, allPeers || peers, peer_id, 'audio');
            }
            return;
        }

        // Video or screen track
        if (kind === 'video') {
            // Determine if the incoming video track is a screen share or camera.
            const extras = peerInfo.extras || {};
            const label = event.track.label || '';
            const settings = event?.track?.getSettings() || {};

            const isDisplayCapture =
                !!settings.displaySurface || settings.mediaSource === 'screen' || settings.displaySurface === 'monitor';

            const isScreenByExtras =
                extras.screen_track_id === event.track.id || extras.screen_stream_id === inbound.id;

            const isScreenByLabel = /screen|window|monitor|display/i.test(label);

            const isScreenByStatus = peerInfo.peer_screen_status && !peerInfo.peer_video_status;

            const isScreen = isDisplayCapture || isScreenByExtras || isScreenByLabel || isScreenByStatus;

            handleStream(isScreen ? 'screen' : 'video', isScreen ? 'screen' : 'video');
        }
    };
}

/**
 * Add my localVideoMediaStream, localScreenMediaStream and localAudioMediaStream Tracks to connected peer
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/addTrack
 * @param {string} peer_id socket.id
 */
async function handleAddTracks(peer_id) {
    const pc = peerConnections[peer_id];
    const peer_name = allPeers[peer_id]['peer_name'];

    const videoTrack = getVideoTrack(localVideoMediaStream);
    const screenTrack = getVideoTrack(localScreenMediaStream);
    // The shared screen audio gets its own sender: peers control its volume apart from the mic
    const screenAudioTrack =
        isScreenStreaming && hasAudioTrack(localScreenMediaStream) ? getAudioTrack(localScreenMediaStream) : null;
    const audioTrack = getAudioTrack(localAudioMediaStream);
    const audioStream = localAudioMediaStream;

    console.log('handleAddTracks', {
        videoTrack: videoTrack,
        screenTrack: screenTrack,
        screenAudioTrack: screenAudioTrack,
        audioTrack: audioTrack,
    });

    if (videoTrack) {
        console.log('[ADD VIDEO TRACK] to Peer Name [' + peer_name + ']');
        await pc.addTrack(videoTrack, localVideoMediaStream);
    }

    if (screenTrack) {
        console.log('[ADD SCREEN TRACK] to Peer Name [' + peer_name + ']');
        await pc.addTrack(screenTrack, localScreenMediaStream);
    }

    if (audioTrack && audioStream) {
        console.log('[ADD AUDIO TRACK] to Peer Name [' + peer_name + ']');
        await pc.addTrack(audioTrack, audioStream);
    }

    if (screenAudioTrack) {
        console.log('[ADD SCREEN AUDIO TRACK] to Peer Name [' + peer_name + ']');
        pc._screenAudioSender = pc.addTrack(screenAudioTrack, localScreenMediaStream);
    }
}

/**
 * Secure RTC Data Channel
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/createDataChannel
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/ondatachannel
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCDataChannel/onmessage
 * @param {string} peer_id socket.id
 */
async function handleRTCDataChannels(peer_id) {
    peerConnections[peer_id].ondatachannel = (event) => {
        console.log('handleRTCDataChannels ' + peer_id, event);
        event.channel.onmessage = (msg) => {
            switch (event.channel.label) {
                case 'mirotalk_chat_channel':
                    try {
                        const dataMessage = JSON.parse(msg.data);
                        switch (dataMessage.type) {
                            case 'chat':
                                handleDataChannelChat(dataMessage, peer_id);
                                break;
                            case 'chatReaction':
                                handleDataChannelChatReaction(dataMessage, peer_id);
                                break;
                            case 'chatDelete':
                                handleDataChannelChatDelete(dataMessage, peer_id);
                                break;
                            case 'chatEdit':
                                handleDataChannelChatEdit(dataMessage, peer_id);
                                break;
                            case 'speech':
                                handleDataChannelSpeechTranscript(dataMessage, peer_id);
                                break;
                            case 'micVolume':
                                // The volume belongs to the data channel owner, never to a client supplied peer_id
                                handlePeerVolume({ ...dataMessage, peer_id });
                                break;
                            case 'videoView':
                                // How the channel owner shows my video: never a client supplied peer_id either
                                handleVideoView(peer_id, dataMessage);
                                break;
                            case 'editor':
                                roomEditor?.handleMessage(peer_id, dataMessage);
                                break;
                            default:
                                break;
                        }
                    } catch (err) {
                        console.error('mirotalk_chat_channel', err);
                    }
                    break;
                case 'mirotalk_file_sharing_channel':
                    try {
                        const dataFile = msg.data;
                        if (dataFile instanceof ArrayBuffer && dataFile.byteLength != 0) {
                            handleDataChannelFileSharing(dataFile);
                        } else {
                            // Work around for Firefox Bug: even if set dc.binaryType to arraybuffer it sends Blob?
                            if (dataFile instanceof Blob && dataFile.size != 0) {
                                blobToArrayBuffer(dataFile)
                                    .then((arrayBuffer) => {
                                        handleDataChannelFileSharing(arrayBuffer);
                                    })
                                    .catch((error) => {
                                        console.error('mirotalk_file_sharing_channel', error);
                                    });
                            }
                        }
                    } catch (err) {
                        console.error('mirotalk_file_sharing_channel', err);
                    }
                    break;
                default:
                    break;
            }
        };
    };
    createChatDataChannel(peer_id);
    createFileSharingDataChannel(peer_id);
}

/**
 * Convert Blob to ArrayBuffer
 * @param {object} blob
 * @returns arrayBuffer
 */
function blobToArrayBuffer(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const arrayBuffer = reader.result;
            resolve(arrayBuffer);
        };
        reader.onerror = () => {
            reject(new Error('Error reading Blob as ArrayBuffer'));
        };
        reader.readAsArrayBuffer(blob);
    });
}

/**
 * Only one side of the peer connection should create the offer, the signaling server picks one to be the offerer.
 * The other user will get a 'sessionDescription' event and will create an offer, then send back an answer 'sessionDescription' to us
 * @param {string} peer_id socket.id
 */
async function handleRtcOffer(peer_id) {
    const pc = peerConnections[peer_id];
    // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/onnegotiationneeded
    pc.onnegotiationneeded = () => {
        console.log('Creating RTC offer to ' + allPeers[peer_id]['peer_name']);
        // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/createOffer
        pc.createOffer()
            .then((local_description) => {
                console.log('Local offer description is', local_description);
                // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/setLocalDescription
                pc.setLocalDescription(local_description)
                    .then(() => {
                        sendToServer('relaySDP', {
                            peer_id: peer_id,
                            session_description: local_description,
                        });
                        console.log('Offer setLocalDescription done!');
                    })
                    .catch((err) => {
                        console.error('[Error] offer setLocalDescription', err);
                        userLog('error', 'Offer setLocalDescription failed ' + err);
                    });
            })
            .catch((err) => {
                console.error('[Error] sending offer', err);
            });
    };
}

/**
 * Peers exchange session descriptions which contains information about their audio / video settings and that sort of stuff. First
 * the 'offerer' sends a description to the 'answerer' (with type "offer"), then the answerer sends one back (with type "answer").
 * @param {object} config data
 */
function handleSessionDescription(config) {
    console.log('Remote Session Description', config);
    const { peer_id, session_description } = config;

    // https://developer.mozilla.org/en-US/docs/Web/API/RTCSessionDescription
    // Opus DTX for what I send is set by the usedtx flag of the remote description
    const remote_description = new RTCSessionDescription({
        type: session_description.type,
        sdp: setOpusDtx(session_description.sdp, conferenceProfile.opusDtx),
    });

    const pc = peerConnections[peer_id];

    if (!pc) {
        console.warn('[RTCSessionDescription] peer connection missing, ignoring', { peer_id });
        return;
    }

    // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/setRemoteDescription
    pc.setRemoteDescription(remote_description)
        .then(() => {
            console.log('setRemoteDescription done!');

            // Drain any queued ICE now that remoteDescription is set.
            flushIceCandidates(peer_id).catch((err) => console.error('[Error] flushIceCandidates', err));

            if (session_description.type == 'offer') {
                console.log('Creating answer');
                // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/createAnswer
                pc.createAnswer()
                    .then((local_description) => {
                        console.log('Answer description is: ', local_description);
                        // https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/setLocalDescription
                        pc.setLocalDescription(local_description)
                            .then(() => {
                                sendToServer('relaySDP', {
                                    peer_id: peer_id,
                                    session_description: local_description,
                                });
                                console.log('Answer setLocalDescription done!');

                                // https://github.com/miroslavpejic85/mirotalk/issues/110
                                if (needToCreateOfferByPeer[peer_id]) {
                                    needToCreateOfferByPeer[peer_id] = false;
                                    handleRtcOffer(peer_id);
                                    console.log('[RTCSessionDescription] - NEED TO CREATE OFFER', {
                                        peer_id: peer_id,
                                    });
                                }
                            })
                            .catch((err) => {
                                console.error('[Error] answer setLocalDescription', err);
                                userLog('error', 'Answer setLocalDescription failed ' + err);
                            });
                    })
                    .catch((err) => {
                        console.error('[Error] creating answer', err);
                    });
            } // end [if type offer]
        })
        .catch((err) => {
            console.error('[Error] setRemoteDescription', err);
        });
}

/**
 * The offerer will send a number of ICE Candidate blobs to the answerer so they
 * can begin trying to find the best path to one another on the net.
 * @param {object} config data
 */
function handleIceCandidate(config) {
    const { peer_id, ice_candidate } = config;
    // https://developer.mozilla.org/en-US/docs/Web/API/RTCIceCandidate
    const pc = peerConnections[peer_id];

    if (!pc) {
        queueIceCandidate(peer_id, ice_candidate);
        return;
    }

    // Queue until remoteDescription is set; otherwise addIceCandidate can fail and the candidate is lost.
    if (!pc.remoteDescription || !pc.remoteDescription.type) {
        queueIceCandidate(peer_id, ice_candidate);
        return;
    }

    pc.addIceCandidate(new RTCIceCandidate(ice_candidate)).catch((err) => {
        console.error('[Error] addIceCandidate', err);
    });
}

/**
 * If addIceCandidate is called before setRemoteDescription, it can fail and the candidate will be lost. To prevent this, we queue candidates until setRemoteDescription is called.
 * @param {string} peer_id socket.id
 * @param {object} ice_candidate RTCIceCandidateInit
 * @returns {void}
 */
function queueIceCandidate(peer_id, ice_candidate) {
    if (!peer_id || !ice_candidate) return;
    if (!pendingIceCandidates[peer_id]) pendingIceCandidates[peer_id] = [];
    pendingIceCandidates[peer_id].push(ice_candidate);
}

/**
 * When setRemoteDescription is called, we can flush any queued ICE candidates for that peer.
 * @param {string} peer_id socket.id
 * @returns {Promise<void>}
 */
async function flushIceCandidates(peer_id) {
    const pc = peerConnections[peer_id];
    const queued = pendingIceCandidates[peer_id];

    if (!pc || !queued || queued.length === 0) return;
    if (!pc.remoteDescription || !pc.remoteDescription.type) return;

    delete pendingIceCandidates[peer_id];

    for (const ice of queued) {
        try {
            await pc.addIceCandidate(new RTCIceCandidate(ice));
        } catch (err) {
            console.error('[Error] addIceCandidate (queued)', err);
        }
    }
}

/**
 * Disconnected from Signaling Server.
 * Tear down all of our peer connections and remove all the media divs.
 * @param {object} reason of disconnection
 */
function handleDisconnect(reason) {
    console.log('Disconnected from signaling server', { reason: reason });

    if (isServerRestarting) {
        showServerRestartBanner(serverRestartBannerMessage);
        // A server-initiated disconnect disables socket.io auto-reconnect, so resume it manually
        if (reason === 'io server disconnect') signalingSocket.connect();
    } else {
        showDisconnectBanner();
    }
    checkRecording();

    for (const peer_id in peerConnections) {
        const peerScreenId = peer_id + '___screen';
        const peerVideoId = peer_id + '___video';
        const peerAudioId = peer_id + '___audio';

        const peerVideo = getId(peerVideoId);
        if (peerVideo) {
            // Peer video in focus mode
            if (peerVideo.hasAttribute('focus-mode')) {
                const remoteVideoFocusBtn = getId(peer_id + '_focusMode');
                if (remoteVideoFocusBtn) {
                    remoteVideoFocusBtn.click();
                }
            }
        }

        const screenVideo = getId(peerScreenId);
        if (screenVideo) {
            // Peer screen in focus mode
            if (screenVideo.hasAttribute('focus-mode')) {
                const remoteScreenFocusBtn = getId(peer_id + '_screen_focusMode');
                if (remoteScreenFocusBtn) {
                    remoteScreenFocusBtn.click();
                }
            }
        }

        if (peerScreenMediaElements[peerScreenId] && peerScreenMediaElements[peerScreenId].parentNode) {
            VideoDrawingOverlay.destroyById(peer_id);
            const screenDropdownBtn = getId(peer_id + '_screenDropdownBtn');
            if (screenDropdownBtn && screenDropdownBtn._dropdownContent) {
                screenDropdownBtn._dropdownContent.remove();
            }
            peerScreenMediaElements[peerScreenId].parentNode.removeChild(peerScreenMediaElements[peerScreenId]);
        }
        if (peerVideoMediaElements[peerVideoId] && peerVideoMediaElements[peerVideoId].parentNode) {
            peerVideoMediaElements[peerVideoId].parentNode.removeChild(peerVideoMediaElements[peerVideoId]);
        }
        if (peerAudioMediaElements[peerAudioId] && peerAudioMediaElements[peerAudioId].parentNode) {
            peerAudioMediaElements[peerAudioId].parentNode.removeChild(peerAudioMediaElements[peerAudioId]);
        }
        removeRemoteScreenAudio(peer_id);

        peerConnections[peer_id].close();
        msgerRemovePeer(peer_id);
        removeVideoPinMediaContainer(peer_id);
        scheduleParticipantViewRestore();
    }

    adaptAspectRatio();
    updateAudioUnlockPrompt();
    syncRecordingAudio();

    chatDataChannels = {};
    fileDataChannels = {};
    peerConnections = {};
    pendingIceCandidates = {};
    peerScreenMediaElements = {};
    peerVideoMediaElements = {};
    peerAudioMediaElements = {};

    // Set reconnection flag to trigger proper rejoin
    isPeerReconnected = true;
    console.log('Set isPeerReconnected=true, will attempt to rejoin on reconnect');
}

/**
 * The signaling server announced a planned shutdown (e.g. update/redeploy).
 * Socket.IO keeps retrying, and the user rejoins automatically once the server is back.
 * @param {object} data
 */
function handleServerShutdown(data) {
    console.warn('Signaling server shutdown', data);
    if (isServerRestarting) return;
    isServerRestarting = true;
    serverRestartBannerMessage =
        typeof data?.message === 'string' && data.message.trim() ? data.message : defaultServerRestartBannerMessage;
    playSound('alert');
    showServerRestartBanner(serverRestartBannerMessage);
}

/**
 * When a user leaves a channel (or is disconnected from the signaling server) everyone will recieve a 'removePeer' message
 * telling them to trash the media channels they have open for those that peer. If it was this client that left a channel,
 * they'll also receive the removePeers. If this client was disconnected, they wont receive removePeers, but rather the
 * signaling_socket.on('disconnect') code will kick in and tear down all the peer sessions.
 * @param {object} config data
 */
function handleRemovePeer(config) {
    console.log('Signaling server said to remove peer:', config);

    const { peer_id } = config;

    const peerScreenId = peer_id + '___screen';
    const peerVideoId = peer_id + '___video';
    const peerAudioId = peer_id + '___audio';

    if (peerVideoId in peerVideoMediaElements) {
        const peerVideo = getId(peerVideoId);
        if (peerVideo) {
            // Peer video in focus mode
            if (peerVideo.hasAttribute('focus-mode')) {
                const remoteVideoFocusBtn = getId(peer_id + '_focusMode');
                if (remoteVideoFocusBtn) {
                    remoteVideoFocusBtn.click();
                }
            }
        }
        peerVideoMediaElements[peerVideoId].remove();
        adaptAspectRatio();
    }

    if (peerScreenId in peerScreenMediaElements) {
        VideoDrawingOverlay.destroyById(peer_id);
        const screenDropdownBtn = getId(peer_id + '_screenDropdownBtn');
        if (screenDropdownBtn && screenDropdownBtn._dropdownContent) {
            screenDropdownBtn._dropdownContent.remove();
        }
        const peerScreen = getId(peerScreenId);
        if (peerScreen) {
            // Peer screen in focus mode
            if (peerScreen.hasAttribute('focus-mode')) {
                const remoteScreenFocusBtn = getId(peer_id + '_screen_focusMode');
                if (remoteScreenFocusBtn) {
                    remoteScreenFocusBtn.click();
                }
            }
        }
        // handleScreenStop may have already taken this tile off the page: remove() is a no-op then
        peerScreenMediaElements[peerScreenId].remove();
        adaptAspectRatio();
    }

    if (peerAudioId in peerAudioMediaElements) {
        peerAudioMediaElements[peerAudioId].remove();
        updateAudioUnlockPrompt();
        syncRecordingAudio();
    }
    removeRemoteScreenAudio(peer_id);

    if (peer_id in peerConnections) peerConnections[peer_id].close();

    // Clean up dropdown menus appended to body
    const dropdownBtn = getId(peer_id + '_videoDropdownBtn');
    if (dropdownBtn && dropdownBtn._dropdownContent) {
        dropdownBtn._dropdownContent.remove();
    }

    msgerRemovePeer(peer_id);
    removeVideoPinMediaContainer(peer_id);
    scheduleParticipantViewRestore();

    roomEditor?.removePeer(peer_id);
    unobserveVideoVisibility(peer_id);
    delete peerVideoViews[peer_id];
    peerLastSpokeAt.delete(peer_id);

    delete chatDataChannels[peer_id];
    delete fileDataChannels[peer_id];
    delete peerConnections[peer_id];
    delete pendingIceCandidates[peer_id];
    updateConnectivityStatus();
    delete peerScreenMediaElements[peerScreenId];
    delete peerVideoMediaElements[peerVideoId];
    delete peerAudioMediaElements[peerAudioId];
    delete allPeers[peer_id];
    refreshParticipantsCount();

    playSound('removePeer');

    // Screen reader announcement for peer left
    const peer_name = allPeers && allPeers[peer_id] ? allPeers[peer_id]['peer_name'] : 'Participant';
    screenReaderAccessibility.announceMessage(`${peer_name} left the room`);

    console.log('ALL PEERS', allPeers);
}

/**
 * Theme definitions — each key maps to the CSS custom properties for that theme
 */
let themeMap = {
    dark: {
        '--body-bg': 'radial-gradient(#2a2a2e, #121214)',
        '--msger-bg': 'radial-gradient(#2a2a2e, #121214)',
        '--msger-private-bg': 'radial-gradient(#2a2a2e, #121214)',
        '--wb-bg': 'radial-gradient(#2a2a2e, #121214)',
        '--elem-border-color': '1px solid rgba(255, 255, 255, 0.08)',
        '--navbar-bg': 'rgba(18, 18, 20, 0.85)',
        '--select-bg': '#333338',
        '--tab-btn-active': '#3d3d42',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#2c2c30',
        '--right-msg-bg': '#3a3a40',
        '--private-msg-bg': '#252528',
        '--btn-bar-bg-color': '#E8E8EC',
        '--btn-bar-color': '#121214',
        '--btns-bg-color': 'rgba(18, 18, 20, 0.75)',
        '--dd-color': '#E8E8EC',
        '--swal-confirm-bg': '#315bd6',
        '--toggle-off-bg': '#000000',
        '--toggle-on-bg': 'green',
        '--toggle-on-ink': '#FFFFFF',
    },
    grey: {
        '--body-bg': 'radial-gradient(#3b3f47, #1e2028)',
        '--msger-bg': 'radial-gradient(#3b3f47, #1e2028)',
        '--msger-private-bg': 'radial-gradient(#3b3f47, #1e2028)',
        '--wb-bg': 'radial-gradient(#434750, #252830)',
        '--elem-border-color': '1px solid rgba(255, 255, 255, 0.08)',
        '--navbar-bg': 'rgba(30, 32, 40, 0.85)',
        '--select-bg': '#32363e',
        '--tab-btn-active': '#484c55',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.45)',
        '--left-msg-bg': '#33373f',
        '--right-msg-bg': '#434750',
        '--private-msg-bg': '#2d3038',
        '--btn-bar-bg-color': '#E8E8EC',
        '--btn-bar-color': '#1e2028',
        '--btns-bg-color': 'rgba(30, 32, 40, 0.75)',
        '--dd-color': '#E0E0E6',
    },
    green: {
        '--body-bg': 'radial-gradient(#1a3a32, #0d1f1a)',
        '--msger-bg': 'radial-gradient(#1a3a32, #0d1f1a)',
        '--msger-private-bg': 'radial-gradient(#1a3a32, #0d1f1a)',
        '--wb-bg': 'radial-gradient(#1a3a32, #0d1f1a)',
        '--elem-border-color': '1px solid rgba(72, 199, 154, 0.15)',
        '--navbar-bg': 'rgba(13, 31, 26, 0.88)',
        '--select-bg': '#17332b',
        '--tab-btn-active': '#22493e',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#1e3f36',
        '--right-msg-bg': '#14302a',
        '--private-msg-bg': '#153028',
        '--btn-bar-bg-color': '#E8F5E9',
        '--btn-bar-color': '#0d1f1a',
        '--btns-bg-color': 'rgba(13, 31, 26, 0.75)',
        '--dd-color': '#48C79A',
    },
    blue: {
        '--body-bg': 'radial-gradient(#1b2a4a, #0f1729)',
        '--msger-bg': 'radial-gradient(#1b2a4a, #0f1729)',
        '--msger-private-bg': 'radial-gradient(#1b2a4a, #0f1729)',
        '--wb-bg': 'radial-gradient(#1b2a4a, #0f1729)',
        '--elem-border-color': '1px solid rgba(96, 165, 250, 0.15)',
        '--navbar-bg': 'rgba(15, 23, 41, 0.88)',
        '--select-bg': '#182440',
        '--tab-btn-active': '#243656',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#1e2e50',
        '--right-msg-bg': '#152038',
        '--private-msg-bg': '#172545',
        '--btn-bar-bg-color': '#E3F2FD',
        '--btn-bar-color': '#0f1729',
        '--btns-bg-color': 'rgba(15, 23, 41, 0.75)',
        '--dd-color': '#60A5FA',
    },
    red: {
        '--body-bg': 'radial-gradient(#3d1520, #1c0a10)',
        '--msger-bg': 'radial-gradient(#3d1520, #1c0a10)',
        '--msger-private-bg': 'radial-gradient(#3d1520, #1c0a10)',
        '--wb-bg': 'radial-gradient(#3d1520, #1c0a10)',
        '--elem-border-color': '1px solid rgba(248, 113, 113, 0.15)',
        '--navbar-bg': 'rgba(28, 10, 16, 0.88)',
        '--select-bg': '#35121c',
        '--tab-btn-active': '#4d1a28',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#421824',
        '--right-msg-bg': '#2e1018',
        '--private-msg-bg': '#381420',
        '--btn-bar-bg-color': '#FDE8E8',
        '--btn-bar-color': '#1c0a10',
        '--btns-bg-color': 'rgba(28, 10, 16, 0.75)',
        '--dd-color': '#F87171',
    },
    purple: {
        '--body-bg': 'radial-gradient(#2a1840, #150d24)',
        '--msger-bg': 'radial-gradient(#2a1840, #150d24)',
        '--msger-private-bg': 'radial-gradient(#2a1840, #150d24)',
        '--wb-bg': 'radial-gradient(#2a1840, #150d24)',
        '--elem-border-color': '1px solid rgba(192, 132, 252, 0.15)',
        '--navbar-bg': 'rgba(21, 13, 36, 0.88)',
        '--select-bg': '#241538',
        '--tab-btn-active': '#351f4e',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#2e1c45',
        '--right-msg-bg': '#201230',
        '--private-msg-bg': '#28163c',
        '--btn-bar-bg-color': '#F3E8FD',
        '--btn-bar-color': '#150d24',
        '--btns-bg-color': 'rgba(21, 13, 36, 0.75)',
        '--dd-color': '#C084FC',
    },
    orange: {
        '--body-bg': 'radial-gradient(#3d2410, #1e1208)',
        '--msger-bg': 'radial-gradient(#3d2410, #1e1208)',
        '--msger-private-bg': 'radial-gradient(#3d2410, #1e1208)',
        '--wb-bg': 'radial-gradient(#3d2410, #1e1208)',
        '--elem-border-color': '1px solid rgba(251, 191, 36, 0.15)',
        '--navbar-bg': 'rgba(30, 18, 8, 0.88)',
        '--select-bg': '#352010',
        '--tab-btn-active': '#4d3018',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#422814',
        '--right-msg-bg': '#2e1c0e',
        '--private-msg-bg': '#382210',
        '--btn-bar-bg-color': '#FFF3E0',
        '--btn-bar-color': '#1e1208',
        '--btns-bg-color': 'rgba(30, 18, 8, 0.75)',
        '--dd-color': '#FBBF24',
    },
    yellow: {
        '--body-bg': 'radial-gradient(#3a3418, #1e1c0e)',
        '--msger-bg': 'radial-gradient(#3a3418, #1e1c0e)',
        '--msger-private-bg': 'radial-gradient(#3a3418, #1e1c0e)',
        '--wb-bg': 'radial-gradient(#3a3418, #1e1c0e)',
        '--elem-border-color': '1px solid rgba(250, 204, 21, 0.15)',
        '--navbar-bg': 'rgba(30, 28, 14, 0.88)',
        '--select-bg': '#322e15',
        '--tab-btn-active': '#4a441e',
        '--box-shadow': '0px 4px 12px 0px rgba(0, 0, 0, 0.5)',
        '--left-msg-bg': '#3e381c',
        '--right-msg-bg': '#2c2812',
        '--private-msg-bg': '#363018',
        '--btn-bar-bg-color': '#FFFDE7',
        '--btn-bar-color': '#1e1c0e',
        '--btns-bg-color': 'rgba(30, 28, 14, 0.75)',
        '--dd-color': '#FACC15',
    },
};

/**
 * Apply a set of CSS custom properties from a theme vars object
 * @param {object} vars theme CSS properties map
 */
function applyThemeVars(vars) {
    swBg = vars['--body-bg'];
    for (const [prop, value] of Object.entries(vars)) {
        setSP(prop, value);
    }
    setSP('--room-switch-accent', vars['--room-switch-accent'] || vars['--dd-color'] || '#4678f9');
    setSP('--toggle-off-bg', vars['--toggle-off-bg'] || vars['--select-bg'] || '#000000');
    setSP('--toggle-on-bg', vars['--toggle-on-bg'] || vars['--dd-color'] || 'green');
    setSP('--toggle-off-ink', vars['--toggle-off-ink'] || '#FFFFFF');
    setSP('--toggle-on-ink', vars['--toggle-on-ink'] || vars['--btn-bar-color'] || '#FFFFFF');
    setSwalTheme(vars);
    document.body.style.background = vars['--body-bg'];
}

/**
 * Set custom theme
 */
function setCustomTheme() {
    const color = themeCustom.color;
    const bg = `radial-gradient(${color}, ${color})`;
    applyThemeVars({
        '--body-bg': bg,
        '--msger-bg': bg,
        '--msger-private-bg': bg,
        '--wb-bg': bg,
        '--elem-border-color': '0.5px solid rgb(255 255 255 / 32%)',
        '--navbar-bg': 'rgba(0, 0, 0, 0.2)',
        '--select-bg': color,
        '--tab-btn-active': color,
        '--box-shadow': '0px 8px 16px 0px rgba(0, 0, 0, 0.2)',
        '--left-msg-bg': '#252d31',
        '--right-msg-bg': color,
        '--private-msg-bg': '#6b1226',
        '--btn-bar-bg-color': '#FFFFFF',
        '--btn-bar-color': '#000000',
        '--btns-bg-color': color,
        '--room-switch-accent': `color-mix(in srgb, ${color} 45%, white)`,
        '--toggle-off-bg': `color-mix(in srgb, ${color} 55%, black)`,
        '--toggle-on-bg': `color-mix(in srgb, ${color} 55%, white)`,
        '--toggle-on-ink': '#101314',
        '--swal-neutral-bg': `color-mix(in srgb, ${color} 55%, black)`,
    });
}

/**
 * Room background: per-user image behind the video grid, stored only in this browser (see roomBackground.js)
 */
let roomBackground = null;

function initRoomBackground() {
    if (roomBackground || buttons.settings.showRoomBackground === false || typeof RoomBackground === 'undefined') {
        return;
    }
    roomBackground = new RoomBackground({
        roomId,
        userLog: (type, message) => userLog(type, message),
    });
    getId('roomBackgroundSection').classList.remove('hidden');
    roomBackground.init();
}

/**
 * Set mirotalk theme | dark | grey | ...
 */
function setTheme() {
    if (themeCustom.keep) return setCustomTheme();

    mirotalkTheme.selectedIndex = lsSettings.theme;
    const theme = mirotalkTheme.value;
    const vars = themeMap[theme];

    if (!vars) {
        console.log('No theme found');
        return;
    }

    applyThemeVars(vars);

    const themeNames = Object.keys(themeMap);
    mirotalkTheme.selectedIndex = themeNames.indexOf(theme);

    wbIsBgTransparent = false;
    //setButtonsBarPosition(mainButtonsBarPosition);
    updateThemeCardsActive();
}

function updateThemeCardsActive() {
    const cards = document.querySelectorAll('.theme-card');
    cards.forEach((card) => {
        const isActive = parseInt(card.dataset.index) === themeSelect.selectedIndex;
        card.classList.toggle('active', isActive);
        // For dynamic (server-added) cards, apply active border/shadow via inline style
        const dynamicColor = card.style.getPropertyValue('--dynamic-theme-color');
        if (dynamicColor) {
            card.style.borderColor = isActive ? dynamicColor : '';
            card.style.boxShadow = isActive ? `0 0 12px ${dynamicColor}33` : '';
        }
    });
}

function updateThemeCardsDisabled() {
    const cards = document.querySelectorAll('.theme-card');
    cards.forEach((card) => {
        card.classList.toggle('disabled', themeSelect.disabled);
    });
}

/**
 * Buttons bar position definitions
 */
const buttonsBarPositionMap = {
    vertical: {
        '--bottom-btns-top': '50%',
        '--bottom-btns-left': '15px',
        '--bottom-btns-bottom': 'auto',
        '--bottom-btns-translate-X': '0%',
        '--bottom-btns-translate-Y': '-50%',
        '--bottom-btns-margin-bottom': '0',
        '--bottom-btns-flex-direction': 'column',
    },
    horizontal: {
        '--bottom-btns-top': 'auto',
        '--bottom-btns-left': '50%',
        '--bottom-btns-bottom': '0',
        '--bottom-btns-translate-X': '-50%',
        '--bottom-btns-translate-Y': '0%',
        '--bottom-btns-margin-bottom': '16px',
        '--bottom-btns-flex-direction': 'row',
    },
};

/**
 * Set buttons bar position
 * @param {string} position vertical / horizontal
 */
function setButtonsBarPosition(position) {
    if (!position || isMobileDevice) return;

    mainButtonsBarPosition = position;
    const vars = buttonsBarPositionMap[mainButtonsBarPosition];

    if (!vars) {
        console.log('No position found');
        return;
    }

    for (const [prop, value] of Object.entries(vars)) {
        setSP(prop, value);
    }
    bottomButtons.querySelectorAll('.split-btn .dropdown').forEach((dropdown) => {
        dropdown.classList.toggle('dropup', position === 'horizontal');
        dropdown.classList.toggle('dropend', position === 'vertical');
    });
    bottomButtons.dataset.position = position;
    updateButtonsBarPinnedOffset();
    syncButtonsBarReserve();
    refreshMainButtonsToolTipPlacement();
}

// Reserve room under the video grid only while the bottom bar is kept visible ("Buttons always visible"),
// so tiles never sit behind it. When the bar auto-hides on mouse move, the grid stays still.
let buttonsBarReserve = 0;

function syncButtonsBarReserve() {
    const isBottomBar = bottomButtons.dataset.position !== 'vertical';
    const barHeight = isBottomBar && lsSettings.keep_buttons_visible ? bottomButtons.offsetHeight : 0;
    const reserve = barHeight ? Math.ceil(barHeight + parseFloat(getComputedStyle(bottomButtons).marginBottom) + 6) : 0;
    if (reserve === buttonsBarReserve) return;
    buttonsBarReserve = reserve;
    animateVideoLayout();
    setSP('--buttons-bar-reserve', `${reserve}px`);
    if (prefersReducedMotion()) resizeVideoMedia();
}

/**
 * Center the horizontal buttons bar over the video area (75% wide) when chat/caption is pinned
 */
function updateButtonsBarPinnedOffset() {
    if (isMobileDevice || mainButtonsBarPosition !== 'horizontal') return;
    const isPanelPinned = isChatPinned || isCaptionPinned;
    setSP('--bottom-btns-left', isPanelPinned ? '37.5%' : buttonsBarPositionMap.horizontal['--bottom-btns-left']);
}

/**
 * Init to enumerate the devices
 */
async function initEnumerateDevices() {
    console.log('05. init Enumerate Video and Audio Devices');
    await initEnumerateVideoDevices();
    await initEnumerateAudioDevices();
}

/**
 * Init to enumerate the audio devices
 * @returns boolean true/false
 */
async function initEnumerateAudioDevices() {
    if (isEnumerateAudioDevices) return;
    // allow the audio
    try {
        const stream = await getUserMediaWithDeviceFallback('audioinput', (deviceId) =>
            deviceId ? { audio: { deviceId: { exact: deviceId } } } : { audio: true }
        );
        const deviceId = getStreamDeviceId(stream);
        await enumerateAudioDevices(stream);
        selectDeviceInSelects([audioInputSelect, initMicrophoneSelect], deviceId);
        useAudio = true;
        mediaErrors.audio = null;
    } catch (err) {
        console.warn('Audio devices not available', err);
        notifyBusyDevice('audio', err);
        useAudio = false;
        mediaErrors.audio = err?.name || 'Error';
    }
}

/**
 * Init to enumerate the vide devices
 * @returns boolean true/false
 */
async function initEnumerateVideoDevices() {
    if (isEnumerateVideoDevices) return;
    // allow the video
    try {
        const stream = await getUserMediaWithDeviceFallback('videoinput', (deviceId) =>
            deviceId ? { video: { deviceId: { exact: deviceId } } } : { video: true }
        );
        const deviceId = getStreamDeviceId(stream);
        await enumerateVideoDevices(stream);
        selectDeviceInSelects([videoSelect, initVideoSelect], deviceId);
        useVideo = true;
        mediaErrors.video = null;
    } catch (err) {
        console.warn('Video devices not available', err);
        notifyBusyDevice('video', err);
        useVideo = false;
        mediaErrors.video = err?.name || 'Error';
    }
}

/**
 * Request a media stream from the default device; if it is busy or broken
 * (e.g. held by OBS) try the other devices of the same kind before giving up.
 * @param {string} kind 'audioinput' or 'videoinput'
 * @param {function} getConstraints builds the constraints for a device id (undefined = default device)
 * @returns {Promise<MediaStream>} the first stream that could be opened
 * @throws the error of the default device when no device could be opened
 */
async function getUserMediaWithDeviceFallback(kind, getConstraints) {
    try {
        return await navigator.mediaDevices.getUserMedia(getConstraints());
    } catch (err) {
        // Other devices cannot help if the user denied the permission or the constraints are invalid
        if (['NotAllowedError', 'PermissionDeniedError', 'TypeError'].includes(err.name)) throw err;

        console.warn(`Default ${kind} unavailable [${err.name}], trying the other devices`);
        let devices = [];
        try {
            devices = await navigator.mediaDevices.enumerateDevices();
        } catch (enumErr) {
            console.warn('Unable to enumerate devices', enumErr);
        }
        const candidates = devices.filter((d) => d.kind === kind && d.deviceId && d.deviceId !== 'default');
        for (const device of candidates) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia(getConstraints(device.deviceId));
                console.log(`Using ${kind} fallback device`, device.label || device.deviceId);
                return stream;
            } catch (fallbackErr) {
                console.warn(`Fallback ${kind} unavailable`, device.label || device.deviceId, fallbackErr.name);
            }
        }
        throw err;
    }
}

/**
 * Get the id of the device behind the first track of a stream
 * @param {MediaStream} stream
 * @returns {string|undefined} device id
 */
function getStreamDeviceId(stream) {
    const track = stream?.getTracks?.()[0];
    return track?.getSettings?.().deviceId;
}

/**
 * Select the device in the given select elements, if present
 * @param {Array<HTMLSelectElement>} selects
 * @param {string} deviceId
 */
function selectDeviceInSelects(selects, deviceId) {
    if (!deviceId) return;
    selects.forEach((select) => {
        if (select && selectOptionByValueExist(select, deviceId)) select.value = deviceId;
    });
}

/**
 * Tell the user that a device is busy or broken (not simply missing or denied)
 * @param {string} mediaType 'audio' or 'video'
 * @param {object} err
 */
function notifyBusyDevice(mediaType, err) {
    if (!['NotReadableError', 'TrackStartError', 'AbortError'].includes(err?.name)) return;
    const device = mediaType === 'audio' ? 'microphone' : 'camera';
    userLog('warning', `The ${device} is busy or unavailable (maybe used by another app). Try another device.`, 6000);
}

/**
 * Enumerate Audio
 * @param {object} stream
 */
async function enumerateAudioDevices(stream) {
    console.log('06. Get Audio Devices');
    await navigator.mediaDevices
        .enumerateDevices()
        .then((devices) =>
            devices.forEach(async (device) => {
                let el,
                    eli = null;
                if ('audioinput' === device.kind) {
                    el = audioInputSelect;
                    eli = initMicrophoneSelect;
                    lS.DEVICES_COUNT.audio++;
                } else if ('audiooutput' === device.kind) {
                    el = audioOutputSelect;
                    eli = initSpeakerSelect;
                    lS.DEVICES_COUNT.speaker++;
                }
                if (!el) return;
                await addChild(device, [el, eli]);
            })
        )
        .then(async () => {
            await stopTracks(stream);
            isEnumerateAudioDevices = true;
            //const sinkId = 'sinkId' in HTMLMediaElement.prototype;
            audioOutputSelect.disabled = !sinkId;
            // Check if there is speakers
            if (!sinkId || initSpeakerSelect.options.length === 0) {
                displayElements([
                    { element: initSpeakerSelect, display: false },
                    { element: audioOutputDiv, display: false },
                ]);
            }
        });
}

/**
 * Enumerate Video
 * @param {object} stream
 */
async function enumerateVideoDevices(stream) {
    console.log('07. Get Video Devices');
    await navigator.mediaDevices
        .enumerateDevices()
        .then((devices) =>
            devices.forEach(async (device) => {
                let el,
                    eli = null;
                if ('videoinput' === device.kind) {
                    el = videoSelect;
                    eli = initVideoSelect;
                    lS.DEVICES_COUNT.video++;
                }
                if (!el) return;
                await addChild(device, [el, eli]);
            })
        )
        .then(async () => {
            await stopTracks(stream);
            isEnumerateVideoDevices = true;
        });
}

/**
 * Stop tracks from stream
 * @param {object} stream
 */
async function stopTracks(stream) {
    if (cameraEffects && stream.getVideoTracks().includes(cameraEffects.outputTrack)) {
        cameraEffects.stop();
        cameraEffects = null;
    }
    stream.getTracks().forEach((track) => {
        track.stop();
    });
}

/**
 * Add child to element
 * @param {object} device
 * @param {object} els
 */
async function addChild(device, els) {
    const { kind, deviceId, label } = device;
    els.forEach((el) => {
        const option = document.createElement('option');
        option.value = deviceId;
        switch (kind) {
            case 'videoinput':
                option.innerText = label || `camera ${el.length + 1}`;
                break;
            case 'audioinput':
                option.innerText = label || `microphone ${el.length + 1}`;
                break;
            case 'audiooutput':
                option.innerText = label || `speaker ${el.length + 1}`;
                break;
            default:
                break;
        }
        el.appendChild(option);
    });
}

/**
 * Refresh audio/video devices list when hardware changes are detected
 * Preserves the currently selected device if it's still available
 */
async function refreshMyAudioVideoDevices() {
    console.log('Refreshing audio/video devices...');

    // Store currently selected device IDs
    const selectedVideoId = videoSelect?.value;
    const selectedAudioInputId = audioInputSelect?.value;
    const selectedAudioOutputId = audioOutputSelect?.value;

    try {
        // Re-enumerate all devices
        const devices = await navigator.mediaDevices.enumerateDevices();

        // Clear existing options
        if (videoSelect) videoSelect.innerHTML = '';
        if (audioInputSelect) audioInputSelect.innerHTML = '';
        if (audioOutputSelect) audioOutputSelect.innerHTML = '';

        // Reset device counts
        lS.DEVICES_COUNT.video = 0;
        lS.DEVICES_COUNT.audio = 0;
        lS.DEVICES_COUNT.speaker = 0;

        // Populate select elements with new device list
        for (const device of devices) {
            let el = null;
            if (device.kind === 'videoinput') {
                el = videoSelect;
                lS.DEVICES_COUNT.video++;
            } else if (device.kind === 'audioinput') {
                el = audioInputSelect;
                lS.DEVICES_COUNT.audio++;
            } else if (device.kind === 'audiooutput') {
                el = audioOutputSelect;
                lS.DEVICES_COUNT.speaker++;
            }
            if (el) await addChild(device, [el]);
        }

        // Update speaker availability
        audioOutputSelect.disabled = !sinkId || lS.DEVICES_COUNT.speaker === 0;

        // Try to restore previously selected devices
        let videoChanged = false;
        let audioInputChanged = false;
        let audioOutputChanged = false;

        if (videoSelect && selectedVideoId) {
            if (selectOptionByValueExist(videoSelect, selectedVideoId)) {
                videoSelect.value = selectedVideoId;
            } else {
                videoChanged = true;
                console.log('Previously selected camera no longer available');
            }
        }

        if (audioInputSelect && selectedAudioInputId) {
            if (selectOptionByValueExist(audioInputSelect, selectedAudioInputId)) {
                audioInputSelect.value = selectedAudioInputId;
            } else {
                audioInputChanged = true;
                console.log('Previously selected microphone no longer available');
            }
        }

        if (audioOutputSelect && selectedAudioOutputId) {
            if (selectOptionByValueExist(audioOutputSelect, selectedAudioOutputId)) {
                audioOutputSelect.value = selectedAudioOutputId;
            } else {
                audioOutputChanged = true;
                console.log('Previously selected speaker no longer available');
            }
        }

        // If active device was removed, switch to the new default
        if (videoChanged && useVideo && videoSelect?.value) {
            console.log('Switching to new default camera:', videoSelect.value);
            await changeLocalCamera(videoSelect.value);
        }

        if (audioInputChanged && useAudio && audioInputSelect?.value) {
            console.log('Switching to new default microphone:', audioInputSelect.value);
            await changeLocalMicrophone(audioInputSelect.value);
        }

        if (audioOutputChanged && audioOutputSelect?.value) {
            console.log('Switching to new default speaker:', audioOutputSelect.value);
            await changeAudioDestination();
        }

        // Update local storage with new selections
        await refreshLsDevices();

        console.log('Device refresh complete:', {
            video: lS.DEVICES_COUNT.video,
            audio: lS.DEVICES_COUNT.audio,
            speaker: lS.DEVICES_COUNT.speaker,
        });
    } catch (err) {
        console.error('Error refreshing devices:', err);
    }
}

const bluetoothWarnedMics = new Set();

/**
 * Check if a microphone label indicates a low quality Bluetooth hands-free (HFP/HSP/SCO) audio profile.
 * Generic words like "headset" are intentionally ignored: OSes label wired/USB/dongle headsets
 * (e.g. "Headset Microphone (Jabra Evolve2 30)") that way too.
 * @param {string} micName
 * @returns {boolean}
 */
function isLowQualityBluetoothMic(micName) {
    if (!micName) return false;
    const lowQualityBT = /(bluetooth|bluez|hands[- ]?free|\bhfp\b|\bhsp\b|\bsco\b|airpods)/i;
    const wired = /\b(usb|wired)\b/i;
    return lowQualityBT.test(micName) && !wired.test(micName);
}

/**
 * Detect low quality bluetooth devices (warns once per device)
 * @param {boolean} init indicates if it's during inizialization before join room
 */
function detectBluetoothHeadset(init = false) {
    const selectEl = init ? initMicrophoneSelect : audioInputSelect;
    if (!selectEl) return;

    const micName = getSelectedOptionText(selectEl);
    console.log('Selected microphone:', micName);

    if (!isLowQualityBluetoothMic(micName) || bluetoothWarnedMics.has(micName)) return;
    bluetoothWarnedMics.add(micName);
    // Native alert: a Swal popup would replace the pre-join dialog
    alert(
        "⚠️ You're using a Bluetooth headset with limited audio quality. For best results, use your device's built-in microphone or a wired headset."
    );
}

/**
 *  Get selected option text
 * @param {object} selectEl
 * @returns string
 */
function getSelectedOptionText(selectEl) {
    if (!selectEl || !selectEl.options || selectEl.selectedIndex < 0) return '';
    const opt = selectEl.options[selectEl.selectedIndex];
    return opt && opt.text ? opt.text.trim() : '';
}

/**
 * Setup local video media. Ask the user for permission to use the computer's camera,
 * and attach it to a <video> tag if access is granted.
 * https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
 */
async function setupLocalVideoMedia() {
    if (!useVideo || localVideoMediaStream) {
        return;
    }

    console.log('Requesting access to video inputs');

    const videoConstraints = getVideoConstraints('default');

    try {
        const stream = await getUserMediaWithDeviceFallback('videoinput', (deviceId) => ({
            video: deviceId ? { ...videoConstraints, deviceId: { exact: deviceId } } : videoConstraints,
        }));
        await updateLocalVideoMediaStream(stream);
    } catch (err) {
        console.error('Error accessing video device', err);
        console.warn('Fallback to default constraints');
        try {
            const stream = await getUserMediaWithDeviceFallback('videoinput', (deviceId) => ({
                video: deviceId ? { deviceId: { exact: deviceId } } : true,
            }));
            await updateLocalVideoMediaStream(stream);
        } catch (fallbackErr) {
            console.error('Error accessing video device with default constraints', fallbackErr);
            // A failing camera must not block the microphone or the join
            useVideo = false;
            handleMediaError('video', fallbackErr);
        }
    }

    /**
     * Update Local Media Stream
     * @param {MediaStream} stream
     */
    async function updateLocalVideoMediaStream(stream) {
        if (stream) {
            stream = await prepareCameraBackground(stream);
            localVideoMediaStream = stream;
            selectDeviceInSelects([videoSelect, initVideoSelect], getStreamDeviceId(stream));
            await loadLocalMedia(stream, 'video');
            console.log('Access granted to video device');
        }
    }
}

/**
 * Setup local audio media. Ask the user for permission to use the computer's microphone,
 * and attach it to an <audio> tag if access is granted.
 * https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
 */
async function setupLocalAudioMedia() {
    if (!useAudio || localAudioMediaStream) {
        return;
    }

    console.log('Requesting access to audio inputs');

    // Check RNNoise support early, before audio streams are created.
    await initRNNoiseSuppression();

    const audioConstraints = useAudio ? getAudioConstraints() : { audio: false };

    try {
        const stream = await getUserMediaWithDeviceFallback('audioinput', (deviceId) =>
            deviceId ? getAudioConstraints(deviceId) : audioConstraints
        );
        if (stream) {
            /* 
                Verify the audio track is live – on some mobile devices getUserMedia
                succeeds but the track is muted/ended (e.g. built-in mic restrictions).
            */
            let activeStream = stream;
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack && (audioTrack.readyState === 'ended' || audioTrack.muted)) {
                console.warn(
                    'Audio track obtained but is ' +
                        (audioTrack.muted ? 'muted' : 'ended') +
                        ', retrying with relaxed constraints'
                );
                stream.getTracks().forEach((t) => t.stop());
                activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            }

            selectDeviceInSelects([audioInputSelect, initMicrophoneSelect], getStreamDeviceId(activeStream));
            await loadLocalMedia(activeStream, 'audio');
            if (useAudio) {
                localAudioMediaStream = activeStream;
                console.log('10. Access granted to audio device');

                // Start the RNNoise pipeline up front (bypassed when the user has it off) so toggling is instant
                if (isRNNoiseSupported && buttons.settings.customNoiseSuppression) {
                    const ok = await enableNoiseSuppression();
                    if (!ok) {
                        console.warn('Noise suppression pipeline failed on startup, continuing with raw mic.');
                    }
                }
            }
        }
    } catch (err) {
        // A failing microphone must not block the join
        useAudio = false;
        handleMediaError('audio', err);
    }
}

/**
 * Handle media access error without blocking the join: the user is informed
 * and can continue without this device or pick another one.
 * https://blog.addpipe.com/common-getusermedia-errors/
 *
 * @param {string} mediaType - 'video' or 'audio'
 * @param {object} err - The error object
 */
function handleMediaError(mediaType, err) {
    let errMessage = err;
    mediaErrors[mediaType] = err?.name || 'Error';

    switch (err.name) {
        case 'NotFoundError':
        case 'DevicesNotFoundError':
            errMessage = 'Required track is missing';
            break;
        case 'NotReadableError':
        case 'TrackStartError':
            errMessage = 'Already in use';
            break;
        case 'OverconstrainedError':
        case 'ConstraintNotSatisfiedError':
            errMessage = 'Constraints cannot be satisfied by available devices';
            break;
        case 'NotAllowedError':
        case 'PermissionDeniedError':
            errMessage = 'Permission denied in browser';
            break;
        case 'TypeError':
            errMessage = 'Empty constraints object';
            break;
        default:
            break;
    }

    console.error(
        `Unable to access ${mediaType} device [${err.name}]: ${errMessage} check the common getUserMedia errors: https://blog.addpipe.com/common-getusermedia-errors/`
    );
    userLog('warning', `Unable to use the ${mediaType} device: ${errMessage}`, 6000);
}

/**
 * Describe why a device is unavailable, based on the last getUserMedia error
 * @param {string} kind 'audio' or 'video'
 * @returns {{type: string, title: string, text: string}}
 */
function getMediaUnavailableInfo(kind) {
    const messages = {
        audio: {
            blocked: {
                title: 'Microphone blocked',
                text: 'Permission denied. Please allow access to the microphone in your browser settings, then try again.',
            },
            missing: {
                title: 'No microphone found',
                text: 'No microphone was detected. Connect one, then try again.',
            },
            busy: {
                title: 'Microphone busy',
                text: 'The microphone may be in use by another app. Close it, then try again.',
            },
            error: {
                title: 'Microphone unavailable',
                text: 'Unable to access the microphone. Check your browser and system settings, then try again.',
            },
        },
        video: {
            blocked: {
                title: 'Camera blocked',
                text: 'Permission denied. Please allow access to the camera in your browser settings, then try again.',
            },
            missing: {
                title: 'No camera found',
                text: 'No camera was detected. Connect one, then try again.',
            },
            busy: {
                title: 'Camera busy',
                text: 'The camera may be in use by another app. Close it, then try again.',
            },
            error: {
                title: 'Camera unavailable',
                text: 'Unable to access the camera. Check your browser and system settings, then try again.',
            },
        },
    };
    const types = {
        NotAllowedError: 'blocked',
        PermissionDeniedError: 'blocked',
        SecurityError: 'blocked',
        NotFoundError: 'missing',
        DevicesNotFoundError: 'missing',
        NotReadableError: 'busy',
        TrackStartError: 'busy',
        AbortError: 'busy',
    };
    const type = types[mediaErrors[kind]] || 'error';
    return { type, ...messages[kind][type] };
}

/**
 * Devices enabled by config but not usable (blocked, missing, busy...)
 * @returns {Array<string>} 'audio' and/or 'video'
 */
function getUnavailableMediaKinds() {
    const kinds = [];
    if (buttons.main.showAudioBtn && !useAudio) kinds.push('audio');
    if (buttons.main.showVideoBtn && !useVideo) kinds.push('video');
    return kinds;
}

/**
 * Mark the mic/camera buttons as unavailable (they stay clickable to explain why)
 * and refresh the pre-join notice
 */
function updateMediaUnavailableUI() {
    const groups = [
        { available: useAudio, elements: [audioBtn, initAudioBtn] },
        { available: useVideo, elements: [videoBtn, initVideoBtn] },
    ];
    groups.forEach(({ available, elements }) => {
        elements.forEach((el) => {
            if (!el) return;
            if (available) {
                el.removeAttribute('data-media-unavailable');
                el.removeAttribute('aria-disabled');
            } else {
                el.setAttribute('data-media-unavailable', 'true');
                el.setAttribute('aria-disabled', 'true');
            }
        });
    });
    updateInitMediaNotice();
}

/**
 * Show or hide the pre-join notice that explains why camera/microphone are unavailable
 */
function updateInitMediaNotice() {
    if (!initMediaNotice) return;
    const kinds = getUnavailableMediaKinds();
    initMediaNotice.hidden = kinds.length === 0;
    if (!kinds.length) return;
    const infos = kinds.map(getMediaUnavailableInfo);
    if (infos.length === 2 && infos.every((info) => info.type === 'blocked')) {
        initMediaNoticeText.textContent =
            window.i18n?.t(
                'Camera and microphone are blocked. Please allow access in your browser settings, then try again. You can still join without them.',
                'labels'
            ) ||
            'Camera and microphone are blocked. Please allow access in your browser settings, then try again. You can still join without them.';
        return;
    }
    initMediaNoticeText.textContent = infos.map((info) => window.i18n?.t(info.text, 'dialogs') || info.text).join(' ');
}

/**
 * Explain why the camera/microphone is unavailable and let the user try again.
 * The pre-join dialog is a modal, so there the explanation is the inline notice instead.
 * @param {string} kind 'audio' or 'video'
 */
function showMediaUnavailable(kind) {
    const enabledByConfig = kind === 'audio' ? buttons.main.showAudioBtn : buttons.main.showVideoBtn;
    if (!enabledByConfig || isRetryingMedia) return;

    if (Swal.getPopup()?.contains(initUser)) {
        updateInitMediaNotice();
        initMediaNotice.classList.remove('attention');
        void initMediaNotice.offsetWidth; // restart the highlight animation
        initMediaNotice.classList.add('attention');
        initMediaRetryBtn.focus();
        return;
    }

    const info = getMediaUnavailableInfo(kind);
    Swal.fire({
        background: swBg,
        position: 'center',
        icon: 'warning',
        title: info.title,
        text: info.text,
        footer:
            info.type === 'blocked'
                ? `<a href="https://blog.addpipe.com/common-getusermedia-errors/" target="_blank" rel="noopener noreferrer">${window.i18n?.t('Check the common getUserMedia errors', 'dialogs') || 'Check the common getUserMedia errors'}</a>`
                : undefined,
        showCancelButton: true,
        confirmButtonText: 'Try again',
        cancelButtonText: 'Close',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) retryMediaAccess([kind]);
    });
}

/**
 * Show again the settings controls that were hidden while the device was unavailable
 * @param {string} kind 'audio' or 'video'
 */
function restoreMediaSettingsUI(kind) {
    const isAudio = kind === 'audio';
    if (!(isAudio ? buttons.main.showAudioBtn : buttons.main.showVideoBtn)) return;
    const ids = isAudio
        ? ['initMicrophoneSelect', 'tabAudioBtn', 'audioDropdown']
        : [
              'initVideoSelect',
              'tabVideoBtn',
              'videoDropdown',
              'videoSourceDiv',
              'videoFitDiv',
              'cameraSettingsSection',
              ...(isFirefox ? [] : ['videoFpsDiv']),
          ];
    ids.forEach((id) => {
        const el = getId(id);
        if (el) el.style.display = '';
    });
    if (isAudio && sinkId && initSpeakerSelect.options.length > 0) initSpeakerSelect.style.display = '';
    const devicesLabel = getId('settingsDevicesLabel');
    if (devicesLabel) devicesLabel.style.display = '';
}

/**
 * Ask again for the camera/microphone (after the user fixed the permission or plugged the device)
 * @param {Array<string>} kinds 'audio' and/or 'video'
 */
async function retryMediaAccess(kinds) {
    if (isRetryingMedia || !kinds.length) return;
    isRetryingMedia = true;
    const isPreJoin = !!Swal.getPopup()?.contains(initUser);
    initMediaRetryBtn.disabled = true;
    const failed = [];
    try {
        for (const kind of kinds) {
            const ok = kind === 'audio' ? await retryAudioAccess(isPreJoin) : await retryVideoAccess(isPreJoin);
            if (!ok) failed.push(kind);
        }
    } catch (err) {
        console.error('Retry media access failed', err);
        failed.push(...kinds.filter((kind) => !failed.includes(kind)));
    } finally {
        isRetryingMedia = false;
        initMediaRetryBtn.disabled = false;
        handleButtonsRule();
    }

    if (isPreJoin) return;
    if (failed.length) return showMediaUnavailable(failed[0]);
    if (kinds.length > 1) return userLog('success', 'Camera and microphone are ready', 3000);
    if (kinds[0] === 'audio') return userLog('success', 'Microphone is ready', 3000);
    userLog('success', 'Camera is ready', 3000);
}

/**
 * Retry the microphone
 * @param {boolean} isPreJoin true while the pre-join dialog is open
 * @returns {Promise<boolean>} true if the microphone is now usable
 */
async function retryAudioAccess(isPreJoin) {
    [audioInputSelect, initMicrophoneSelect, audioOutputSelect, initSpeakerSelect].forEach((select) => {
        if (select) select.innerHTML = '';
    });
    lS.DEVICES_COUNT.audio = 0;
    lS.DEVICES_COUNT.speaker = 0;
    isEnumerateAudioDevices = false;
    useAudio = true;

    await initEnumerateAudioDevices();
    if (useAudio) await setupLocalAudioMedia();
    if (!useAudio || !localAudioMediaStream) {
        useAudio = false;
        return false;
    }

    myAudio = getId('myAudio');
    restoreMediaSettingsUI('audio');
    handleAudio(isPreJoin ? initAudioBtn : audioBtn, isPreJoin, true);
    if (audioOutputSelect.value) await changeAudioDestination();
    if (!isPreJoin) {
        await refreshMyStreamToPeers(localAudioMediaStream, true);
        getMicrophoneVolumeIndicator(localAudioMediaStream);
    }
    return true;
}

/**
 * Retry the camera
 * @param {boolean} isPreJoin true while the pre-join dialog is open
 * @returns {Promise<boolean>} true if the camera is now usable
 */
async function retryVideoAccess(isPreJoin) {
    [videoSelect, initVideoSelect].forEach((select) => {
        if (select) select.innerHTML = '';
    });
    lS.DEVICES_COUNT.video = 0;
    isEnumerateVideoDevices = false;
    useVideo = true;

    await initEnumerateVideoDevices();
    if (!useVideo) return false;

    // Starts the camera (and shares it with the peers when already in the room)
    await handleVideo(isPreJoin ? initVideoBtn : videoBtn, isPreJoin, true);

    const track = getVideoTrack(isPreJoin ? initStream : localVideoMediaStream);
    if (!track || track.readyState !== 'live') {
        useVideo = false;
        myVideoStatus = false;
        setMediaButtonsClass([{ element: isPreJoin ? initVideoBtn : videoBtn, status: false, mediaType: 'video' }]);
        setMyVideoStatus(false);
        return false;
    }

    restoreMediaSettingsUI('video');
    setupBackgroundControls();
    return true;
}

/**
 * Load Local Media Stream obj
 * @param {object} stream media stream audio - video
 */
async function loadLocalMedia(stream, kind) {
    if (stream) console.log('LOAD LOCAL MEDIA STREAM TRACKS', stream.getTracks());

    switch (kind) {
        case 'video':
            //alert('local video');
            console.log('SETUP LOCAL VIDEO STREAM');

            // local video elements
            const myVideoWrap = document.createElement('div');
            const myLocalMedia = document.createElement('video');

            // html elements
            const myVideoNavBar = document.createElement('div');
            const myCurrentSessionTime = document.createElement('span');
            const myVideoPeerName = document.createElement('p');
            const myHandStatusIcon = document.createElement('button');
            const myVideoToImgBtn = document.createElement('button');
            const myPrivacyBtn = document.createElement('button');
            const myVideoStatusIcon = document.createElement('button');
            const myAudioStatusIcon = document.createElement('button');
            const myVideoFullScreenBtn = document.createElement('button');
            const myVideoFocusBtn = document.createElement('button');
            const myVideoPinBtn = document.createElement('button');
            const myVideoMirrorBtn = document.createElement('button');
            const myVideoZoomInBtn = document.createElement('button');
            const myVideoZoomOutBtn = document.createElement('button');
            const myVideoPiPBtn = document.createElement('button');
            const myDropdownDiv = document.createElement('div');
            const myDropdownBtn = document.createElement('button');
            const myDropdownContent = document.createElement('div');
            const myVideoAvatarImage = document.createElement('img');
            const myPitchMeter = document.createElement('div');
            const myPitchBar = document.createElement('div');

            //my current session time
            myCurrentSessionTime.setAttribute('id', 'myCurrentSessionTime');
            myCurrentSessionTime.className = 'notranslate navbar-session-time';

            // my peer name
            myVideoPeerName.setAttribute('id', 'myVideoPeerName');
            myVideoPeerName.className = 'videoPeerName notranslate fadein';

            // my hand status element
            myHandStatusIcon.setAttribute('id', 'myHandStatusIcon');
            myHandStatusIcon.className = className.handPulsate;
            myHandStatusIcon.style.setProperty('color', '#FFD700');

            // my privacy button
            myPrivacyBtn.setAttribute('id', 'myPrivacyBtn');
            myPrivacyBtn.className = className.privacy;

            // my video status element
            myVideoStatusIcon.setAttribute('id', 'myVideoStatusIcon');
            myVideoStatusIcon.className = className.videoOn;
            myVideoStatusIcon.style.cursor = 'default';

            // my audio status element
            myAudioStatusIcon.setAttribute('id', 'myAudioStatusIcon');
            myAudioStatusIcon.className = className.audioOn;
            myAudioStatusIcon.style.cursor = 'default';

            // my video to image
            myVideoToImgBtn.setAttribute('id', 'myVideoToImgBtn');
            myVideoToImgBtn.className = className.snapShot;

            // my video full screen mode
            myVideoFullScreenBtn.setAttribute('id', 'myVideoFullScreenBtn');
            myVideoFullScreenBtn.className = className.fullScreen;

            // my video zoomIn/Out
            myVideoZoomInBtn.setAttribute('id', 'myVideoZoomInBtn');
            myVideoZoomInBtn.className = className.zoomIn;
            myVideoZoomOutBtn.setAttribute('id', 'myVideoZoomOutBtn');
            myVideoZoomOutBtn.className = className.zoomOut;

            // my video hide all button
            myVideoFocusBtn.setAttribute('id', 'myVideoFocusMode');
            myVideoFocusBtn.className = className.hideAll;

            // my video Picture in Picture
            myVideoPiPBtn.setAttribute('id', 'myVideoPiPBtn');
            myVideoPiPBtn.className = className.pip;

            // my video pin/unpin button
            myVideoPinBtn.setAttribute('id', 'myVideoPinBtn');
            myVideoPinBtn.className = className.pinUnpin;

            // my video toggle mirror
            myVideoMirrorBtn.setAttribute('id', 'myVideoMirror');
            myVideoMirrorBtn.className = className.mirror;

            // no mobile devices
            if (!isMobileDevice) {
                setTippy(myHandStatusIcon, 'My hand is raised', 'bottom');
                setTippy(myPrivacyBtn, 'Toggle video privacy', 'bottom');
                setTippy(myVideoStatusIcon, 'My video is on', 'bottom');
                setTippy(myAudioStatusIcon, 'My audio is on', 'bottom');
                setTippy(myVideoToImgBtn, 'Take a snapshot', 'bottom');
                setTippy(myVideoFullScreenBtn, 'Full screen mode', 'bottom');
                setTippy(myVideoFocusBtn, 'Toggle Focus mode', 'bottom');
                setTippy(myVideoPiPBtn, 'Toggle picture in picture', 'bottom');
                setTippy(myVideoZoomInBtn, 'Zoom in video', 'bottom');
                setTippy(myVideoZoomOutBtn, 'Zoom out video', 'bottom');
                setTippy(myVideoPinBtn, 'Toggle Pin video', 'bottom');
                setTippy(myVideoMirrorBtn, 'Toggle video mirror', 'bottom');
            }

            // my video avatar image
            myVideoAvatarImage.setAttribute('id', 'myVideoAvatarImage');
            myVideoAvatarImage.className = 'videoAvatarImage'; // pulsate

            // my pitch meter
            myPitchMeter.setAttribute('id', 'myPitch');
            myPitchBar.setAttribute('id', 'myPitchBar');
            myPitchMeter.className = 'speechbar';
            myPitchBar.className = 'bar';
            myPitchBar.style.height = '1%';

            // my video nav bar
            myVideoNavBar.className = 'navbar fadein';

            myVideoNavBar.appendChild(myCurrentSessionTime);

            appendPinButton(myVideoNavBar, myVideoPinBtn);

            buttons.local.showVideoFocusBtn && myVideoNavBar.appendChild(myVideoFocusBtn);

            if (showVideoPipBtn && buttons.local.showVideoPipBtn) myVideoNavBar.appendChild(myVideoPiPBtn);

            buttons.local.showSnapShotBtn && myVideoNavBar.appendChild(myVideoToImgBtn);
            buttons.local.showVideoCircleBtn && myVideoNavBar.appendChild(myPrivacyBtn);

            // Local dropdown menu
            myDropdownDiv.className = 'navbar-dropdown';
            myDropdownBtn.id = 'myVideoDropdownBtn';
            myDropdownBtn.className = 'fas fa-ellipsis-vertical';
            myDropdownBtn.setAttribute('aria-label', 'More options');
            myDropdownContent.className = 'navbar-dropdown-content';

            !isMobileDevice &&
                myDropdownContent.appendChild(createResponsiveDropdownItem(myVideoPinBtn, 'Pin Video', 'compact'));
            buttons.local.showVideoFocusBtn &&
                myDropdownContent.appendChild(createResponsiveDropdownItem(myVideoFocusBtn, 'Focus Mode'));
            if (showVideoPipBtn && buttons.local.showVideoPipBtn) {
                myDropdownContent.appendChild(createResponsiveDropdownItem(myVideoPiPBtn, 'Picture in Picture'));
            }
            buttons.local.showSnapShotBtn &&
                myDropdownContent.appendChild(createResponsiveDropdownItem(myVideoToImgBtn, 'Take Snapshot'));
            buttons.local.showVideoCircleBtn &&
                myDropdownContent.appendChild(createResponsiveDropdownItem(myPrivacyBtn, 'Video Privacy'));
            myDropdownContent.appendChild(
                createDropdownItem(myVideoMirrorBtn, 'Mirror', myDropdownContent, null, () =>
                    myLocalMedia.classList.contains('mirror')
                )
            );
            isVideoFullScreenSupported &&
                myDropdownContent.appendChild(
                    createDropdownItem(myVideoFullScreenBtn, 'Full Screen', myDropdownContent)
                );
            if (buttons.local.showZoomInOutBtn) {
                myDropdownContent.appendChild(createDropdownItem(myVideoZoomInBtn, 'Zoom In', myDropdownContent));
                myDropdownContent.appendChild(createDropdownItem(myVideoZoomOutBtn, 'Zoom Out', myDropdownContent));
            }

            myDropdownDiv.appendChild(myDropdownBtn);
            document.body.appendChild(myDropdownContent);
            myDropdownBtn._dropdownContent = myDropdownContent;
            handleDropdownEvents(myDropdownDiv, myDropdownBtn, myDropdownContent);

            myVideoNavBar.appendChild(myVideoStatusIcon);
            myVideoNavBar.appendChild(myAudioStatusIcon);
            myVideoNavBar.appendChild(myHandStatusIcon);

            myVideoNavBar.appendChild(myDropdownDiv);

            // add my pitchBar
            myPitchMeter.appendChild(myPitchBar);

            // hand display none on default menad is raised == false
            elemDisplay(myHandStatusIcon, false);

            myLocalMedia.setAttribute('id', 'myVideo');
            myLocalMedia.setAttribute('playsinline', true);
            myLocalMedia.className = 'mirror';
            myLocalMedia.autoplay = true;
            myLocalMedia.muted = true;
            myLocalMedia.volume = 0;
            myLocalMedia.controls = false;

            myVideoWrap.className = 'Camera';
            myVideoWrap.setAttribute('id', 'myVideoWrap');

            // add elements to video wrap div
            myVideoWrap.appendChild(myVideoNavBar);
            myVideoWrap.appendChild(myVideoAvatarImage);
            myVideoWrap.appendChild(myLocalMedia);
            myVideoWrap.appendChild(myPitchMeter);
            myVideoWrap.appendChild(myVideoPeerName);

            createVideoLoadingSpinner(myVideoWrap, myLocalMedia);
            createGestureHandProgress(myVideoWrap);

            videoMediaContainer.appendChild(myVideoWrap);
            elemDisplay(myVideoWrap, false);

            logStreamSettingsInfo('localVideoMediaStream', stream);
            attachMediaStream(myLocalMedia, stream);
            watchSettingsVideoPreview(myLocalMedia);
            syncGestureHandRaise();

            adaptAspectRatio();

            handleVideoToggleMirror(myLocalMedia.id, myVideoMirrorBtn.id);

            isVideoFullScreenSupported && handleVideoPlayerFs(myLocalMedia.id, myVideoFullScreenBtn.id);

            handleFileDragAndDrop(myLocalMedia.id, myPeerId, true);

            buttons.local.showSnapShotBtn && handleVideoToImg(myLocalMedia.id, myVideoToImgBtn.id);

            buttons.local.showVideoCircleBtn && handleVideoPrivacyBtn(myLocalMedia.id, myPrivacyBtn.id);

            buttons.local.showVideoFocusBtn && handleVideoFocusMode(myVideoFocusBtn, myVideoWrap, myLocalMedia);

            handleVideoPinUnpin(myLocalMedia.id, myVideoPinBtn.id, myVideoWrap.id, myLocalMedia.id);

            if (showVideoPipBtn && buttons.local.showVideoPipBtn)
                handlePictureInPicture(myVideoPiPBtn.id, myLocalMedia.id, myPeerId);

            ZOOM_IN_OUT_ENABLED &&
                handleVideoZoomInOut(
                    myVideoStatusIcon.id,
                    myVideoWrap.id,
                    myVideoZoomInBtn.id,
                    myVideoZoomOutBtn.id,
                    myLocalMedia.id
                );

            refreshMyVideoStatus(stream);

            if (!useVideo) {
                elemDisplay(myVideoAvatarImage, true, 'block');
                const spinner = myVideoWrap.querySelector('.video-loading-spinner');
                if (spinner) elemDisplay(spinner, false);
                setMediaButtonsClass([
                    { element: myVideoStatusIcon, status: false, mediaType: 'video' },
                    { element: videoBtn, status: false, mediaType: 'video' },
                ]);
                if (!isMobileDevice) {
                    setTippy(myVideoStatusIcon, 'My video is disabled', 'bottom');
                }
            }

            if (!useAudio) {
                setMediaButtonsClass([
                    { element: myAudioStatusIcon, status: false, mediaType: 'audio' },
                    { element: audioBtn, status: false, mediaType: 'audio' },
                ]);
                if (!isMobileDevice) {
                    setTippy(myAudioStatusIcon, 'My audio is disabled', 'bottom');
                }
            }
            break;
        case 'screen':
            //alert('local screen');
            console.log('SETUP LOCAL SCREEN STREAM');

            // local screen elements
            const myScreenWrap = document.createElement('div');
            const myScreenMedia = document.createElement('video');

            // html elements
            const myScreenNavBar = document.createElement('div');
            const myScreenPeerName = document.createElement('p');
            const myScreenToImgBtn = document.createElement('button');
            const myScreenFullScreenBtn = document.createElement('button');
            const myScreenFocusBtn = document.createElement('button');
            const myScreenPinBtn = document.createElement('button');
            const myScreenZoomInBtn = document.createElement('button');
            const myScreenZoomOutBtn = document.createElement('button');
            const myScreenPiPBtn = document.createElement('button');
            const myScreenDrawingBtn = document.createElement('button');
            const myScreenCamLayoutBtn = document.createElement('button');
            const myScreenDropdownDiv = document.createElement('div');
            const myScreenDropdownBtn = document.createElement('button');
            const myScreenDropdownContent = document.createElement('div');
            const myScreenAvatarImage = document.createElement('img');

            // my screen peer name
            myScreenPeerName.setAttribute('id', 'myScreenPeerName');
            myScreenPeerName.className = 'videoPeerName notranslate fadein';
            myScreenPeerName.innerText = myPeerName + ' (me)';
            setPresenterBadge(myScreenPeerName, isPresenter);

            // my screen to image
            myScreenToImgBtn.setAttribute('id', 'myScreenToImgBtn');
            myScreenToImgBtn.className = className.snapShot;

            // my screen full screen mode
            myScreenFullScreenBtn.setAttribute('id', 'myScreenFullScreenBtn');
            myScreenFullScreenBtn.className = className.fullScreen;

            // my screen zoomIn/Out
            myScreenZoomInBtn.setAttribute('id', 'myScreenZoomInBtn');
            myScreenZoomInBtn.className = className.zoomIn;
            myScreenZoomOutBtn.setAttribute('id', 'myScreenZoomOutBtn');
            myScreenZoomOutBtn.className = className.zoomOut;

            // my screen focus mode
            myScreenFocusBtn.setAttribute('id', 'myScreenFocusMode');
            myScreenFocusBtn.className = className.hideAll;

            // my screen Picture in Picture
            myScreenPiPBtn.setAttribute('id', 'myScreenPiPBtn');
            myScreenPiPBtn.className = className.pip;

            // my screen pin/unpin button
            myScreenPinBtn.setAttribute('id', 'myScreenPinBtn');
            myScreenPinBtn.className = className.pinUnpin;

            myScreenDrawingBtn.setAttribute('id', 'myScreenDrawingBtn');
            myScreenDrawingBtn.className = 'fas fa-pencil-alt';
            myScreenDrawingBtn.setAttribute('aria-label', 'Enable screen drawing');
            myScreenDrawingBtn.setAttribute('aria-pressed', 'false');

            myScreenCamLayoutBtn.setAttribute('id', 'myScreenCamLayoutBtn');
            myScreenCamLayoutBtn.className = className.screenCamLayout;
            myScreenCamLayoutBtn.setAttribute('aria-label', 'Toggle camera layout');

            // no mobile devices
            if (!isMobileDevice) {
                setTippy(myScreenToImgBtn, 'Take a snapshot', 'bottom');
                setTippy(myScreenFullScreenBtn, 'Full screen mode', 'bottom');
                setTippy(myScreenZoomInBtn, 'Zoom in screen', 'bottom');
                setTippy(myScreenZoomOutBtn, 'Zoom out screen', 'bottom');
                setTippy(myScreenPiPBtn, 'Toggle picture in picture', 'bottom');
                setTippy(myScreenFocusBtn, 'Toggle Focus mode', 'bottom');
                setTippy(myScreenPinBtn, 'Toggle Pin screen', 'bottom');
                setTippy(myScreenDrawingBtn, 'Enable screen drawing', 'bottom');
                setTippy(myScreenCamLayoutBtn, 'Toggle camera layout', 'bottom');
            }

            // my screen avatar image
            myScreenAvatarImage.setAttribute('id', 'myScreenAvatarImage');
            myScreenAvatarImage.className = 'videoAvatarImage'; // pulsate

            // my screen nav bar
            myScreenNavBar.className = 'navbar fadein';

            myScreenDropdownDiv.className = 'navbar-dropdown';
            myScreenDropdownBtn.id = 'myScreenDropdownBtn';
            myScreenDropdownBtn.className = 'fas fa-ellipsis-vertical';
            myScreenDropdownBtn.setAttribute('aria-label', 'More options');
            myScreenDropdownContent.className = 'navbar-dropdown-content';

            !isMobileDevice &&
                myScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(myScreenPinBtn, 'Pin Screen', 'compact')
                );
            buttons.local.showVideoFocusBtn &&
                myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenFocusBtn, 'Focus Mode'));
            buttons.local.showSnapShotBtn &&
                myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenToImgBtn, 'Take Snapshot'));
            myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenDrawingBtn, 'Draw on Screen'));
            myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenCamLayoutBtn, 'Camera Layout'));
            myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenPiPBtn, 'Picture in Picture'));
            if (buttons.local.showZoomInOutBtn) {
                myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenZoomInBtn, 'Zoom In'));
                myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenZoomOutBtn, 'Zoom Out'));
            }
            isVideoFullScreenSupported &&
                myScreenDropdownContent.appendChild(createResponsiveDropdownItem(myScreenFullScreenBtn, 'Full Screen'));

            myScreenDropdownDiv.appendChild(myScreenDropdownBtn);
            document.body.appendChild(myScreenDropdownContent);
            myScreenDropdownBtn._dropdownContent = myScreenDropdownContent;
            handleDropdownEvents(myScreenDropdownDiv, myScreenDropdownBtn, myScreenDropdownContent);

            // attach to screen nav bar
            appendPinButton(myScreenNavBar, myScreenPinBtn);

            buttons.local.showVideoFocusBtn && myScreenNavBar.appendChild(myScreenFocusBtn);

            buttons.local.showSnapShotBtn && myScreenNavBar.appendChild(myScreenToImgBtn);

            myScreenNavBar.appendChild(myScreenDrawingBtn);

            myScreenNavBar.appendChild(myScreenCamLayoutBtn);

            myScreenNavBar.appendChild(myScreenPiPBtn);

            if (buttons.local.showZoomInOutBtn) {
                myScreenNavBar.appendChild(myScreenZoomInBtn);
                myScreenNavBar.appendChild(myScreenZoomOutBtn);
            }

            isVideoFullScreenSupported && myScreenNavBar.appendChild(myScreenFullScreenBtn);

            myScreenNavBar.appendChild(myScreenDropdownDiv);

            myScreenMedia.setAttribute('id', 'myScreen');
            myScreenMedia.setAttribute('playsinline', true);
            myScreenMedia.style.objectFit = 'contain';
            myScreenMedia.className = '';
            myScreenMedia.autoplay = true;
            myScreenMedia.muted = true;
            myScreenMedia.volume = 0;
            myScreenMedia.controls = false;

            myScreenWrap.className = 'Screen';
            myScreenWrap.setAttribute('id', 'myScreenWrap');

            // add elements to screen wrap div
            myScreenWrap.appendChild(myScreenNavBar);
            myScreenWrap.appendChild(myScreenAvatarImage);
            myScreenWrap.appendChild(myScreenMedia);
            myScreenWrap.appendChild(myScreenPeerName);

            createVideoLoadingSpinner(myScreenWrap, myScreenMedia);

            videoMediaContainer.appendChild(myScreenWrap);
            // Show my screen tile immediately when created
            elemDisplay(myScreenWrap, true, 'inline-block');

            logStreamSettingsInfo('localScreenMediaStream', stream);
            attachMediaStream(myScreenMedia, stream);

            const myScreenDrawing = VideoDrawingOverlay.getOrCreate(myPeerId, myScreenWrap, myScreenMedia);
            myScreenDrawing.bindControls(myScreenDrawingBtn);

            handleScreenCameraLayoutBtn(myScreenCamLayoutBtn);

            adaptAspectRatio();

            buttons.local.showSnapShotBtn && handleVideoToImg(myScreenMedia.id, myScreenToImgBtn.id);

            isVideoFullScreenSupported && handleVideoPlayerFs(myScreenMedia.id, myScreenFullScreenBtn.id);

            buttons.local.showVideoFocusBtn && handleVideoFocusMode(myScreenFocusBtn, myScreenWrap, myScreenMedia);

            handleVideoPinUnpin(myScreenMedia.id, myScreenPinBtn.id, myScreenWrap.id, myScreenMedia.id, true);

            // Mobile uses the screen-stage layout instead of pinning the screen
            !isMobileDevice && myScreenPinBtn.click();

            if (showVideoPipBtn && buttons.local.showVideoPipBtn)
                handlePictureInPicture(myScreenPiPBtn.id, myScreenMedia.id, myPeerId);

            ZOOM_IN_OUT_ENABLED &&
                handleVideoZoomInOut(
                    '',
                    myScreenWrap.id,
                    myScreenZoomInBtn.id,
                    myScreenZoomOutBtn.id,
                    myScreenMedia.id
                );
            break;
        case 'audio':
            //alert('local audio');
            console.log('SETUP LOCAL AUDIO STREAM');
            // handle remote audio elements
            const localAudioWrap = document.createElement('div');
            const localAudioMedia = document.createElement('audio');
            localAudioMedia.id = 'myAudio';
            localAudioMedia.controls = false;
            localAudioMedia.autoplay = true;
            localAudioMedia.muted = true;
            localAudioMedia.volume = 0;
            localAudioWrap.appendChild(localAudioMedia);
            audioMediaContainer.appendChild(localAudioWrap);
            logStreamSettingsInfo('localAudioMediaStream', stream);
            attachMediaStream(localAudioMedia, stream);
            refreshMyAudioStatus(stream);
            break;
        default:
            break;
    }
}

/**
 * Check if screen is shared on join room
 */
function checkShareScreen() {
    if (!isMobileDevice && isScreenEnabled && isScreenSharingSupported && buttons.main.showScreenBtn) {
        playSound('newMessage');
        // screenShareBtn.click(); // Chrome - Opera - Edge - Brave
        // handle error: getDisplayMedia requires transient activation from a user gesture on Safari - FireFox
        Swal.fire({
            background: swBg,
            position: 'center',
            icon: 'question',
            title: 'Screen/Window',
            text: 'Do you want to share your screen?',
            showDenyButton: true,
            confirmButtonText: `Yes`,
            denyButtonText: `No`,
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        }).then((result) => {
            if (result.isConfirmed) {
                screenShareBtn.click();
            }
        });
    }
}

/**
 * Open chat on Join
 */
function checkChatOnJoin() {
    if (chat) {
        chatRoomBtn.click();
    }
}

/**
 * Load Remote Media Stream obj
 * @param {MediaStream} stream media stream audio - video
 * @param {object} peers all peers info connected to the same room
 * @param {string} peer_id socket.id
 */
async function loadRemoteMediaStream(stream, peers, peer_id, kind) {
    // get data from peers obj
    console.log('REMOTE PEER INFO', peers[peer_id]);

    const peer_name = peers[peer_id]['peer_name'];
    const peer_avatar = peers[peer_id]['peer_avatar'];
    const peer_audio = peers[peer_id]['peer_audio'];
    const peer_video = peers[peer_id]['peer_video'];
    const peer_video_status = peers[peer_id]['peer_video_status'];
    const peer_audio_status = peers[peer_id]['peer_audio_status'];
    const peer_screen_status = peers[peer_id]['peer_screen_status'];
    const peer_hand_status = peers[peer_id]['peer_hand_status'];
    const peer_rec_status = peers[peer_id]['peer_rec_status'];
    const peer_privacy_status = peers[peer_id]['peer_privacy_status'];
    const peer_presenter = peers[peer_id]['peer_presenter'];

    if (stream) console.log('LOAD REMOTE MEDIA STREAM TRACKS - PeerName:[' + peer_name + ']', stream.getTracks());

    switch (kind) {
        case 'video':
            // alert('remote video');
            console.log('SETUP REMOTE VIDEO STREAM');

            // handle remote video elements
            const remoteVideoWrap = document.createElement('div');
            const remoteMedia = document.createElement('video');

            // html elements
            const remoteVideoNavBar = document.createElement('div');
            const remotePeerName = document.createElement('p');
            const remoteHandStatusIcon = document.createElement('button');
            const remoteVideoStatusIcon = document.createElement('button');
            const remoteAudioStatusIcon = document.createElement('button');
            const remoteVideoAudioUrlBtn = document.createElement('button');
            const remoteFileShareBtn = document.createElement('button');
            const remotePrivateMsgBtn = document.createElement('button');
            const remoteGeoLocationBtn = document.createElement('button');
            const remotePeerKickOut = document.createElement('button');
            const remotePeerBan = document.createElement('button');
            const remoteVideoToImgBtn = document.createElement('button');
            const remoteVideoFullScreenBtn = document.createElement('button');
            const remoteVideoPinBtn = document.createElement('button');
            const remoteVideoFocusBtn = document.createElement('button');
            const remoteVideoMirrorBtn = document.createElement('button');
            const remoteVideoZoomInBtn = document.createElement('button');
            const remoteVideoZoomOutBtn = document.createElement('button');
            const remoteVideoPiPBtn = document.createElement('button');
            const remoteVideoAvatarImage = document.createElement('img');
            const remotePitchMeter = document.createElement('div');
            const remotePitchBar = document.createElement('div');
            const remoteAudioVolume = document.createElement('input');
            const remoteDropdownDiv = document.createElement('div');
            const remoteDropdownBtn = document.createElement('button');
            const remoteDropdownContent = document.createElement('div');

            // remote peer name element
            remotePeerName.setAttribute('id', peer_id + '_name');
            remotePeerName.className = 'videoPeerName notranslate fadein';
            setPresenterBadge(remotePeerName, peer_presenter);

            const peerVideoText = document.createTextNode(peer_name);
            remotePeerName.appendChild(peerVideoText);

            // remote hand status element
            remoteHandStatusIcon.setAttribute('id', peer_id + '_handStatus');
            remoteHandStatusIcon.style.setProperty('color', '#FFD700');
            remoteHandStatusIcon.className = className.handPulsate;

            // remote video status element
            remoteVideoStatusIcon.setAttribute('id', peer_id + '_videoStatus');
            remoteVideoStatusIcon.className = className.videoOn;
            remoteVideoStatusIcon.style.cursor = 'default';

            // remote audio status element
            remoteAudioStatusIcon.setAttribute('id', peer_id + '_audioStatus');
            remoteAudioStatusIcon.className = className.audioOn;
            remoteAudioStatusIcon.style.cursor = 'default';

            // remote audio volume element
            remoteAudioVolume.setAttribute('id', peer_id + '_audioVolume');
            remoteAudioVolume.type = 'range';
            remoteAudioVolume.min = 0;
            remoteAudioVolume.max = 100;
            remoteAudioVolume.value = 100;

            // remote private message
            remotePrivateMsgBtn.setAttribute('id', peer_id + '_privateMsg');
            remotePrivateMsgBtn.className = className.msgPrivate;

            // remote geo location
            remoteGeoLocationBtn.setAttribute('id', peer_id + '_geoLocation');
            remoteGeoLocationBtn.className = className.geoLocation;

            // remote share file
            remoteFileShareBtn.setAttribute('id', peer_id + '_shareFile');
            remoteFileShareBtn.className = className.shareFile;

            // remote peer YouTube video
            remoteVideoAudioUrlBtn.setAttribute('id', peer_id + '_videoAudioUrl');
            remoteVideoAudioUrlBtn.className = className.shareVideoAudio;

            // my video to image
            remoteVideoToImgBtn.setAttribute('id', peer_id + '_snapshot');
            remoteVideoToImgBtn.className = className.snapShot;

            // remote peer kick out
            remotePeerKickOut.setAttribute('id', peer_id + '_kickOut');
            remotePeerKickOut.className = className.kickOut;
            remotePeerKickOut.setAttribute('aria-label', 'Eject participant');

            // remote peer ban
            remotePeerBan.setAttribute('id', peer_id + '_ban');
            remotePeerBan.className = className.ban;
            remotePeerBan.setAttribute('aria-label', 'Ban participant');

            // remote video zoomIn/Out
            remoteVideoZoomInBtn.setAttribute('id', peer_id + 'videoZoomIn');
            remoteVideoZoomInBtn.className = className.zoomIn;
            remoteVideoZoomOutBtn.setAttribute('id', peer_id + 'videoZoomOut');
            remoteVideoZoomOutBtn.className = className.zoomOut;

            // remote video Picture in Picture
            remoteVideoPiPBtn.setAttribute('id', peer_id + 'videoPIP');
            remoteVideoPiPBtn.className = className.pip;

            // remote video full screen mode
            remoteVideoFullScreenBtn.setAttribute('id', peer_id + '_fullScreen');
            remoteVideoFullScreenBtn.className = className.fullScreen;

            // remote video pin/unpin button
            remoteVideoPinBtn.setAttribute('id', peer_id + '_pinUnpin');
            remoteVideoPinBtn.className = className.pinUnpin;

            // remote video hide all button
            remoteVideoFocusBtn.setAttribute('id', peer_id + '_focusMode');
            remoteVideoFocusBtn.className = className.hideAll;

            // remote video toggle mirror
            remoteVideoMirrorBtn.setAttribute('id', peer_id + '_toggleMirror');
            remoteVideoMirrorBtn.className = className.mirror;

            // tooltips for navbar buttons only (not dropdown items)
            if (!isMobileDevice) {
                setTippy(remotePeerName, 'Participant name', 'bottom');
                setTippy(remoteHandStatusIcon, 'Participant hand is raised', 'bottom');
                setTippy(remoteVideoStatusIcon, 'Participant video is on', 'bottom');
                setTippy(remoteAudioStatusIcon, 'Participant audio is on', 'bottom');
                setTippy(remoteAudioVolume, 'Volume', 'top');
                setTippy(remoteVideoToImgBtn, 'Take a snapshot', 'bottom');
                setTippy(remoteVideoPiPBtn, 'Toggle picture in picture', 'bottom');
                setTippy(remoteVideoPinBtn, 'Toggle Pin video', 'bottom');
                setTippy(remoteVideoFocusBtn, 'Toggle Focus mode', 'bottom');
            }

            // my video avatar image
            remoteVideoAvatarImage.setAttribute('id', peer_id + '_avatar');
            remoteVideoAvatarImage.className = 'videoAvatarImage'; // pulsate

            // remote pitch meter
            remotePitchMeter.setAttribute('id', peer_id + '_pitch');
            remotePitchBar.setAttribute('id', peer_id + '_pitch_bar');
            remotePitchMeter.className = 'speechbar';
            remotePitchBar.className = 'bar';
            remotePitchBar.style.height = '1%';

            remotePitchMeter.appendChild(remotePitchBar);

            // remote video nav bar
            remoteVideoNavBar.className = 'navbar fadein';

            // remote dropdown menu (replaces old expand-video)
            remoteDropdownDiv.className = 'navbar-dropdown';
            remoteDropdownBtn.id = peer_id + '_videoDropdownBtn';
            remoteDropdownBtn.className = 'fas fa-ellipsis-vertical';
            remoteDropdownBtn.setAttribute('aria-label', 'More options');
            remoteDropdownContent.className = 'navbar-dropdown-content';

            // Build dropdown items
            // Also added when the peer has no mic yet: it can get one later (retry after a blocked permission)
            if (!isMobileDevice && buttons.remote.showAudioVolume) {
                const volumeItem = createResponsiveDropdownRangeItem(remoteAudioVolume, 'Volume', 'fa-volume-high');
                if (!peer_audio) {
                    volumeItem.style.display = 'none';
                    remoteAudioVolume._dropdownItem = volumeItem;
                }
                remoteDropdownContent.appendChild(volumeItem);
            }
            !isMobileDevice &&
                remoteDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteVideoPinBtn, 'Pin Video', 'compact')
                );
            buttons.remote.showVideoFocusBtn &&
                remoteDropdownContent.appendChild(createResponsiveDropdownItem(remoteVideoFocusBtn, 'Focus Mode'));
            if (showVideoPipBtn && buttons.remote.showVideoPipBtn) {
                remoteDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteVideoPiPBtn, 'Picture in Picture')
                );
            }
            buttons.remote.showSnapShotBtn &&
                remoteDropdownContent.appendChild(createResponsiveDropdownItem(remoteVideoToImgBtn, 'Take Snapshot'));
            remoteDropdownContent.appendChild(
                createDropdownItem(remoteVideoMirrorBtn, 'Mirror', remoteDropdownContent, null, () =>
                    remoteMedia.classList.contains('mirror')
                )
            );
            isVideoFullScreenSupported &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteVideoFullScreenBtn, 'Full Screen', remoteDropdownContent)
                );
            if (buttons.remote.showZoomInOutBtn) {
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteVideoZoomInBtn, 'Zoom In', remoteDropdownContent)
                );
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteVideoZoomOutBtn, 'Zoom Out', remoteDropdownContent)
                );
            }
            buttons.remote.showPrivateMessageBtn &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remotePrivateMsgBtn, 'Private Message', remoteDropdownContent)
                );
            buttons.remote.showGeoLocationBtn &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteGeoLocationBtn, 'Geo Location', remoteDropdownContent)
                );
            buttons.remote.showFileShareBtn &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteFileShareBtn, 'Send File', remoteDropdownContent)
                );
            buttons.remote.showShareVideoAudioBtn &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remoteVideoAudioUrlBtn, 'Send Video/Audio', remoteDropdownContent)
                );
            buttons.remote.showKickOutBtn &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remotePeerKickOut, 'Eject participant', remoteDropdownContent, 'red')
                );
            buttons.remote.showKickOutBtn &&
                isBanEnabled &&
                remoteDropdownContent.appendChild(
                    createDropdownItem(remotePeerBan, 'Ban participant', remoteDropdownContent, 'red')
                );

            remoteDropdownDiv.appendChild(remoteDropdownBtn);
            // Append dropdown content to body so it escapes overflow:hidden on .Camera
            document.body.appendChild(remoteDropdownContent);
            // Store reference for cleanup on peer removal
            remoteDropdownBtn._dropdownContent = remoteDropdownContent;

            handleDropdownEvents(remoteDropdownDiv, remoteDropdownBtn, remoteDropdownContent);

            // attach to remote video nav bar
            appendPinButton(remoteVideoNavBar, remoteVideoPinBtn);

            buttons.remote.showVideoFocusBtn && remoteVideoNavBar.appendChild(remoteVideoFocusBtn);

            if (showVideoPipBtn && buttons.remote.showVideoPipBtn) remoteVideoNavBar.appendChild(remoteVideoPiPBtn);

            buttons.remote.showSnapShotBtn && remoteVideoNavBar.appendChild(remoteVideoToImgBtn);

            remoteVideoNavBar.appendChild(remoteVideoStatusIcon);
            remoteVideoNavBar.appendChild(remoteAudioStatusIcon);

            // Disabled audio volume control on Mobile devices
            if (!isMobileDevice && buttons.remote.showAudioVolume) {
                if (!peer_audio) remoteAudioVolume.style.display = 'none';
                remoteVideoNavBar.appendChild(remoteAudioVolume);
            }
            remoteVideoNavBar.appendChild(remoteHandStatusIcon);

            remoteVideoNavBar.appendChild(remoteDropdownDiv);

            remoteMedia.setAttribute('id', peer_id + '___video');
            remoteMedia.setAttribute('playsinline', true);
            remoteMedia.autoplay = true;
            remoteMedia.muted = true; // audio is handled by a separate <audio> element; muting allows autoplay on Safari
            remoteMediaControls = isMobileDevice ? false : remoteMediaControls;
            remoteMedia.style.objectFit = 'var(--video-object-fit)';
            remoteMedia.style.name = peer_id + '_typeCam';
            remoteMedia.controls = remoteMediaControls;

            remoteVideoWrap.className = 'Camera';
            remoteVideoWrap.setAttribute('id', peer_id + '_videoWrap');
            remoteVideoWrap.style.display = isHideALLVideosActive ? 'none' : 'block';

            // add elements to videoWrap div
            remoteVideoWrap.appendChild(remoteVideoNavBar);
            remoteVideoWrap.appendChild(remoteVideoAvatarImage);
            remoteVideoWrap.appendChild(remotePitchMeter);
            remoteVideoWrap.appendChild(remoteMedia);
            remoteVideoWrap.appendChild(remotePeerName);

            createVideoLoadingSpinner(remoteVideoWrap, remoteMedia);

            // need later on disconnect or remove peers
            peerVideoMediaElements[remoteMedia.id] = remoteVideoWrap;

            // append all elements to videoMediaContainer
            videoMediaContainer.appendChild(remoteVideoWrap);
            observeVideoVisibility(peer_id, 'video', remoteVideoWrap);
            // attachMediaStream is a part of the adapter.js library
            attachMediaStream(remoteMedia, stream);
            // Explicitly play – required on mobile Safari where autoplay alone is not enough
            remoteMedia.play().catch(() => {});

            // resize video elements
            adaptAspectRatio();

            // handle video to image
            buttons.remote.showSnapShotBtn && handleVideoToImg(remoteMedia.id, remoteVideoToImgBtn.id, peer_id);

            // handle video pin/unpin
            handleVideoPinUnpin(remoteMedia.id, remoteVideoPinBtn.id, remoteVideoWrap.id, peer_id);

            // handle video focus mode
            handleVideoFocusMode(remoteVideoFocusBtn, remoteVideoWrap, remoteMedia);

            // handle video toggle mirror
            handleVideoToggleMirror(remoteMedia.id, remoteVideoMirrorBtn.id);

            // handle vide picture in picture
            if (showVideoPipBtn && buttons.remote.showVideoPipBtn)
                handlePictureInPicture(remoteVideoPiPBtn.id, remoteMedia.id, peer_id);

            // handle video zoomIn/Out
            ZOOM_IN_OUT_ENABLED &&
                handleVideoZoomInOut(
                    '',
                    remoteVideoWrap.id,
                    remoteVideoZoomInBtn.id,
                    remoteVideoZoomOutBtn.id,
                    remoteMedia.id,
                    peer_id
                );

            // handle video full screen mode
            isVideoFullScreenSupported && handleVideoPlayerFs(remoteMedia.id, remoteVideoFullScreenBtn.id, peer_id);

            // handle file share drag and drop
            handleFileDragAndDrop(remoteMedia.id, peer_id);

            // handle kick out button event
            buttons.remote.showKickOutBtn && handlePeerKickOutBtn(peer_id);
            buttons.remote.showKickOutBtn && isBanEnabled && handlePeerBanBtn(peer_id);

            // set video privacy true
            peer_privacy_status && setVideoPrivacyStatus(remoteMedia.id, peer_privacy_status);

            // refresh remote peers avatar name
            setPeerAvatarImgName(remoteVideoAvatarImage.id, peer_name, peer_avatar);
            // refresh remote peers hand icon status and title
            setPeerHandStatus(peer_id, peer_name, peer_hand_status);
            // refresh remote peers video icon status and title
            setPeerVideoStatus(peer_id, peer_video_status);
            // refresh remote peers audio icon status and title
            setPeerAudioStatus(peer_id, peer_audio_status);
            // handle remote peers audio on-off
            handlePeerAudioBtn(peer_id);
            // handle remote peers video on-off
            handlePeerVideoBtn(peer_id);

            // handle remote geo location
            buttons.remote.showGeoLocationBtn && handlePeerGeoLocation(peer_id, peer_name);
            // handle remote private messages
            buttons.remote.showPrivateMessageBtn && handlePeerPrivateMsg(peer_id, peer_name, remotePrivateMsgBtn.id);
            // handle remote send file
            buttons.remote.showFileShareBtn && handlePeerSendFile(peer_id, remoteFileShareBtn.id);
            // handle remote video - audio URL
            buttons.remote.showShareVideoAudioBtn && handlePeerVideoAudioUrl(peer_id, remoteVideoAudioUrlBtn.id);

            // show status menu
            toggleClassElements('statusMenu', 'inline');

            // notify if peer started to recording own screen + audio
            if (peer_rec_status) notifyRecording(peer_id, peer_name, peer_avatar, 'Started');

            // Handle different video/screen states
            if (!peer_video_status && !peer_screen_status) {
                // Camera OFF, Screen OFF - show avatar
                console.log('[LOAD REMOTE] Camera OFF, Screen OFF - showing avatar');
                videoIsOff();
            } else if (!peer_video_status && peer_screen_status) {
                // Camera OFF, Screen ON - show avatar on video tile, screen tile will be created when track arrives
                console.log('[LOAD REMOTE] Camera OFF, Screen ON - showing avatar, waiting for screen track');
                videoIsOff();
            } else if (peer_video_status && !peer_screen_status) {
                // Camera ON, Screen OFF - video track will show
                console.log('[LOAD REMOTE] Camera ON, Screen OFF - video track active');
                // Avatar hidden by default, video track will display
            } else {
                // Both camera and screen on
                console.log('[LOAD REMOTE] Both Camera and Screen ON');
            }

            function videoIsOff() {
                displayElements([
                    { element: remoteMedia, display: false },
                    { element: remoteVideoAvatarImage, display: true, mode: 'block' },
                ]);
                setMediaButtonsClass([{ element: remoteVideoStatusIcon, status: false, mediaType: 'video' }]);
                const spinner = remoteVideoWrap.querySelector('.video-loading-spinner');
                if (spinner) elemDisplay(spinner, false);
            }
            break;
        case 'screen':
            console.log('SETUP REMOTE SCREEN STREAM');

            // Remote screen elements
            const remoteScreenWrap = document.createElement('div');
            const remoteScreenMedia = document.createElement('video');

            // html elements
            const remoteScreenNavBar = document.createElement('div');
            const remoteScreenPeerName = document.createElement('p');
            const remoteScreenToImgBtn = document.createElement('button');
            const remoteScreenFullScreenBtn = document.createElement('button');
            const remoteScreenPinBtn = document.createElement('button');
            const remoteScreenFocusBtn = document.createElement('button');
            const remoteScreenZoomInBtn = document.createElement('button');
            const remoteScreenZoomOutBtn = document.createElement('button');
            const remoteScreenPiPBtn = document.createElement('button');
            const remoteScreenVideoAudioUrlBtn = document.createElement('button');
            const remoteScreenFileShareBtn = document.createElement('button');
            const remoteScreenPrivateMsgBtn = document.createElement('button');
            const remoteScreenDrawingBtn = document.createElement('button');
            const remoteScreenCamLayoutBtn = document.createElement('button');
            const remoteScreenDropdownDiv = document.createElement('div');
            const remoteScreenDropdownBtn = document.createElement('button');
            const remoteScreenDropdownContent = document.createElement('div');
            const remoteScreenAvatarImage = document.createElement('img');
            // Shared tab/system audio volume (desktop only, like the mic volume): shown once that audio arrives
            const remoteScreenAudioVolume =
                !isMobileDevice && buttons.remote.showAudioVolume ? document.createElement('input') : null;
            if (remoteScreenAudioVolume) {
                remoteScreenAudioVolume.setAttribute('id', peer_id + '_screenAudioVolume');
                remoteScreenAudioVolume.type = 'range';
                remoteScreenAudioVolume.min = 0;
                remoteScreenAudioVolume.max = 100;
                remoteScreenAudioVolume.value = 100;
            }

            // IDs and classes
            remoteScreenPeerName.setAttribute('id', peer_id + '_screen_name');
            remoteScreenPeerName.className = 'videoPeerName notranslate fadein';
            remoteScreenPeerName.appendChild(document.createTextNode(peer_name + ' (screen)'));
            setPresenterBadge(remoteScreenPeerName, peer_presenter);

            remoteScreenPrivateMsgBtn.setAttribute('id', peer_id + '_screen_privateMsg');
            remoteScreenPrivateMsgBtn.className = className.msgPrivate;

            remoteScreenFileShareBtn.setAttribute('id', peer_id + '_screen_shareFile');
            remoteScreenFileShareBtn.className = className.shareFile;

            remoteScreenVideoAudioUrlBtn.setAttribute('id', peer_id + '_screen_videoAudioUrl');
            remoteScreenVideoAudioUrlBtn.className = className.shareVideoAudio;

            remoteScreenToImgBtn.setAttribute('id', peer_id + '_screen_to_img');
            remoteScreenToImgBtn.className = className.snapShot;

            remoteScreenFullScreenBtn.setAttribute('id', peer_id + '_screen_fullScreen');
            remoteScreenFullScreenBtn.className = className.fullScreen;

            remoteScreenZoomInBtn.setAttribute('id', peer_id + 'screenZoomIn');
            remoteScreenZoomInBtn.className = className.zoomIn;
            remoteScreenZoomOutBtn.setAttribute('id', peer_id + 'screenZoomOut');
            remoteScreenZoomOutBtn.className = className.zoomOut;

            remoteScreenPiPBtn.setAttribute('id', peer_id + 'screenPIP');
            remoteScreenPiPBtn.className = className.pip;

            remoteScreenFocusBtn.setAttribute('id', peer_id + '_screen_focusMode');
            remoteScreenFocusBtn.className = className.hideAll;

            remoteScreenPinBtn.setAttribute('id', peer_id + '_screen_pinUnpin');
            remoteScreenPinBtn.className = className.pinUnpin;

            remoteScreenDrawingBtn.setAttribute('id', peer_id + '_screen_drawing');
            remoteScreenDrawingBtn.className = 'fas fa-pencil-alt';
            remoteScreenDrawingBtn.setAttribute('aria-label', 'Enable screen drawing');
            remoteScreenDrawingBtn.setAttribute('aria-pressed', 'false');

            remoteScreenCamLayoutBtn.setAttribute('id', peer_id + '_screen_camLayout');
            remoteScreenCamLayoutBtn.className = className.screenCamLayout;
            remoteScreenCamLayoutBtn.setAttribute('aria-label', 'Toggle camera layout');

            if (!isMobileDevice) {
                setTippy(remoteScreenPeerName, 'Participant screen', 'bottom');
                setTippy(remoteScreenVideoAudioUrlBtn, 'Send Video or Audio', 'bottom');
                setTippy(remoteScreenPrivateMsgBtn, 'Open private conversation', 'bottom');
                setTippy(remoteScreenFileShareBtn, 'Send file', 'bottom');
                setTippy(remoteScreenToImgBtn, 'Take a snapshot', 'bottom');
                setTippy(remoteScreenFullScreenBtn, 'Full screen mode', 'bottom');
                setTippy(remoteScreenZoomInBtn, 'Zoom in screen', 'bottom');
                setTippy(remoteScreenZoomOutBtn, 'Zoom out screen', 'bottom');
                setTippy(remoteScreenPiPBtn, 'Toggle picture in picture', 'bottom');
                setTippy(remoteScreenFocusBtn, 'Toggle Focus mode', 'bottom');
                setTippy(remoteScreenPinBtn, 'Toggle Pin screen', 'bottom');
                setTippy(remoteScreenDrawingBtn, 'Enable screen drawing', 'bottom');
                setTippy(remoteScreenCamLayoutBtn, 'Toggle camera layout', 'bottom');
            }

            remoteScreenAvatarImage.setAttribute('id', peer_id + '_screen_avatar');
            remoteScreenAvatarImage.className = 'videoAvatarImage';

            remoteScreenNavBar.className = 'navbar fadein';

            remoteScreenDropdownDiv.className = 'navbar-dropdown';
            remoteScreenDropdownBtn.id = peer_id + '_screenDropdownBtn';
            remoteScreenDropdownBtn.className = 'fas fa-ellipsis-vertical';
            remoteScreenDropdownBtn.setAttribute('aria-label', 'More options');
            remoteScreenDropdownContent.className = 'navbar-dropdown-content';

            if (remoteScreenAudioVolume) {
                remoteScreenAudioVolume._dropdownItem = remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownRangeItem(remoteScreenAudioVolume, 'Screen audio volume', 'fa-desktop')
                );
            }
            !isMobileDevice &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenPinBtn, 'Pin Screen', 'compact')
                );
            buttons.remote.showVideoFocusBtn &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenFocusBtn, 'Focus Mode')
                );
            buttons.remote.showSnapShotBtn &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenToImgBtn, 'Take Snapshot')
                );
            remoteScreenDropdownContent.appendChild(
                createResponsiveDropdownItem(remoteScreenDrawingBtn, 'Draw on Screen')
            );
            remoteScreenDropdownContent.appendChild(
                createResponsiveDropdownItem(remoteScreenCamLayoutBtn, 'Camera Layout')
            );
            remoteScreenDropdownContent.appendChild(
                createResponsiveDropdownItem(remoteScreenPiPBtn, 'Picture in Picture')
            );
            if (buttons.remote.showZoomInOutBtn) {
                remoteScreenDropdownContent.appendChild(createResponsiveDropdownItem(remoteScreenZoomInBtn, 'Zoom In'));
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenZoomOutBtn, 'Zoom Out')
                );
            }
            isVideoFullScreenSupported &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenFullScreenBtn, 'Full Screen')
                );
            buttons.remote.showPrivateMessageBtn &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenPrivateMsgBtn, 'Private Message')
                );
            buttons.remote.showFileShareBtn &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenFileShareBtn, 'Send File')
                );
            buttons.remote.showShareVideoAudioBtn &&
                remoteScreenDropdownContent.appendChild(
                    createResponsiveDropdownItem(remoteScreenVideoAudioUrlBtn, 'Send Video/Audio')
                );

            remoteScreenDropdownDiv.appendChild(remoteScreenDropdownBtn);
            document.body.appendChild(remoteScreenDropdownContent);
            remoteScreenDropdownBtn._dropdownContent = remoteScreenDropdownContent;
            handleDropdownEvents(remoteScreenDropdownDiv, remoteScreenDropdownBtn, remoteScreenDropdownContent);

            appendPinButton(remoteScreenNavBar, remoteScreenPinBtn);

            buttons.remote.showVideoFocusBtn && remoteScreenNavBar.appendChild(remoteScreenFocusBtn);

            buttons.remote.showSnapShotBtn && remoteScreenNavBar.appendChild(remoteScreenToImgBtn);

            remoteScreenNavBar.appendChild(remoteScreenDrawingBtn);

            remoteScreenNavBar.appendChild(remoteScreenCamLayoutBtn);

            remoteScreenNavBar.appendChild(remoteScreenPiPBtn);
            if (buttons.remote.showZoomInOutBtn) {
                remoteScreenNavBar.appendChild(remoteScreenZoomInBtn);
                remoteScreenNavBar.appendChild(remoteScreenZoomOutBtn);
            }
            isVideoFullScreenSupported && remoteScreenNavBar.appendChild(remoteScreenFullScreenBtn);

            buttons.remote.showPrivateMessageBtn && remoteScreenNavBar.appendChild(remoteScreenPrivateMsgBtn);
            buttons.remote.showFileShareBtn && remoteScreenNavBar.appendChild(remoteScreenFileShareBtn);
            buttons.remote.showShareVideoAudioBtn && remoteScreenNavBar.appendChild(remoteScreenVideoAudioUrlBtn);

            if (remoteScreenAudioVolume) {
                // Desktop icon tells it apart from the participant mic volume on the camera tile
                const screenAudioIcon = document.createElement('i');
                screenAudioIcon.className = 'fas fa-desktop';
                remoteScreenAudioVolume._barItem = document.createElement('span');
                remoteScreenAudioVolume._barItem.className = 'screen-audio-volume navbar-secondary-action';
                remoteScreenAudioVolume._barItem.append(screenAudioIcon, remoteScreenAudioVolume);
                remoteScreenNavBar.appendChild(remoteScreenAudioVolume._barItem);
                setTippy(remoteScreenAudioVolume._barItem, 'Screen audio volume', 'top');
            }

            remoteScreenNavBar.appendChild(remoteScreenDropdownDiv);

            remoteScreenMedia.setAttribute('id', peer_id + '___screen');
            remoteScreenMedia.setAttribute('playsinline', true);
            remoteScreenMedia.autoplay = true;
            remoteScreenMedia.muted = true; // audio is handled by a separate <audio> element; muting allows autoplay on Safari
            remoteScreenMedia.controls = remoteMediaControls;
            remoteScreenMedia.style.objectFit = 'contain';
            remoteScreenMedia.style.name = peer_id + '_typeScreen';

            remoteScreenWrap.className = 'Screen';
            remoteScreenWrap.setAttribute('id', peer_id + '_screenWrap');
            remoteScreenWrap.style.display = isHideALLVideosActive ? 'none' : 'block';

            remoteScreenWrap.appendChild(remoteScreenNavBar);
            remoteScreenWrap.appendChild(remoteScreenAvatarImage);
            remoteScreenWrap.appendChild(remoteScreenMedia);
            remoteScreenWrap.appendChild(remoteScreenPeerName);

            createVideoLoadingSpinner(remoteScreenWrap, remoteScreenMedia);

            // need later on disconnect or remove peers
            peerScreenMediaElements[remoteScreenMedia.id] = remoteScreenWrap;

            videoMediaContainer.appendChild(remoteScreenWrap);
            attachMediaStream(remoteScreenMedia, stream);
            observeVideoVisibility(peer_id, 'screen', remoteScreenWrap);
            const remoteScreenDrawing = VideoDrawingOverlay.getOrCreate(peer_id, remoteScreenWrap, remoteScreenMedia);
            remoteScreenDrawing.bindControls(remoteScreenDrawingBtn);
            handleScreenCameraLayoutBtn(remoteScreenCamLayoutBtn);
            handleRemoteScreenAudioVolume(peer_id);
            isMobileDevice && ScreenTouchZoom.attach(remoteScreenWrap);
            // Explicitly play – required on mobile Safari where autoplay alone is not enough
            remoteScreenMedia.play().catch(() => {});
            adaptAspectRatio();

            // handle remote private messages
            buttons.remote.showPrivateMessageBtn &&
                handlePeerPrivateMsg(peer_id, peer_name, remoteScreenPrivateMsgBtn.id);
            // handle remote send file
            buttons.remote.showFileShareBtn && handlePeerSendFile(peer_id, remoteScreenFileShareBtn.id);
            // handle remote video - audio URL
            buttons.remote.showShareVideoAudioBtn && handlePeerVideoAudioUrl(peer_id, remoteScreenVideoAudioUrlBtn.id);

            // screen to image
            buttons.remote.showSnapShotBtn && handleVideoToImg(remoteScreenMedia.id, remoteScreenToImgBtn.id);

            // pin/unpin video
            handleVideoPinUnpin(remoteScreenMedia.id, remoteScreenPinBtn.id, remoteScreenWrap.id, peer_id, true);

            // handle video focus mode
            handleVideoFocusMode(remoteScreenFocusBtn, remoteScreenWrap, remoteScreenMedia);

            // pin video on screen share (mobile uses the screen-stage layout instead)
            !isMobileDevice && remoteScreenPinBtn.click();

            if (showVideoPipBtn && buttons.remote.showVideoPipBtn)
                handlePictureInPicture(remoteScreenPiPBtn.id, remoteScreenMedia.id, peer_id);

            ZOOM_IN_OUT_ENABLED &&
                handleVideoZoomInOut(
                    '',
                    remoteScreenWrap.id,
                    remoteScreenZoomInBtn.id,
                    remoteScreenZoomOutBtn.id,
                    remoteScreenMedia.id,
                    peer_id
                );

            isVideoFullScreenSupported &&
                handleVideoPlayerFs(remoteScreenMedia.id, remoteScreenFullScreenBtn.id, peer_id);
            break;
        case 'audio':
            // alert('remote audio');
            console.log('SETUP REMOTE AUDIO STREAM');
            // handle remote audio elements
            const remoteAudioWrap = document.createElement('div');
            const remoteAudioMedia = document.createElement('audio');
            const remoteAudioVolumeId = peer_id + '_audioVolume';
            const remoteAudioVolumeEl = getId(remoteAudioVolumeId);
            remoteAudioMedia.id = peer_id + '___audio';
            remoteAudioMedia.volume = 1.0;
            remoteAudioMedia.dataset.peerVolume = 1;
            remoteAudioMedia.autoplay = true;
            remoteAudioMedia.controls = false;

            if (!hasAudioTrack(stream)) {
                remoteAudioMedia.muted = true;
            }

            remoteAudioWrap.appendChild(remoteAudioMedia);
            audioMediaContainer.appendChild(remoteAudioWrap);
            attachMediaStream(remoteAudioMedia, stream);
            peerAudioMediaElements[remoteAudioMedia.id] = remoteAudioWrap;
            applyOutputVolume(remoteAudioMedia);

            remoteAudioMedia._peerName = peer_name;
            // Remote audio is never paused on purpose, so a pause means the browser interrupted it
            // (iOS call/Siri, autoplay policy). Detaching the element also pauses it: skip that case.
            remoteAudioMedia.addEventListener('pause', () => {
                if (!remoteAudioMedia.isConnected || document.hidden || blockedAudioElements.has(remoteAudioMedia)) {
                    return;
                }
                playRemoteAudio(remoteAudioMedia);
            });
            // autoplay alone fails silently when blocked (e.g. Safari with no active capture)
            playRemoteAudio(remoteAudioMedia);

            // Only wire volume control if the element exists
            if (remoteAudioVolumeEl && !isMobileDevice) {
                try {
                    handleAudioVolume(remoteAudioVolumeId, remoteAudioMedia.id);
                    elemDisplay(remoteAudioVolumeEl, peer_audio_status);
                } catch (e) {
                    console.warn('[AUDIO] handleAudioVolume failed for ' + peer_name, e);
                }
            }

            // Change audio output if supported and audioOutputSelect is present
            if (sinkId && audioOutputSelect && audioOutputSelect.value) {
                try {
                    await changeAudioDestination(remoteAudioMedia, false);
                } catch (e) {
                    console.warn('[AUDIO] changeAudioDestination failed for ' + peer_name, e);
                }
            }
            break;
        default:
            break;
    }
}

/**
 * Check if an incoming audio stream is the peer shared screen audio (sent apart from the mic)
 * @param {string} peer_id socket.id
 * @param {object} peerInfo peer info (extras carry the screen stream id)
 * @param {MediaStream} stream inbound stream
 * @returns {boolean}
 */
function isRemoteScreenAudio(peer_id, peerInfo, stream) {
    if (!stream) return false;
    const screenStreamId = peerInfo?.extras?.screen_stream_id;
    if (screenStreamId && screenStreamId === stream.id) return true;
    // Fallback: the screen video of the same stream already arrived
    const remoteScreen = getId(peer_id + '___screen');
    return !!remoteScreen?.srcObject && remoteScreen.srcObject.id === stream.id;
}

/**
 * Play the peer shared screen audio on its own element, so it has its own volume
 * @param {MediaStream} stream inbound stream
 * @param {string} peer_id socket.id
 * @param {string} peer_name peer name
 */
async function loadRemoteScreenAudio(stream, peer_id, peer_name) {
    let audio = getId(peer_id + '___screenAudio');
    if (!audio) {
        const wrap = document.createElement('div');
        audio = document.createElement('audio');
        audio.id = peer_id + '___screenAudio';
        audio.autoplay = true;
        audio.controls = false;
        audio.dataset.peerVolume = 1;
        wrap.appendChild(audio);
        audioMediaContainer.appendChild(wrap);
        // Same recovery as the mic audio: a pause is always the browser interrupting it
        audio.addEventListener('pause', () => {
            if (!audio.isConnected || document.hidden || blockedAudioElements.has(audio)) return;
            playRemoteAudio(audio);
        });
        if (sinkId && audioOutputSelect && audioOutputSelect.value) {
            try {
                await changeAudioDestination(audio, false);
            } catch (e) {
                console.warn('[AUDIO] changeAudioDestination failed for screen audio of ' + peer_name, e);
            }
        }
    }
    audio._peerName = peer_name;
    attachMediaStream(audio, new MediaStream(stream.getAudioTracks()));
    syncRemoteScreenAudioVolume(peer_id);
    playRemoteAudio(audio);
}

/**
 * Remove the peer shared screen audio element
 * @param {string} peer_id socket.id
 */
function removeRemoteScreenAudio(peer_id) {
    const audio = getId(peer_id + '___screenAudio');
    if (audio) {
        audio.parentNode.remove();
        audio.srcObject = null;
        blockedAudioElements.delete(audio);
        updateAudioUnlockPrompt();
        syncRecordingAudio();
    }
    syncRemoteScreenAudioVolume(peer_id);
}

/**
 * Wire the screen audio volume slider of a remote screen tile
 * @param {string} peer_id socket.id
 */
function handleRemoteScreenAudioVolume(peer_id) {
    const volume = getId(peer_id + '_screenAudioVolume');
    if (!volume) return;
    volume.style.maxWidth = '40px';
    volume.style.cursor = 'pointer';
    volume.addEventListener('input', () => syncRemoteScreenAudioVolume(peer_id));
    syncRemoteScreenAudioVolume(peer_id);
}

/**
 * Show the screen audio volume only while that audio plays, and apply its level.
 * The screen tile and its audio arrive and leave independently, in any order.
 * @param {string} peer_id socket.id
 */
function syncRemoteScreenAudioVolume(peer_id) {
    const volume = getId(peer_id + '_screenAudioVolume');
    if (!volume) return;
    const audio = getId(peer_id + '___screenAudio');
    if (volume._barItem) volume._barItem.style.display = audio ? '' : 'none';
    if (volume._dropdownItem) {
        // .navbar-dropdown-item forces display with !important
        audio
            ? volume._dropdownItem.style.removeProperty('display')
            : volume._dropdownItem.style.setProperty('display', 'none', 'important');
    }
    if (audio) {
        audio.dataset.peerVolume = volume.value / 100;
        applyOutputVolume(audio);
    }
}

/**
 * Create a dropdown item for the navbar dropdown menu
 * @param {HTMLElement} btnEl the button element to trigger the action
 * @param {string} label the text label for the dropdown item
 * @param {HTMLElement} dropdownContent the dropdown content panel (appended to body)
 * @param {string} [color] optional color for the button and label
 * @param {Function} [isActive] returns true when the item's toggle is on, refreshed on menu open
 */
function createDropdownItem(btnEl, label, dropdownContent, color, isActive) {
    const item = document.createElement('div');
    item.className = 'navbar-dropdown-item';
    if (typeof isActive === 'function') item._isActive = isActive;
    item.appendChild(btnEl);
    const span = document.createElement('span');
    span.textContent = label;
    item.appendChild(span);
    if (color) {
        btnEl.style.setProperty('color', color, 'important');
        span.style.setProperty('color', color, 'important');
    }
    let dispatching = false;
    item.addEventListener('click', (e) => {
        if (dispatching) return;
        e.stopPropagation();
        dispatching = true;
        btnEl.click();
        dispatching = false;
        if (dropdownContent) dropdownContent.classList.remove('show');
    });
    return item;
}

/**
 * Create a compact-menu proxy for an action that remains visible on larger tiles.
 * @param {HTMLButtonElement} sourceButton the original navbar action
 * @param {string} label the dropdown label
 * @param {string} [tier] responsive tier at which the navbar action is hidden
 */
function createResponsiveDropdownItem(sourceButton, label, tier = 'secondary') {
    sourceButton.classList.add(`navbar-${tier}-action`);
    const proxyButton = sourceButton.cloneNode(false);
    proxyButton.removeAttribute('id');
    proxyButton.removeAttribute('style');
    proxyButton.addEventListener('click', () => sourceButton.click());
    // Toggle buttons (pin, focus, PiP, privacy) mark their on state by coloring the source button lime
    return createDropdownItem(proxyButton, label, null, null, () => sourceButton.style.color === 'lime');
}

/**
 * Highlight the dropdown items whose toggle is currently on
 * @param {HTMLElement} dropdownContent the dropdown content panel
 */
function refreshDropdownActiveItems(dropdownContent) {
    if (!dropdownContent) return;
    dropdownContent.querySelectorAll('.navbar-dropdown-item').forEach((item) => {
        if (typeof item._isActive === 'function') item.classList.toggle('active', !!item._isActive());
    });
}

/**
 * Create a compact-menu range control synchronized with its navbar control.
 * @param {HTMLInputElement} sourceRange the original navbar range input
 * @param {string} label the dropdown label
 * @param {string} iconClass the Font Awesome icon class
 */
function createResponsiveDropdownRangeItem(sourceRange, label, iconClass) {
    sourceRange.classList.add('navbar-secondary-action');
    const item = document.createElement('div');
    item.className = 'navbar-dropdown-item navbar-dropdown-control';

    const icon = document.createElement('i');
    icon.className = `fas ${iconClass}`;
    const span = document.createElement('span');
    span.textContent = label;
    const proxyRange = sourceRange.cloneNode(false);
    proxyRange.removeAttribute('id');
    proxyRange.removeAttribute('style');

    proxyRange.addEventListener('input', () => {
        sourceRange.value = proxyRange.value;
        sourceRange.dispatchEvent(new Event('input', { bubbles: true }));
    });
    sourceRange.addEventListener('input', () => {
        proxyRange.value = sourceRange.value;
    });

    item.append(icon, span, proxyRange);
    return item;
}

/**
 * Handle dropdown hover/touch events for navbar dropdown menus
 * @param {HTMLElement} dropdownDiv the wrapper div
 * @param {HTMLElement} dropdownBtn the trigger button
 * @param {HTMLElement} dropdownContent the dropdown content panel (appended to body)
 */
function handleDropdownEvents(dropdownDiv, dropdownBtn, dropdownContent) {
    let closeTimer = null;

    function showDropdown() {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
        document.querySelectorAll('.navbar-dropdown-content.show').forEach((el) => {
            if (el !== dropdownContent) el.classList.remove('show');
        });
        refreshDropdownActiveItems(dropdownContent);
        dropdownContent.classList.add('show');

        const gap = 2;
        const viewportPadding = 8;
        const triggerRect = dropdownBtn.getBoundingClientRect();
        const menuRect = dropdownContent.getBoundingClientRect();
        const opensUpward = triggerRect.bottom + gap + menuRect.height > window.innerHeight - viewportPadding;
        const top = opensUpward ? triggerRect.top - menuRect.height - gap : triggerRect.bottom + gap;
        const left = triggerRect.right - menuRect.width;

        dropdownContent.style.top =
            Math.max(viewportPadding, Math.min(top, window.innerHeight - menuRect.height - viewportPadding)) + 'px';
        dropdownContent.style.left =
            Math.max(viewportPadding, Math.min(left, window.innerWidth - menuRect.width - viewportPadding)) + 'px';
        dropdownContent.style.right = 'auto';
    }

    function scheduleClose() {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(() => {
            dropdownContent.classList.remove('show');
            closeTimer = null;
        }, 200);
    }

    // Desktop: open on hover
    dropdownDiv.addEventListener('mouseenter', () => showDropdown());

    // Close with delay when mouse leaves both the button and the dropdown content
    dropdownDiv.addEventListener('mouseleave', (e) => {
        if (!dropdownContent.contains(e.relatedTarget)) {
            scheduleClose();
        }
    });
    dropdownContent.addEventListener('mouseenter', () => {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
    });
    dropdownContent.addEventListener('mouseleave', (e) => {
        if (!dropdownDiv.contains(e.relatedTarget)) {
            scheduleClose();
        }
    });

    // Mobile: toggle on tap
    dropdownBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (dropdownContent.classList.contains('show')) {
            dropdownContent.classList.remove('show');
        } else {
            showDropdown();
        }
    });
}

/**
 * Play a remote audio element, tracking it when blocked by the browser autoplay policy (e.g. Safari)
 * @param {HTMLAudioElement} elem
 * @returns {Promise<boolean>} true if playback started
 */
function playRemoteAudio(elem) {
    if (!elem || !elem.isConnected) return Promise.resolve(false);
    let playPromise;
    try {
        playPromise = elem.play();
    } catch (err) {
        playPromise = Promise.reject(err);
    }
    return Promise.resolve(playPromise)
        .then(() => {
            if (blockedAudioElements.delete(elem)) updateAudioUnlockPrompt();
            return true;
        })
        .catch((err) => {
            if (err?.name === 'NotAllowedError') {
                console.warn('[AUDIO] Remote audio playback blocked by the browser autoplay policy', elem._peerName);
                if (elem.isConnected) {
                    blockedAudioElements.add(elem);
                    updateAudioUnlockPrompt();
                }
            } else if (err?.name !== 'AbortError') {
                console.warn('[AUDIO] Remote audio play error', err);
            }
            return false;
        });
}

/**
 * Retry the blocked remote audio elements, must run inside a user gesture handler
 */
function unlockBlockedAudio() {
    // play() must be invoked synchronously inside the user gesture handler
    for (const elem of [...blockedAudioElements]) {
        if (!elem.isConnected) {
            blockedAudioElements.delete(elem);
            continue;
        }
        playRemoteAudio(elem);
    }
    if (outputAudioContext?.state === 'suspended') {
        outputAudioContext.resume().catch((err) => console.warn('Output AudioContext resume', err));
    }
    updateAudioUnlockPrompt();
}

/**
 * Resume remote audio elements paused by the browser (e.g. iOS call/Siri, app in background)
 */
function resumeInterruptedAudio() {
    const audios = audioMediaContainer?.querySelectorAll('audio') || [];
    for (const elem of audios) {
        if (elem.paused && elem.srcObject && !blockedAudioElements.has(elem)) {
            playRemoteAudio(elem);
        }
    }
}

/**
 * Add or remove the user gesture listeners used to unlock the blocked remote audio
 * @param {boolean} enabled
 */
function setAudioUnlockListeners(enabled) {
    if (audioUnlockListening === enabled) return;
    audioUnlockListening = enabled;
    const method = enabled ? 'addEventListener' : 'removeEventListener';
    // Events that grant user activation on desktop and touch devices (touchstart/pointerdown don't on iOS)
    for (const type of ['click', 'touchend', 'pointerup', 'keydown']) {
        window[method](type, unlockBlockedAudio, true);
    }
}

/**
 * Show, update or hide the prompt asking the user to enable the blocked remote audio
 */
function updateAudioUnlockPrompt() {
    for (const elem of [...blockedAudioElements]) {
        if (!elem.isConnected) blockedAudioElements.delete(elem);
    }

    const blocked = blockedAudioElements.size > 0;
    setAudioUnlockListeners(blocked);

    if (!blocked) {
        audioUnlockPrompt?.classList.remove('is-visible');
        return;
    }

    if (!audioUnlockPrompt) {
        const btn = document.createElement('button');
        btn.id = 'audioUnlockPrompt';
        btn.type = 'button';
        btn.className = 'audio-unlock-prompt';
        btn.setAttribute('aria-live', 'polite');
        btn.setAttribute('data-i18n-skip', '');
        const icon = document.createElement('i');
        icon.className = 'fas fa-volume-high';
        icon.setAttribute('aria-hidden', 'true');
        const text = document.createElement('span');
        btn.append(icon, text);
        // The click is also caught by the capture-phase gesture listener; this keeps the button self-contained
        btn.addEventListener('click', unlockBlockedAudio);
        document.body.appendChild(btn);
        audioUnlockPrompt = btn;
    }

    const names = [...new Set([...blockedAudioElements].map((elem) => elem._peerName).filter(Boolean))];
    const label =
        names.length === 1
            ? (window.i18n?.t('Enable audio to hear {name}', 'buttons') || 'Enable audio to hear {name}').replace(
                  '{name}',
                  () => names[0]
              )
            : window.i18n?.t('Enable audio to hear participants', 'buttons') || 'Enable audio to hear participants';

    audioUnlockPrompt.lastChild.textContent = label;
    audioUnlockPrompt.setAttribute('aria-label', label);
    audioUnlockPrompt.classList.add('is-visible');
}

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) resumeInterruptedAudio();
});

/**
 * Log stream settings info
 * @param {string} name function name called from
 * @param {object} stream media stream audio - video
 */
function logStreamSettingsInfo(name, stream) {
    if ((useVideo || isScreenStreaming) && hasVideoTrack(stream)) {
        const videoTrack = getVideoTrack(stream);
        if (videoTrack) {
            console.log(name, {
                video: {
                    label: videoTrack.label,
                    settings: videoTrack.getSettings(),
                },
            });
        }
    }
    if (useAudio && hasAudioTrack(stream)) {
        const audioTrack = getAudioTrack(stream);
        if (audioTrack) {
            console.log(name, {
                audio: {
                    label: audioTrack.label,
                    settings: audioTrack.getSettings(),
                },
            });
        }
    }
}

/**
 * Get every camera tile paired with the screen-share tile of the same participant
 * @returns {Array<{cameraWrap: HTMLElement, screenWrap: HTMLElement}>}
 */
function getScreenCameraPairs() {
    const pairs = [{ cameraWrap: getId('myVideoWrap'), screenWrap: getId('myScreenWrap') }];
    for (const [videoId, cameraWrap] of Object.entries(peerVideoMediaElements)) {
        const peer_id = videoId.replace(/___video$/, '');
        pairs.push({ cameraWrap, screenWrap: getId(peer_id + '_screenWrap') });
    }
    return pairs;
}

/**
 * Show cameras inside screen-share tiles (picture-in-picture / split) or as separate tiles
 */
function syncScreenCameraLayout() {
    if (typeof ScreenCameraLayout === 'undefined') return;
    const changed = ScreenCameraLayout.sync(getScreenCameraPairs(), videoMediaContainer);
    // Split mode resizes the screen video inside an unchanged tile, so realign the drawing canvas
    if (changed) VideoDrawingOverlay.overlays.forEach((overlay) => overlay.resize());
}

/**
 * Reflect the screen share + camera layout in settings and the participant view menu
 * @param {string} mode separate | pip | split
 */
function updateScreenCameraLayoutUI(mode) {
    if (screenCamLayoutSelect) screenCamLayoutSelect.value = mode;
    updateSelectValueIcon(screenCamLayoutSelect);
    document.querySelectorAll('#participantViewMenu [data-screen-cam-layout]').forEach((button) => {
        const active = button.dataset.screenCamLayout === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active);
    });
}

/**
 * Split screen needs a wide tile: mobile viewers get picture in picture instead
 * @param {string} mode separate | pip | split
 * @returns {string}
 */
function mobileScreenCameraLayout(mode) {
    return isMobileDevice && mode === 'split' ? 'pip' : mode;
}

/**
 * Set the screen share + camera layout
 * @param {string} requestedMode separate | pip | split
 * @param {boolean} persist save to local storage
 * @returns {string} applied mode
 */
function setScreenCameraLayout(requestedMode, persist = true) {
    const mode = ScreenCameraLayout.setMode(mobileScreenCameraLayout(requestedMode));
    updateScreenCameraLayoutUI(mode);
    if (persist) {
        lsSettings.screen_cam_layout = mode;
        lS.setSettings(lsSettings);
    }
    adaptAspectRatio();
    return mode;
}

/**
 * Cycle the screen share + camera layout from a screen tile button
 * @param {HTMLElement} button
 */
function handleScreenCameraLayoutBtn(button) {
    button.addEventListener('click', () => {
        playSound('click');
        let next = ScreenCameraLayout.nextMode();
        // Split is not offered on mobile: skip it so the button still cycles back to separate tiles
        if (isMobileDevice && next === 'split') next = ScreenCameraLayout.nextMode(next);
        switch (setScreenCameraLayout(next)) {
            case 'pip':
                userLog('toast', 'Camera layout: Picture in Picture');
                break;
            case 'split':
                userLog('toast', 'Camera layout: Split screen');
                break;
            default:
                userLog('toast', 'Camera layout: Separate tiles');
                break;
        }
    });
}

/**
 * Handle aspect ratio
 * ['0:0', '4:3', '16:9', '1:1', '1:2'];
 *    0      1       2      3      4
 */
function adaptAspectRatio() {
    syncScreenCameraLayout();
    const tilesCount = videoMediaContainer.childElementCount;
    refreshParticipantsCount();
    let desktop,
        mobile = 1;

    const selectedAspectRatio = Number(lsSettings.video_aspect_ratio) || 0;
    if (selectedAspectRatio) {
        setAspectRatio(selectedAspectRatio);
        return;
    }

    // desktop aspect ratio
    switch (tilesCount) {
        // case 1:
        //     desktop = 0; // (0:0)
        //     break;
        case 1:
        case 3:
        case 4:
        case 7:
        case 9:
            desktop = 2; // (16:9)
            break;
        case 5:
        case 6:
        case 10:
        case 11:
            desktop = 1; // (4:3)
            break;
        case 2:
        case 8:
            desktop = 3; // (1:1)
            break;
        default:
            desktop = 0; // (0:0)
    }
    // mobile aspect ratio
    switch (tilesCount) {
        case 3:
        case 9:
        case 10:
            mobile = 2; // (16:9)
            break;
        case 2:
        case 7:
        case 8:
        case 11:
            mobile = 1; // (4:3)
            break;
        case 1:
        case 4:
        case 5:
        case 6:
            mobile = 3; // (1:1)
            break;
        default:
            mobile = 3; // (1:1)
    }
    if (tilesCount > 11) {
        desktop = 1; // (4:3)
        mobile = 3; // (1:1)
    }
    setAspectRatio(isMobileDevice ? mobile : desktop);
}

/**
 * Update the participants count (badge, peers count, leave tooltip) from the real peers, me included.
 * Tiles can't be used: the pinned speaker leaves the grid and screen shares add tiles.
 */
function refreshParticipantsCount() {
    const participantsCount = countPeerConnections() + 1;
    if (peersCount) peersCount.innerText = participantsCount;
    updateLeaveRoomTooltip(participantsCount);
    if (participantsCountBadge) {
        participantsCountBadge.textContent = participantsCount;
        participantsCount > 1
            ? elemDisplay(participantsCountBadge, true, 'flex')
            : elemDisplay(participantsCountBadge, false);
    }
}

/**
 * Get Gravatar from email
 * @param {string} email
 * @param {integer} size
 * @returns object image
 */
function genGravatar(email, size = false) {
    const hash = md5(email.toLowerCase().trim());
    const avatarSize = size || 250;
    const gravatarURL = `https://www.gravatar.com/avatar/${hash}?s=${avatarSize}&d=404`;
    // d=404: no Gravatar for this email -> the image errors and is swapped to the initials avatar
    if (!gravatarFallbacks.has(gravatarURL)) {
        gravatarFallbacks.set(gravatarURL, genAvatarSvg(email, avatarSize));
    }
    return gravatarURL;
    function md5(input) {
        return CryptoJS.MD5(input).toString();
    }
}

/**
 * Check if valid email
 * @param {string} email
 * @returns boolean
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Create round svg image with first 2 letters of peerName in center
 * Thank you: https://github.com/phpony
 *
 * @param {string} peerName
 * @param {integer} avatarImgSize width and height in px
 */
function genAvatarSvg(peerName, avatarImgSize) {
    const charCodeRed = peerName.charCodeAt(0);
    const charCodeGreen = peerName.charCodeAt(1) || charCodeRed;
    const red = Math.pow(charCodeRed, 7) % 200;
    const green = Math.pow(charCodeGreen, 7) % 200;
    const blue = (red + green) % 200;
    const bgColor = `rgb(${red}, ${green}, ${blue})`;
    const textColor = '#ffffff';
    const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" 
    xmlns:xlink="http://www.w3.org/1999/xlink" 
    width="${avatarImgSize}px" 
    height="${avatarImgSize}px" 
    viewBox="0 0 ${avatarImgSize} ${avatarImgSize}" 
    version="1.1">
        <circle 
            fill="${bgColor}" 
            width="${avatarImgSize}" 
            height="${avatarImgSize}" 
            cx="${avatarImgSize / 2}" 
            cy="${avatarImgSize / 2}" 
            r="${avatarImgSize / 2}"/>
        <text 
            x="50%" 
            y="50%" 
            style="color:${textColor};
            line-height:1;
            font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Oxygen, Ubuntu, Fira Sans, Droid Sans, Helvetica Neue, sans-serif" 
            alignment-baseline="middle" 
            text-anchor="middle" 
            font-size="${Math.round(avatarImgSize * 0.4)}" 
            font-weight="normal" 
            dy=".1em" 
            dominant-baseline="middle" 
            fill="${textColor}">${peerName.substring(0, 2).toUpperCase()}
        </text>
    </svg>`;
    return 'data:image/svg+xml,' + svg.replace(/#/g, '%23').replace(/"/g, "'").replace(/&/g, '&amp;');
}

/**
 * Show/hide the green shield badge marking the meeting presenter
 * @param {HTMLElement} element peer name or participant list entry
 * @param {boolean} presenter
 */
function setPresenterBadge(element, presenter) {
    if (!element) return;
    element.classList.toggle('isPresenter', !!presenter);
}

/**
 * Refresh video - chat image avatar on name changes: https://eu.ui-avatars.com/
 * @param {string} videoAvatarImageId element id
 * @param {string} peerName
 * @param {string} peerAvatar
 */
function setPeerAvatarImgName(videoAvatarImageId, peerName, peerAvatar) {
    const videoAvatarImageElement = getId(videoAvatarImageId);
    if (!videoAvatarImageElement) return;
    videoAvatarImageElement.style.pointerEvents = 'none';

    // If a valid avatar image URL is provided
    if (peerAvatar && isValidAvatarURL(peerAvatar)) {
        videoAvatarImageElement.setAttribute('src', peerAvatar);
    }
    // If not, use SVG based on the email validity
    else if (useAvatarSvg) {
        const avatarImgSize = isMobileDevice ? 128 : 256;
        const avatarImgSvg = isValidEmail(peerName) ? genGravatar(peerName) : genAvatarSvg(peerName, avatarImgSize);
        videoAvatarImageElement.setAttribute('src', avatarImgSvg);
    }
    // Default fallback avatar
    else {
        videoAvatarImageElement.setAttribute('src', images.avatar);
    }
    if (videoAvatarImageId === 'myVideoAvatarImage') syncSettingsVideoPreview();
}

/**
 * Set Chat avatar image by peer name
 * @param {string} avatar position left/right
 * @param {string} peerName me or peer name
 * @param {string} peerAvatar me or peer avatar
 */
function setPeerChatAvatarImgName(avatar, peerName, peerAvatar) {
    const avatarImg =
        peerAvatar && isValidAvatarURL(peerAvatar)
            ? peerAvatar
            : isValidEmail(peerName)
              ? genGravatar(peerName)
              : genAvatarSvg(peerName, 32);

    switch (avatar) {
        case 'left':
            // console.log("Set Friend chat avatar image");
            leftChatAvatar = avatarImg;
            break;
        case 'right':
            // console.log("Set My chat avatar image");
            rightChatAvatar = avatarImg;
            break;
        default:
            break;
    }
}

/**
 * Handle Video Toggle Mirror
 * @param {string} videoId
 * @param {string} videoToggleMirrorBtnId
 */
function handleVideoToggleMirror(videoId, videoToggleMirrorBtnId) {
    const videoPlayer = getId(videoId);
    const videoToggleMirrorBtn = getId(videoToggleMirrorBtnId);
    if (videoPlayer && videoToggleMirrorBtn) {
        // Toggle video mirror
        videoToggleMirrorBtn.addEventListener('click', (e) => {
            videoPlayer.classList.toggle('mirror');
        });
    }
}

/**
 * On video player click, go on full screen mode ||
 * On button click, go on full screen mode.
 * Press Esc to exit from full screen mode, or click again.
 * @param {string} videoId uuid video element
 * @param {string} videoFullScreenBtnId uuid full screen btn
 * @param {string} peer_id socket.id
 */
function handleVideoPlayerFs(videoId, videoFullScreenBtnId, peer_id = null) {
    const videoPlayer = getId(videoId);
    const videoFullScreenBtn = getId(videoFullScreenBtnId);

    if (!videoPlayer || !videoFullScreenBtn) return;

    // Prefer fullscreen on the wrapper tile (.Camera/.Screen) to avoid browser-specific fullscreen video behaviors
    const videoWrap = videoPlayer.closest('.Camera, .Screen') || videoPlayer.parentElement;
    const fsTarget = videoWrap || videoPlayer;

    // Detect if this fullscreen handler is attached to a screen-share tile
    const isScreenTile =
        !!videoPlayer.closest('.Screen') ||
        String(videoId).includes('___screen') ||
        String(videoPlayer.style?.name || '').includes('typeScreen');

    const getFsElement = () =>
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement ||
        null;

    const requestFs = (el) => {
        if (!el) return;
        if (el.requestFullscreen) return el.requestFullscreen();
        if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
        if (el.mozRequestFullScreen) return el.mozRequestFullScreen();
        if (el.msRequestFullscreen) return el.msRequestFullscreen();
    };

    const exitFs = () => {
        if (document.exitFullscreen) return document.exitFullscreen();
        if (document.webkitCancelFullScreen) return document.webkitCancelFullScreen();
        if (document.mozCancelFullScreen) return document.mozCancelFullScreen();
        if (document.msExitFullscreen) return document.msExitFullscreen();
    };

    const sync = () => {
        // if Controls enabled, or document on FS do nothing
        if (videoPlayer.controls || isDocumentOnFullScreen) return;

        const fsEl = getFsElement();
        isVideoOnFullScreen = !!fsEl;

        const isThisTargetFullscreen = fsEl === fsTarget || fsEl === videoPlayer;
        videoPlayer.style.pointerEvents = isThisTargetFullscreen ? 'none' : 'auto';
    };

    // Attach fullscreen sync listeners once per video element
    if (!videoPlayer.dataset.fsSyncAttached) {
        videoPlayer.dataset.fsSyncAttached = '1';
        document.addEventListener('fullscreenchange', sync);
        document.addEventListener('webkitfullscreenchange', sync);
        document.addEventListener('mozfullscreenchange', sync);
        document.addEventListener('MSFullscreenChange', sync);
    }

    // on button click go on FS mobile/desktop
    videoFullScreenBtn.addEventListener('click', (e) => {
        if (videoPlayer.classList.contains('videoCircle')) {
            return userLog('toast', 'Full Screen not allowed if video on privacy mode');
        }
        gotoFS();
        setTimeout(sync, 0);
    });

    // on video click go on FS
    videoPlayer.addEventListener('click', (e) => {
        if (videoPlayer.classList.contains('videoCircle')) {
            return userLog('toast', 'Full Screen not allowed if video on privacy mode');
        }
        // not mobile on click go on FS or exit from FS
        if (!isMobileDevice) {
            gotoFS();
        } else {
            // mobile on click exit from FS, for enter use videoFullScreenBtn
            if (isVideoOnFullScreen) handleFSVideo();
        }
    });

    function gotoFS() {
        // handle remote peer video/screen fs
        if (peer_id !== null) {
            if (isScreenTile) {
                const remoteScreenStatusBtn = getId(peer_id + '_screenStatus');
                if (!remoteScreenStatusBtn || remoteScreenStatusBtn.className === className.videoOn) {
                    handleFSVideo();
                } else {
                    showMsg();
                }
                return;
            }

            const remoteVideoStatusBtn = getId(peer_id + '_videoStatus');
            if (remoteVideoStatusBtn && remoteVideoStatusBtn.className === className.videoOn) {
                handleFSVideo();
            } else {
                showMsg();
            }
        } else {
            // handle local video fs
            if (myVideoStatusIcon.className === className.videoOn || isScreenStreaming) {
                handleFSVideo();
            } else {
                showMsg();
            }
        }
    }

    function showMsg() {
        userLog('toast', 'Full screen mode work when video is on');
    }

    function handleFSVideo() {
        // if Controls enabled, or document on FS do nothing
        if (videoPlayer.controls || isDocumentOnFullScreen) return;

        const fsEl = getFsElement();
        const isThisTargetFullscreen = fsEl === fsTarget || fsEl === videoPlayer;

        if (!fsEl) {
            requestFs(fsTarget);
        } else if (isThisTargetFullscreen) {
            exitFs();
        } else {
            // Exit the current fullscreen first, then enter fullscreen for this target
            Promise.resolve(exitFs()).finally(() => requestFs(fsTarget));
        }
    }
}

/**
 * Handle file drag and drop on video element
 * @param {string} elemId element id
 * @param {string} peer_id peer id
 * @param {boolean} itsMe true/false
 */
function handleFileDragAndDrop(elemId, peer_id, itsMe = false) {
    const videoPeer = getId(elemId);

    videoPeer.addEventListener('dragover', function (e) {
        e.preventDefault();
        e.stopPropagation();
        e.target.parentElement.style.outline = '3px dashed var(--dd-color)';
        document.querySelector('.Camera').style.outline = 'none';
    });

    videoPeer.addEventListener('dragleave', function (e) {
        e.preventDefault();
        e.stopPropagation();
        e.target.parentElement.style.outline = 'none';
    });

    videoPeer.addEventListener('drop', function (e) {
        e.preventDefault();
        e.stopPropagation();
        e.target.parentElement.style.outline = 'none';
        if (itsMe) {
            return userLog('warning', 'You cannot send files to yourself.');
        }
        if (sendInProgress) {
            return userLog('warning', 'Please wait for the previous file to be sent.');
        }
        if (e.dataTransfer.items && e.dataTransfer.items.length > 1) {
            return userLog('warning', 'Please drag and drop a single file.');
        }
        // Use DataTransferItemList interface to access the file(s)
        if (e.dataTransfer.items) {
            // If dropped items aren't files, reject them
            const item = e.dataTransfer.items[0].webkitGetAsEntry();
            console.log('Drag and drop', item);
            if (item.isDirectory) {
                return userLog('warning', 'Please drag and drop a single file not a folder.', 'top-end');
            }
            const file = e.dataTransfer.items[0].getAsFile();
            sendFileInformations(file, peer_id);
        } else {
            // Use DataTransfer interface to access the file(s)
            sendFileInformations(e.dataTransfer.files[0], peer_id);
        }
    });
}

/**
 * Handle video privacy button click event
 * @param {string} videoId
 * @param {boolean} privacyBtnId
 */
function handleVideoPrivacyBtn(videoId, privacyBtnId) {
    const video = getId(videoId);
    const privacyBtn = getId(privacyBtnId);
    if (useVideo && video && privacyBtn) {
        privacyBtn.addEventListener('click', () => {
            playSound('click');
            isVideoPrivacyActive = !isVideoPrivacyActive;
            setVideoPrivacyStatus(videoId, isVideoPrivacyActive);
            emitPeerStatus('privacy', isVideoPrivacyActive);
        });
    } else {
        if (privacyBtn) elemDisplay(privacyBtn, false);
    }
}

/**
 * Set video privacy status
 * @param {string} peerVideoId
 * @param {boolean} peerPrivacyActive
 */
function setVideoPrivacyStatus(peerVideoId, peerPrivacyActive) {
    if (peerVideoId === 'myVideo') {
        const privacyBtn = getId('myPrivacyBtn');
        if (privacyBtn) setColor(privacyBtn, peerPrivacyActive ? 'lime' : 'white');
    }
    const video = getId(peerVideoId);
    if (!video) return;
    if (peerPrivacyActive) {
        video.classList.remove('videoDefault');
        video.classList.add('videoCircle');
        video.style.objectFit = 'cover';
    } else {
        video.classList.remove('videoCircle');
        video.classList.add('videoDefault');
        video.style.objectFit = 'var(--video-object-fit)';
    }
}

/**
 * Mobile has no per-tile pin UI, but the hidden button lets the participant view (speaker top/bottom/1:1) pin tiles
 * @param {HTMLElement} navBar video nav bar
 * @param {HTMLElement} pinBtn pin/unpin button
 */
function appendPinButton(navBar, pinBtn) {
    // Inline style: .navbar button { display } would override the .hidden class
    if (isMobileDevice) pinBtn.style.display = 'none';
    navBar.appendChild(pinBtn);
}

/**
 * Handle video pin/unpin
 * @param {string} elemId video id
 * @param {string} pnId button pin id
 * @param {string} camId video wrap id
 * @param {string} peerId peer id
 * @param {boolean} isScreen stream
 */
function handleVideoPinUnpin(elemId, pnId, camId, peerId, isScreen = false) {
    const videoPlayer = getId(elemId);
    const btnPn = getId(pnId);
    const cam = getId(camId);
    if (btnPn && videoPlayer && cam) {
        const restoreToGrid = () => {
            if (!isScreenStreaming) videoPlayer.style.objectFit = 'var(--video-object-fit)';
            if (isScreen || videoPlayer.style.name == peerId + '_typeScreen') videoPlayer.style.objectFit = 'contain';
            if (cam.parentNode === videoPinMediaContainer) videoPinMediaContainer.removeChild(cam);
            cam.className = isScreen ? 'Screen' : 'Camera';
            videoMediaContainer.appendChild(cam);
            setColor(btnPn, 'white');
        };
        btnPn.addEventListener('click', () => {
            if (!isPinSoundMuted) playSound('click');
            // Switch pin: move the currently pinned tile back to the grid and pin this one instead
            if (isVideoPinned && pinnedVideoPlayerId && pinnedVideoPlayerId !== videoPlayer.id) {
                if (typeof restorePinnedVideoToGrid === 'function') restorePinnedVideoToGrid();
                isVideoPinned = false;
            }
            isVideoPinned = !isVideoPinned;
            if (isVideoPinned) {
                if (!videoPlayer.classList.contains('videoCircle')) {
                    videoPlayer.style.objectFit = 'contain';
                }
                cam.className = '';
                cam.style.width = '100%';
                cam.style.height = '100%';
                toggleVideoPin('speaker-left');
                videoPinMediaContainer.appendChild(cam);
                elemDisplay(videoPinMediaContainer, true, 'block');
                pinnedVideoPlayerId = elemId;
                pinnedVideoPinButtonId = pnId;
                restorePinnedVideoToGrid = restoreToGrid;
                setColor(btnPn, 'lime');
            } else {
                restoreToGrid();
                removeVideoPinMediaContainer(peerId, true);
                if (!isApplyingParticipantViewMode) setParticipantViewMode('grid', true, false);
            }
            adaptAspectRatio();
        });
        scheduleParticipantViewRestore();
    }
}

function scheduleParticipantViewRestore() {
    const mode = lsSettings.participant_view;
    if (isVideoPinned || !mode?.startsWith('speaker-')) return;
    clearTimeout(participantViewRestoreTimer);
    participantViewRestoreTimer = setTimeout(() => {
        participantViewRestoreTimer = null;
        if (!isVideoPinned) setParticipantViewMode(mode, false, false);
    }, 250);
}

function autoPinVideoForLayout() {
    if (isVideoPinned) return true;
    const presenterPinButtons = [];
    if (isPresenter && myVideoPinBtn) presenterPinButtons.push(myVideoPinBtn);
    Object.keys(allPeers).forEach((peerId) => {
        if (allPeers[peerId]?.peer_presenter) presenterPinButtons.push(getId(peerId + '_pinUnpin'));
    });
    const pinButton =
        presenterPinButtons.find(Boolean) ||
        myVideoPinBtn ||
        document.querySelector('#videoMediaContainer button[id$="_pinUnpin"]');
    if (!pinButton) return false;
    pinButton.click();
    return isVideoPinned;
}

function toggleVideoPin(position) {
    if (!isVideoPinned) return;
    // Side-by-side layouts are too narrow on phones
    if (isMobileDevice && ['speaker-left', 'speaker-right', 'vertical'].includes(position)) {
        position = 'speaker-top';
    }
    const participantAreaWidth = isChatPinned || isCaptionPinned ? 75 : 100;
    const speakerWidth = participantAreaWidth * 0.75;
    const thumbnailWidth = participantAreaWidth - speakerWidth;
    // Fixed-size thumbnail strip: consistent tiles for any participant count on all devices,
    // growing by the buttons bar reserve when the strip touches the bottom of the screen
    const stripSize = 'var(--pinned-strip-size, 20vh)';
    const stripWithBar = `calc(${stripSize} + var(--buttons-bar-reserve, 0px))`;
    videoPinMediaContainer.style.top = 0;
    videoPinMediaContainer.style.left = 0;
    videoPinMediaContainer.style.width = participantAreaWidth + '%';
    videoPinMediaContainer.style.height = '100%';
    videoPinMediaContainer.classList.remove('no-bar-reserve');
    elemDisplay(videoMediaContainer, true, 'flex');
    videoMediaContainer.style.top = 0;
    videoMediaContainer.style.left = 0;
    videoMediaContainer.style.right = '';
    videoMediaContainer.style.width = participantAreaWidth + '%';
    videoMediaContainer.style.height = '100%';
    // Only the container touching the bottom of the screen reserves room for the buttons bar
    videoMediaContainer.classList.remove('no-bar-reserve');
    switch (position) {
        case 'speaker-bottom':
        case 'top':
            videoPinMediaContainer.style.top = stripSize;
            videoPinMediaContainer.style.height = `calc(100% - ${stripSize})`;
            videoMediaContainer.style.height = stripSize;
            videoMediaContainer.classList.add('no-bar-reserve');
            break;
        case 'speaker-left':
        case 'vertical':
            videoPinMediaContainer.style.width = speakerWidth + '%';
            videoMediaContainer.style.left = speakerWidth + '%';
            videoMediaContainer.style.width = thumbnailWidth + '%';
            break;
        case 'speaker-top':
        case 'horizontal':
            videoPinMediaContainer.style.height = `calc(100% - ${stripWithBar})`;
            videoMediaContainer.style.top = `calc(100% - ${stripWithBar})`;
            videoMediaContainer.style.height = stripWithBar;
            videoPinMediaContainer.classList.add('no-bar-reserve');
            break;
        case 'speaker-right':
            videoPinMediaContainer.style.left = thumbnailWidth + '%';
            videoPinMediaContainer.style.width = speakerWidth + '%';
            videoMediaContainer.style.width = thumbnailWidth + '%';
            break;
        case 'speaker-1:1':
            elemDisplay(videoMediaContainer, false);
            break;
        default:
            break;
    }
    if (position !== 'speaker-1:1') resizeVideoMedia();
}

function refreshPinnedVideoLayout() {
    updateButtonsBarPinnedOffset();
    if (!isVideoPinned) return;
    const participantMode = participantViewMode.value;
    toggleVideoPin(participantMode.startsWith('speaker-') ? participantMode : pinVideoPositionSelect.value);
}

// Phones only get the stacked layouts: side-by-side views don't fit a portrait screen
const MOBILE_PARTICIPANT_VIEW_MODES = ['grid', 'speaker-top', 'speaker-bottom', 'speaker-1:1'];

/**
 * Show the selected option's layout icon (option data-icon -> pv-icon-<name>) next to a .select-with-icon select
 * @param {HTMLSelectElement} select
 */
function updateSelectValueIcon(select) {
    const icon = select?.parentElement?.querySelector(':scope > .select-value-icon');
    if (!icon) return;
    const name = select.selectedOptions[0]?.dataset.icon;
    icon.className = `pv-icon select-value-icon${name ? ` pv-icon-${name}` : ''}`;
}

function removeUnsupportedMobileParticipantViews() {
    participantViewMode.querySelectorAll('option').forEach((option) => {
        if (!MOBILE_PARTICIPANT_VIEW_MODES.includes(option.value)) option.remove();
    });
}

function setParticipantViewMode(requestedMode, persist = true, notify = true) {
    // User-initiated change: play one click for every view, silencing the incidental pin/unpin clicks
    if (!notify) return applyParticipantViewMode(requestedMode, persist, notify);
    playSound('click');
    // The user picked a view: the server default view no longer applies to them
    lsSettings.participant_view_user_set = true;
    const wasPinSoundMuted = isPinSoundMuted;
    isPinSoundMuted = true;
    try {
        applyParticipantViewMode(requestedMode, persist, notify);
    } finally {
        isPinSoundMuted = wasPinSoundMuted;
    }
}

function applyParticipantViewMode(requestedMode, persist, notify) {
    const legacyModes = { default: 'grid', vertical: 'speaker-left', horizontal: 'speaker-top', top: 'speaker-bottom' };
    const supportedModes = new Set([
        'grid',
        'speaker-top',
        'speaker-bottom',
        'speaker-left',
        'speaker-right',
        'speaker-1:1',
    ]);
    const migratedMode = legacyModes[requestedMode] || requestedMode;
    let mode = supportedModes.has(migratedMode) ? migratedMode : 'grid';
    // Server locked layout: everyone stays on the configured view
    if (conferenceProfile.lockView) mode = conferenceProfile.defaultView;
    if (isMobileDevice && !MOBILE_PARTICIPANT_VIEW_MODES.includes(mode)) mode = 'grid';
    const isSpeakerView = mode.startsWith('speaker-');

    participantViewMode.value = mode;
    document.querySelectorAll('#participantViewMenu [data-participant-view]').forEach((button) => {
        const active = button.dataset.participantView === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active);
    });

    if (isSpeakerView) {
        pinVideoPositionSelect.value = mode;
        lsSettings.pin_grid = pinVideoPositionSelect.selectedIndex;
        autoPinVideoForLayout();
        toggleVideoPin(mode);
        if (notify && !isVideoPinned) userLog('toast', 'No participant video is available for this speaker view', 5000);
    } else if (isVideoPinned && pinnedVideoPinButtonId) {
        const pinButton = getId(pinnedVideoPinButtonId);
        if (pinButton) {
            isApplyingParticipantViewMode = true;
            try {
                pinButton.click();
            } finally {
                isApplyingParticipantViewMode = false;
            }
        }
    }
    updateSelectValueIcon(participantViewMode);
    updateSelectValueIcon(pinVideoPositionSelect);

    if (persist) {
        lsSettings.participant_view = mode;
        lS.setSettings(lsSettings);
    }
    if (!isSpeakerView) resizeVideoMedia();
}

// ####################################################
// VIEWER-DRIVEN VIDEO (see videoVisibility.js)
// Each viewer tells the sender, on its own data channel, whether it can see their camera/screen and how big
// the tile is. The sender then stops or scales that video on this one connection only: in a mesh this saves
// the sender's upload and encoding CPU, the main reason phones get hot in bigger calls.
// ####################################################

let videoVisibility = null;
// Viewer peer_id -> { video: { visible, quality }, screen: { ... } }: how each viewer shows my videos
const peerVideoViews = {};
// Wanted height per tile size, 'high' sends the full captured resolution
const VIDEO_VIEW_HEIGHTS = { video: { low: 180, medium: 360 }, screen: { low: 360, medium: 720 } };

function initVideoVisibility() {
    if (videoVisibility || !conferenceProfile.pauseHiddenVideo || typeof VideoVisibility === 'undefined') return;
    videoVisibility = new VideoVisibility({ send: sendVideoView, isForcedVisible: isVideoTileForcedVisible });
    ['enterpictureinpicture', 'leavepictureinpicture'].forEach((event) =>
        document.addEventListener(event, () => videoVisibility.refresh(), true)
    );
}

function observeVideoVisibility(peerId, media, wrap) {
    initVideoVisibility();
    videoVisibility?.observe(`${peerId}|${media}`, wrap);
}

function unobserveVideoVisibility(peerId, media = null) {
    (media ? [media] : ['video', 'screen']).forEach((m) => videoVisibility?.unobserve(`${peerId}|${m}`));
}

async function sendVideoView(key, { visible, quality }) {
    const [peerId, media] = key.split('|');
    const channel = chatDataChannels[peerId];
    // Retried when the channel opens (see createChatDataChannel)
    if (channel?.readyState !== 'open') throw new Error('Data channel not open');
    channel.send(JSON.stringify({ type: 'videoView', media, visible, quality }));
}

// Picture-in-Picture windows show videos outside the page layout, keep them flowing
function isVideoTileForcedVisible(element) {
    if (typeof documentPictureInPicture !== 'undefined' && documentPictureInPicture.window) return true;
    const pipElement = document.pictureInPictureElement;
    return !!pipElement && !!element?.contains(pipElement);
}

/**
 * A viewer told me how they show my camera or screen (the data channel owner is the viewer)
 * @param {string} viewerId peer_id of the viewer
 * @param {object} data { media, visible, quality }
 */
function handleVideoView(viewerId, data) {
    const { media, visible, quality } = data || {};
    if (!['video', 'screen'].includes(media) || typeof visible !== 'boolean') return;
    if (!['low', 'medium', 'high'].includes(quality)) return;
    peerVideoViews[viewerId] = { ...peerVideoViews[viewerId], [media]: { visible, quality } };
    applyPeerVideoView(viewerId);
}

/**
 * Apply a viewer's wishes to my video senders on that one connection
 * @param {string} viewerId peer_id of the viewer
 */
async function applyPeerVideoView(viewerId) {
    const pc = peerConnections[viewerId];
    const views = peerVideoViews[viewerId];
    if (!pc || !views) return;
    const cameraTrack = getVideoTrack(localVideoMediaStream);
    const screenTrack = getVideoTrack(localScreenMediaStream);
    for (const sender of pc.getSenders()) {
        const track = sender.track;
        if (!track || track.kind !== 'video') continue;
        const media = track === screenTrack ? 'screen' : track === cameraTrack ? 'video' : null;
        const view = media ? views[media] : null;
        if (!view) continue;
        const params = sender.getParameters();
        // Not negotiated yet: applied again once the connection is stable
        if (!params.encodings?.length) continue;
        const encoding = params.encodings[0];
        const scale = getVideoViewScale(track, media, view.quality);
        if (encoding.active === view.visible && (encoding.scaleResolutionDownBy || 1) === scale) continue;
        encoding.active = view.visible;
        encoding.scaleResolutionDownBy = scale;
        try {
            await sender.setParameters(params);
        } catch (err) {
            console.warn('[videoView] setParameters failed', err.message);
        }
    }
}

function getVideoViewScale(track, media, quality) {
    const target = VIDEO_VIEW_HEIGHTS[media]?.[quality];
    const height = track.getSettings?.().height || 0;
    if (!target || !height) return 1;
    return Math.max(1, Math.round((height / target) * 100) / 100);
}

// My camera/screen track changed (new resolution, new sender): apply every viewer's wishes again
function applyAllPeerVideoViews() {
    Object.keys(peerVideoViews).forEach((viewerId) => applyPeerVideoView(viewerId));
}

// ####################################################
// MAX VISIBLE TILES (conferenceProfile.maxVisibleTiles)
// Remote cameras over the limit are collapsed into a "+N" badge: cameras on first, then recent speakers,
// then join order. Collapsed tiles are hidden, so their senders stop sending them to me.
// ####################################################

const peerLastSpokeAt = new Map();
let lastTilesLimitRefresh = 0;

/**
 * Apply the tile limit to the grid
 * @returns {boolean} true if a tile was collapsed or restored
 */
function applyMaxVisibleTiles() {
    const max = conferenceProfile.maxVisibleTiles;
    if (!max || isHideALLVideosActive) return false;

    const isRemoteCamera = (el) => el.id.endsWith('_videoWrap') && el.id !== 'myVideoWrap';
    const peerIdOf = (el) => el.id.slice(0, -'_videoWrap'.length);
    const wraps = [...videoMediaContainer.children].filter(isRemoteCamera);
    const candidates = wraps.filter((el) => el.dataset.overLimit === 'true' || el.style.display !== 'none');
    const cameraOn = (el) =>
        (el.dataset.cameraOff ? el.dataset.cameraOff === 'false' : !!allPeers[peerIdOf(el)]?.peer_video_status) ? 1 : 0;
    const lastSpokeAt = (el) => peerLastSpokeAt.get(peerIdOf(el)) || 0;
    const ranked = candidates
        .map((el, index) => ({ el, index }))
        .sort((a, b) => cameraOn(b.el) - cameraOn(a.el) || lastSpokeAt(b.el) - lastSpokeAt(a.el) || a.index - b.index);

    // A pinned remote speaker (speaker views) is on screen too, so it takes one of the slots
    const pinnedRemote = [...videoPinMediaContainer.children].filter(isRemoteCamera).length;
    const overLimit = new Set(ranked.slice(Math.max(max - pinnedRemote, 0)).map(({ el }) => el));

    let changed = false;
    // A collapsed tile moved out of the grid (pinned as speaker) must show again
    document.querySelectorAll('[data-over-limit="true"]').forEach((el) => {
        if (el.parentElement === videoMediaContainer) return;
        delete el.dataset.overLimit;
        el.style.display = 'block';
        changed = true;
    });
    wraps.forEach((el) => {
        if (overLimit.has(el)) {
            el.dataset.overLimit = 'true';
            if (el.style.display !== 'none') {
                el.style.display = 'none';
                changed = true;
            }
        } else if (el.dataset.overLimit === 'true') {
            delete el.dataset.overLimit;
            el.style.display = 'block';
            changed = true;
        }
    });
    updateHiddenTilesBadge(overLimit.size);
    return changed;
}

function refreshTilesLimit() {
    if (applyMaxVisibleTiles()) resizeVideoMedia();
}

function updateHiddenTilesBadge(count) {
    let badge = getId('hiddenTilesBadge');
    if (!count) return badge?.remove();
    if (!badge) {
        badge = document.createElement('button');
        badge.id = 'hiddenTilesBadge';
        badge.type = 'button';
        badge.className = 'hidden-tiles-badge';
        badge.title = window.i18n?.t('More participants', 'tooltips') || 'More participants';
        badge.onclick = () => participantsBtn?.click();
        document.body.appendChild(badge);
    }
    badge.innerHTML = `<i class="fas fa-users"></i> +${count}`;
}

/**
 * A remote peer is talking: keep their tile in view and follow them in the speaker views
 * @param {string} peerId
 */
function markPeerSpeaking(peerId) {
    peerLastSpokeAt.set(peerId, Date.now());
    const wrap = getId(peerId + '_videoWrap');
    // A collapsed participant started speaking: bring their tile back (throttled)
    if (
        conferenceProfile.maxVisibleTiles &&
        wrap?.dataset.overLimit === 'true' &&
        Date.now() - lastTilesLimitRefresh >= 1000
    ) {
        lastTilesLimitRefresh = Date.now();
        refreshTilesLimit();
    }
    handleSpeakerFocus(peerId);
}

// ####################################################
// DOMINANT SPEAKER FOCUS (conferenceProfile.dominantSpeakerFocus)
// In the speaker views, pin whoever keeps talking for a moment (no server-side active speaker in a mesh)
// ####################################################

const speakerFocus = { candidate: null, since: 0, lastHeard: 0, lastSwitch: 0 };

function handleSpeakerFocus(peerId) {
    if (!conferenceProfile.dominantSpeakerFocus || !participantViewMode.value.startsWith('speaker-')) return;
    const now = Date.now();
    if (speakerFocus.candidate !== peerId || now - speakerFocus.lastHeard > 700) {
        speakerFocus.candidate = peerId;
        speakerFocus.since = now;
    }
    speakerFocus.lastHeard = now;
    // Talking for a second and no switch in the last seconds: short sounds don't flip the speaker
    if (now - speakerFocus.since < 1000 || now - speakerFocus.lastSwitch < 3000) return;
    if (pinnedVideoPlayerId === peerId + '___video') return;
    // A pinned screen share or whiteboard stays the shared focus
    if (pinnedVideoPlayerId === 'whiteboard' || String(pinnedVideoPlayerId).endsWith('___screen')) return;
    const pinButton = getId(peerId + '_pinUnpin');
    if (!pinButton) return;
    speakerFocus.lastSwitch = now;
    // Automatic switches must not play the pin/unpin click sound or fall back to the grid
    const wasPinSoundMuted = isPinSoundMuted;
    isPinSoundMuted = true;
    isApplyingParticipantViewMode = true;
    try {
        pinButton.click();
        toggleVideoPin(participantViewMode.value);
    } finally {
        isApplyingParticipantViewMode = false;
        isPinSoundMuted = wasPinSoundMuted;
    }
}

// ####################################################
// OPUS DTX (conferenceProfile.opusDtx)
// ####################################################

/**
 * The Opus encoder follows the usedtx flag of the remote description: set it for what I send
 * @param {string} sdp remote session description
 * @param {boolean} enabled
 * @returns {string} sdp
 */
function setOpusDtx(sdp, enabled) {
    const match = typeof sdp === 'string' ? sdp.match(/a=rtpmap:(\d+) opus\/48000/i) : null;
    if (!match) return sdp;
    return sdp.replace(new RegExp(`(a=fmtp:${match[1]} )([^\\r\\n]*)`), (line, prefix, params) => {
        const list = params
            .split(';')
            .map((p) => p.trim())
            .filter((p) => p && !p.startsWith('usedtx='));
        if (enabled) list.push('usedtx=1');
        return prefix + list.join(';');
    });
}

/**
 * Handle video focus mode (hide all except selected one)
 * @param {object} remoteVideoFocusBtn button
 * @param {object} remoteVideoWrap videoWrapper
 * @param {object} remoteMedia videoMedia
 */
function handleVideoFocusMode(remoteVideoFocusBtn, remoteVideoWrap, remoteMedia) {
    if (remoteVideoFocusBtn) {
        remoteVideoFocusBtn.addEventListener('click', (e) => {
            if (isHideMeActive) {
                return userLog('toast', 'To use this feature, please toggle Hide self view before', 6000);
            }
            isHideALLVideosActive = !isHideALLVideosActive;
            e.target.style.color = isHideALLVideosActive ? 'lime' : 'white';
            if (isHideALLVideosActive) {
                remoteVideoWrap.style.width = '100%';
                remoteVideoWrap.style.height = '100%';
                remoteMedia.setAttribute('focus-mode', 'true');
            } else {
                remoteMedia.removeAttribute('focus-mode');
            }
            const children = videoMediaContainer.children;
            for (let child of children) {
                if (child.id != remoteVideoWrap.id) {
                    child.style.display = isHideALLVideosActive ? 'none' : 'block';
                }
            }
            // Resize after the hidden tiles are shown again, so the screen stage layout sees them
            if (!isHideALLVideosActive) resizeVideoMedia();
        });
    }
}

/**
 * Zoom in/out video element center or by cursor position
 * @param {string} zoomInBtnId
 * @param {string} zoomOutBtnId
 * @param {string} mediaId
 * @param {string} peerId
 */
function handleVideoZoomInOut(statusId, videoWrapId, zoomInBtnId, zoomOutBtnId, mediaId, peerId = null) {
    const id = statusId;
    const videoWrap = getId(videoWrapId);
    const zoomIn = getId(zoomInBtnId);
    const zoomOut = getId(zoomOutBtnId);
    const video = getId(mediaId);

    /**
     * 1.1: This value is used when the `zoomDirection` is 'zoom-in'.
     * It means that when the user scrolls the mouse wheel up (indicating a zoom-in action), the scale factor is set to 1.1.
     * This means that the content will be scaled up to 110% of its original size with each scroll event, effectively making it larger.
     */
    const ZOOM_IN_FACTOR = 1.1;
    /**
     * 0.9: This value is used when the zoomDirection is 'zoom-out'.
     * It means that when the user scrolls the mouse wheel down (indicating a zoom-out action), the scale factor is set to 0.9.
     * This means that the content will be scaled down to 90% of its original size with each scroll event, effectively making it smaller.
     */
    const ZOOM_OUT_FACTOR = 0.9;
    const MAX_ZOOM = 15;
    const MIN_ZOOM = 1;

    let zoom = 1;

    function setTransform() {
        if (isVideoOf(id) || isVideoPrivacyMode(video)) return;
        zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
        video.style.scale = zoom;
    }

    function resetZoom(video) {
        zoom = 1;
        video.style.transform = '';
        video.style.transformOrigin = 'center';
    }

    if (!isMobileDevice) {
        // Tilt-wheel / horizontal swipe (deltaY 0) must not zoom; leave it to native horizontal scrolling
        const isHorizontalWheel = (e) => e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY);

        // Zoom center
        if (ZOOM_CENTER_MODE) {
            video.addEventListener('wheel', (e) => {
                if (isHorizontalWheel(e)) return;
                e.preventDefault();
                e.deltaY < 0 ? (zoom *= 1.2) : (zoom /= 1.2);
                setTransform();
            });
        } else {
            // Zoom on cursor position
            video.addEventListener('wheel', (e) => {
                if (isHorizontalWheel(e)) return;
                e.preventDefault();
                if (isVideoOf(id) || isVideoPrivacyMode(video)) return;

                const rect = videoWrap.getBoundingClientRect();
                const cursorX = e.clientX - rect.left;
                const cursorY = e.clientY - rect.top;

                const zoomDirection = e.deltaY > 0 ? 'zoom-out' : 'zoom-in';
                const scaleFactor = zoomDirection === 'zoom-out' ? ZOOM_OUT_FACTOR : ZOOM_IN_FACTOR;

                zoom *= scaleFactor;
                zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

                video.style.transformOrigin = `${cursorX}px ${cursorY}px`;
                video.style.transform = `scale(${zoom})`;
                video.style.cursor = zoom === 1 ? 'pointer' : zoomDirection;
            });

            videoWrap.addEventListener('mouseleave', () => {
                video.style.cursor = 'pointer';
                if (video.id === myVideo.id && !isScreenStreaming) {
                    resetZoom(video);
                }
            });

            video.addEventListener('mouseleave', () => {
                video.style.cursor = 'pointer';
            });
        }
    }

    if (buttons.local.showZoomInOutBtn) {
        zoomIn.addEventListener('click', () => {
            if (isVideoOf(id)) return userLog('toast', 'Zoom in work when video is on');
            if (isVideoPrivacyMode(video)) return userLog('toast', 'Zoom in not allowed if video on privacy mode');
            zoom = zoom + 0.1;
            setTransform();
        });

        zoomOut.addEventListener('click', () => {
            if (isVideoOf(id)) return userLog('toast', 'Zoom out work when video is on');
            if (isVideoPrivacyMode(video)) return userLog('toast', 'Zoom out not allowed if video on privacy mode');
            zoom = zoom - 0.1;
            setTransform();
        });
    }

    function isVideoOf(id) {
        const videoStatusBtn = getId(id);
        return videoStatusBtn && videoStatusBtn.className === className.videoOff;
    }
    function isVideoPrivacyMode() {
        return video && video.classList.contains('videoCircle');
    }
}

/**
 * Handle Video Picture in Picture mode
 *
 * @param {string} btnId
 * @param {string} videoId
 * @param {string} peerId
 */
function handlePictureInPicture(btnId, videoId, peerId) {
    const btnPiP = getId(btnId);
    const video = getId(videoId);
    const myVideoStatus = getId('myVideoStatusIcon');
    const remoteVideoStatus = getId(peerId + '_videoStatus');
    btnPiP.addEventListener('click', () => {
        if (document.pictureInPictureElement === video) {
            document.exitPictureInPicture().catch((error) => {
                console.error('Failed to exit Picture-in-Picture mode:', error);
            });
        } else if (document.pictureInPictureEnabled) {
            if (
                (myVideoStatus && myVideoStatus.className === className.videoOff) ||
                (remoteVideoStatus && remoteVideoStatus.className === className.videoOff)
            ) {
                return msgPopup('warning', 'Prohibit Picture-in-Picture (PIP) on disabled video', 'top-end', 6000);
            }
            video.requestPictureInPicture().catch((error) => {
                console.error('Failed to enter Picture-in-Picture mode:', error);
                msgPopup('warning', error.message, 'top-end', 6000);
                elemDisplay(btnPiP, false);
            });
        }
    });
    if (video) {
        video.addEventListener('enterpictureinpicture', () => {
            if (btnPiP) setColor(btnPiP, 'lime');
        });
        video.addEventListener('leavepictureinpicture', (event) => {
            console.log('Exited PiP mode');
            if (btnPiP) setColor(btnPiP, 'white');
            // Check if the video is paused
            if (video.paused) {
                // Play the video again
                video.play().catch((error) => {
                    console.error('Error playing video after exit PIP mode:', error);
                });
            }
        });
    }
}

/**
 * Remove video pin media container
 * @param {string} peer_id aka socket.id
 * @param {boolean} force_remove force to remove
 */
function removeVideoPinMediaContainer(peer_id, force_remove = false) {
    //alert(pinnedVideoPlayerId + '==' + peer_id);
    if (
        (isVideoPinned &&
            (pinnedVideoPlayerId == peer_id + '___video' ||
                pinnedVideoPlayerId == peer_id + '___screen' ||
                pinnedVideoPlayerId == peer_id)) ||
        force_remove
    ) {
        elemDisplay(videoPinMediaContainer, false);
        isVideoPinned = false;
        pinnedVideoPlayerId = null;
        pinnedVideoPinButtonId = null;
        restorePinnedVideoToGrid = null;
        videoMediaContainerUnpin();
        if (isChatPinned) {
            chatPin();
        }
        if (isCaptionPinned) {
            captionPin();
        }
        resizeVideoMedia();
    }
}

/**
 * Pin videoMediaContainer
 */
function videoMediaContainerPin() {
    if (!isVideoPinned) {
        videoMediaContainer.style.top = 0;
        videoMediaContainer.style.width = '75%';
        videoMediaContainer.style.height = '100%';
    }
}

/**
 * Unpin videoMediaContainer
 */
function videoMediaContainerUnpin() {
    if (!isVideoPinned) {
        elemDisplay(videoMediaContainer, true, 'flex');
        videoMediaContainer.style.top = 0;
        videoMediaContainer.style.left = '';
        videoMediaContainer.style.right = '';
        videoMediaContainer.style.width = '100%';
        videoMediaContainer.style.height = '100%';
        videoMediaContainer.classList.remove('no-bar-reserve');
        videoPinMediaContainer.classList.remove('no-bar-reserve');
    }
}

/**
 * Handle Video to Img click event
 * @param {string} videoStream uuid video element
 * @param {string} videoToImgBtn uuid snapshot btn
 * @param {string} peer_id socket.id
 */
function handleVideoToImg(videoStream, videoToImgBtn, peer_id = null) {
    const videoTIBtn = getId(videoToImgBtn);
    const video = getId(videoStream);
    videoTIBtn.addEventListener('click', () => {
        if (video.classList.contains('videoCircle')) {
            return userLog('toast', 'Snapshot not allowed if video on privacy mode');
        }
        if (peer_id !== null) {
            // handle remote video snapshot
            const remoteVideoStatusBtn = getId(peer_id + '_videoStatus');
            if (remoteVideoStatusBtn.className === className.videoOn) {
                return takeSnapshot(video);
            }
        } else {
            // handle local video snapshot
            if (myVideoStatusIcon.className === className.videoOn) {
                return takeSnapshot(video);
            }
        }
        userLog('toast', 'Snapshot not work on video disabled');
    });
}

/**
 * Save Video Frame to Image
 * @param {object} video element from where to take the snapshot
 */
function takeSnapshot(video) {
    playSound('snapshot');
    let context, canvas, width, height, dataURL;
    width = video.videoWidth;
    height = video.videoHeight;
    canvas = canvas || document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, width, height);
    dataURL = canvas.toDataURL('image/png'); // or image/jpeg
    // console.log(dataURL);
    saveDataToFile(dataURL, getDataTimeString() + '-SNAPSHOT.png');
}

/**
 * Start session time
 */
function startSessionTime() {
    let callStartTime = Date.now();
    let callElapsedSecondsTime = 0;
    elemDisplay(mySessionTime, true);
    setInterval(function printTime() {
        callElapsedSecondsTime++;
        let callElapsedTime = Date.now() - callStartTime;
        mySessionTime.innerText = getTimeToString(callElapsedTime);
        const myCurrentSessionTime = getId('myCurrentSessionTime');
        if (myCurrentSessionTime) {
            myCurrentSessionTime.innerText = secondsToHms(callElapsedSecondsTime);
        }
    }, 1000);
}

/**
 * Refresh my localVideoMediaStream video status
 * @param {MediaStream} localVideoMediaStream
 */
function refreshMyVideoStatus(localVideoMediaStream) {
    if (!localVideoMediaStream) return;
    // check Track video status
    localVideoMediaStream.getTracks().forEach((track) => {
        if (track.kind === 'video') {
            myVideoStatus = track.enabled;
        }
    });
    syncWakeLockDebounced();
}

/**
 * Refresh my localAudioMediaStream audio status
 * @param {MediaStream} localAudioMediaStream
 */
function refreshMyAudioStatus(localAudioMediaStream) {
    if (!localAudioMediaStream) return;
    // check Track audio status
    localAudioMediaStream.getTracks().forEach((track) => {
        if (track.kind === 'audio') {
            myAudioStatus = track.enabled;
        }
    });
    syncWakeLockDebounced();
}

/**
 * Handle WebRTC left buttons
 */
function manageButtons() {
    // Buttons bar
    setShareRoomBtn();
    setRecordStreamBtn();
    setScreenShareBtn();
    setFullScreenBtn();
    setChatRoomBtn();
    setParticipantsBtn();
    setCaptionRoomBtn();
    setRoomEmojiButton();
    setChatEmojiBtn();
    setChatGifBtn();
    setChatTranslateBtn();
    setMyWhiteboardBtn();
    setEditorBtn();
    setPollBtn();
    setBreakoutBtn();
    setSnapshotRoomBtn();
    setMyFileShareBtn();
    setDocumentPiPBtn();
    setMySettingsBtn();
    setMySettingsExtraBtns();
    setToolbarOverflow();
    setAboutBtn();

    // Buttons bottom
    setAudioBtn();
    setVideoBtn();
    setSwapCameraBtn();
    setHideMeButton();
    setMyHandBtn();
    setLeaveRoomBtn();
}

/**
 * Copy - share room url button click event
 */
function setShareRoomBtn() {
    shareRoomBtn.addEventListener('click', async (e) => {
        shareRoomUrl();
    });
    shareRoomBtn.addEventListener('mouseenter', () => {
        if (isMobileDevice || !buttons.main.showShareQr) return;
        elemDisplay(qrRoomPopupContainer, true);
        screenReaderAccessibility.announceMessage('Room QR code displayed');
    });
    shareRoomBtn.addEventListener('mouseleave', () => {
        if (isMobileDevice || !buttons.main.showShareQr) return;
        elemDisplay(qrRoomPopupContainer, false);
        screenReaderAccessibility.announceMessage('Room QR code hidden');
    });
}

/**
 * Hide myself from room view
 */
function setHideMeButton() {
    hideMeBtn.addEventListener('click', (e) => {
        if (isHideALLVideosActive) {
            return userLog('toast', 'To use this feature, please toggle video focus mode', 6000);
        }
        isHideMeActive = !isHideMeActive;
        handleHideMe(isHideMeActive);
    });
}

/**
 * Audio mute - unmute button click event
 */
function setAudioBtn() {
    audioBtn.addEventListener('click', (e) => {
        if (!useAudio) return showMediaUnavailable('audio');
        if (isPushToTalkActive) return;
        handleAudio(e, false);
    });

    audioBtn.addEventListener('pointerdown', (e) => {
        if (!isPushToTalkActive) return;
        audioBtn.setPointerCapture(e.pointerId);
        setPushToTalkPressed(true);
    });
    audioBtn.addEventListener('pointerup', () => setPushToTalkPressed(false));
    audioBtn.addEventListener('pointercancel', () => setPushToTalkPressed(false));

    document.onkeydown = (e) => {
        if (!isPushToTalkActive || isChatRoomVisible) return;
        if (e.code === 'Space') setPushToTalkPressed(true);
    };
    document.onkeyup = (e) => {
        if (!isPushToTalkActive) return;
        if (e.code === 'Space') {
            e.preventDefault();
            setPushToTalkPressed(false);
        }
    };
    window.addEventListener('blur', () => setPushToTalkPressed(false));
}

function playPushToTalkBlip(pressed) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
        if (!pushToTalkAudioContext || pushToTalkAudioContext.state === 'closed') {
            pushToTalkAudioContext = new AudioContextClass();
        }
        if (pushToTalkAudioContext.state === 'suspended') {
            pushToTalkAudioContext.resume().catch((err) => console.warn('Push-to-talk AudioContext resume', err));
        }

        const oscillator = pushToTalkAudioContext.createOscillator();
        const gain = pushToTalkAudioContext.createGain();
        const now = pushToTalkAudioContext.currentTime;
        const duration = 0.08;

        oscillator.connect(gain);
        gain.connect(pushToTalkAudioContext.destination);
        oscillator.frequency.setValueAtTime(pressed ? 880 : 800, now);
        oscillator.frequency.linearRampToValueAtTime(pressed ? 1200 : 500, now + duration);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        oscillator.start(now);
        oscillator.stop(now + duration);
    } catch (err) {
        console.warn('Unable to play push-to-talk blip', err);
    }
}

function updatePushToTalkUi(enabled, transmitting = false) {
    const audioSplit = getId('audioSplit');
    const status = getId('pushToTalkStatus');
    audioSplit.classList.toggle('ptt-enabled', enabled);
    audioSplit.classList.toggle('ptt-transmitting', enabled && transmitting);
    status.classList.toggle('hidden', !enabled || !transmitting);
    audioBtn.className = enabled ? 'fas fa-microphone-lines' : myAudioStatus ? className.audioOn : className.audioOff;
}

function setPushToTalkPressed(pressed) {
    if (!isPushToTalkActive || pressed === isPushToTalkPressed) return;

    isPushToTalkPressed = pressed;
    playPushToTalkBlip(pressed);
    handleAudio(audioBtn, false, pressed, false);
    updatePushToTalkUi(true, pressed);
    console.log(`Push-to-talk: audio ${pressed ? 'ON' : 'OFF'}`);
}

/**
 * Video hide - show button click event
 */
function setVideoBtn() {
    videoBtn.addEventListener('click', async (e) => {
        if (!useVideo) return showMediaUnavailable('video');
        await handleVideo(e, false);
    });
}

/**
 * Check if can swap or not the cam, if yes show the button else hide it
 */
function setSwapCameraBtn() {
    navigator.mediaDevices.enumerateDevices().then((devices) => {
        const videoInput = devices.filter((device) => device.kind === 'videoinput');
        if (videoInput.length > 1 && isMobileDevice && useVideo) {
            swapCameraBtn.addEventListener('click', (e) => {
                swapCamera();
            });
        } else {
            elemDisplay(swapCameraBtn, false);
        }
    });
}

/**
 * Check if i can share the screen, if yes show button else hide it
 */
function setScreenShareBtn() {
    if ((navigator.getDisplayMedia || navigator.mediaDevices.getDisplayMedia) && buttons.main.showScreenBtn) {
        isScreenSharingSupported = true;
        initScreenShareBtn.addEventListener('click', async (e) => {
            await toggleScreenSharing(true);
        });
        screenShareBtn.addEventListener('click', async (e) => {
            await toggleScreenSharing();
        });
    } else {
        displayElements([
            { element: initScreenShareBtn, display: false },
            { element: screenShareBtn, display: false },
            { element: screenSharingSection, display: false },
            { element: screenSharingTitle, display: false },
            { element: screenFpsDiv, display: false },
            { element: screenQualityDiv, display: false },
        ]);
    }
}

/**
 * Start - Stop Stream recording
 */
function setRecordStreamBtn() {
    if (isMobileDevice) {
        recordingTypeSelect.value = 'camera';
        recordingScreenOption.disabled = true;
    }
    recordStreamBtn.addEventListener('click', (e) => {
        isStreamRecording ? stopStreamRecording() : startStreamRecording();
    });
    recordingActionBtn.addEventListener('click', (e) => {
        recordStreamBtn.click();
    });
}

/**
 * Update the record button label, preserving its icon
 * @param {string} label text to display
 */
function setRecordStreamBtnLabel(label) {
    const icon = recordStreamBtn.querySelector('i');
    recordStreamBtn.textContent = '';
    if (icon) recordStreamBtn.appendChild(icon);
    recordStreamBtn.appendChild(document.createTextNode(' ' + label));

    recordingActionBtn.querySelector('p').textContent = label;
    recordingActionBtn.classList.toggle('recording-active', label === 'Stop Recording');
}

/**
 * Full screen button click event
 */
function setFullScreenBtn() {
    const fsSupported =
        buttons.main.showFullScreenBtn &&
        (document.fullscreenEnabled ||
            document.webkitFullscreenEnabled ||
            document.mozFullScreenEnabled ||
            document.msFullscreenEnabled);

    if (fsSupported) {
        // detect esc from full screen mode
        document.addEventListener('fullscreenchange', (e) => {
            const fullScreenIcon = fullScreenBtn.querySelector('i');

            let fullscreenElement = document.fullscreenElement;
            if (!fullscreenElement) {
                fullScreenIcon.className = className.fsOff;
                isDocumentOnFullScreen = false;
            }
        });
        fullScreenBtn.addEventListener('click', (e) => {
            toggleFullScreen();
        });
    } else {
        elemDisplay(fullScreenBtn, false);
    }
}

/**
 * Chat room buttons click event
 */
function setChatRoomBtn() {
    // adapt chat room size for mobile
    setChatRoomAndCaptionForMobile();
    setActiveConversation('public');
    ensureChatGPTConversationEntry();

    msgerRoomChatItem?.addEventListener('click', () => {
        setActiveConversation('public');
        msgerDraggable.classList.remove('msger-pinned-sidebar-open');
        msgerCPBtn.classList.remove('active');
        syncChatToolbarButtons();
        msgerInput.focus();
        msgerChat.scrollTop = msgerChat.scrollHeight;
    });

    msgerSidebarCloseBtn?.addEventListener('click', () => {
        // Chat was opened only to show participants: close everything instead of leaving the chat visible.
        if (isChatOpenedByParticipantsBtn) {
            hideChatRoomAndEmojiPicker();
            closeAllMsgerParticipantDropdownMenus();
            return;
        }
        msgerDraggable.classList.remove('msger-pinned-sidebar-open');
        msgerCPBtn.classList.remove('active');
        syncChatToolbarButtons();
        closeAllMsgerParticipantDropdownMenus();
    });

    window.addEventListener('resize', () => {
        closeAllMsgerParticipantDropdownMenus();
        if (isChatRoomVisible) {
            if (isMobileDevice) {
                if (isChatPinned) {
                    chatUnpin();
                }
                setSP('--msger-width', '99%');
                setSP('--msger-height', '99%');
                elemDisplay(msgerTogglePin, false);
            }
            syncParticipantsPanelVisibility();
        }
    });

    // Search peer by name
    searchPeerBarName.addEventListener('keyup', () => {
        searchPeer();
    });
    document.addEventListener('pointerdown', handleMsgerDropdownOutsidePress);
    document.addEventListener('click', handleMsgerDropdownOutsidePress);
    document.addEventListener('pointerdown', handleMsgerParticipantDropdownDocumentClick);
    document.addEventListener('click', handleMsgerParticipantDropdownDocumentClick);
    msgerCPList?.addEventListener('scroll', closeAllMsgerParticipantDropdownMenus);

    // open hide chat room
    chatRoomBtn.addEventListener('click', (e) => {
        !isChatRoomVisible ? showChatRoomDraggable() : hideChatRoomAndEmojiPicker();
    });

    // pin/unpin
    msgerTogglePin.addEventListener('click', () => {
        toggleChatPin();
    });

    // ghost theme + undo
    msgerTheme.addEventListener('click', () => {
        const icon = msgerTheme.querySelector('i');
        if (icon.className == className.ghost) {
            icon.className = className.undo;
            setSP('--msger-bg', 'rgba(0, 0, 0, 0.100)');
        } else {
            icon.className = className.ghost;
            setTheme();
        }
    });

    // dropdown chat menu
    msgerDropDownMenuBtn.addEventListener('click', () => {
        toggleChatDropDownMenu();
    });

    // dropdown participants menus
    msgerCPDropDownMenuBtn?.addEventListener('click', () => {
        toggleParticipantsDropDownMenu(msgerCPDropDownContent, msgerSidebarDropDownContent);
    });

    msgerSidebarDropDownMenuBtn?.addEventListener('click', () => {
        toggleParticipantsDropDownMenu(msgerSidebarDropDownContent, msgerCPDropDownContent);
    });

    // show msger participants section
    msgerCPBtn.addEventListener('click', () => {
        if (isChatPinned) {
            const isOpen = msgerDraggable.classList.toggle('msger-pinned-sidebar-open');
            msgerCPBtn.classList.toggle('active', isOpen);
            syncChatToolbarButtons();
            if (isOpen) {
                searchPeerBarName?.focus();
            } else {
                closeAllMsgerParticipantDropdownMenus();
            }
            return;
        }
        if (shouldDockParticipantsPanel()) {
            syncParticipantsPanelVisibility(true);
            return;
        }
        syncParticipantsPanelVisibility(!isParticipantsVisible);
    });

    // hide msger participants section
    msgerCPCloseBtn.addEventListener('click', () => {
        syncParticipantsPanelVisibility(false);
    });

    // clean chat messages
    msgerClean.addEventListener('click', (e) => {
        if (chatMessages.length != 0) {
            return cleanMessages();
        }
        userLog('info', 'No chat messages to delete');
    });

    // save chat messages to file
    msgerSaveBtn.addEventListener('click', (e) => {
        if (chatMessages.length != 0) {
            return downloadChatMsgs();
        }
        userLog('info', 'No chat messages to save');
    });

    // close chat room - show left button and status menu if hide
    msgerClose.addEventListener('click', (e) => {
        chatMinimize();
        hideChatRoomAndEmojiPicker();
        showButtonsBarAndMenu();
    });

    // Maximize chat
    msgerMaxBtn.addEventListener('click', (e) => {
        chatMaximize();
    });
    // minimize chat
    msgerMinBtn.addEventListener('click', (e) => {
        chatMinimize();
    });

    // Markdown on-off
    msgerMarkdownBtn.addEventListener('click', (e) => {
        isChatMarkdownOn = !isChatMarkdownOn;
        setColor(msgerMarkdownBtn, isChatMarkdownOn ? 'lime' : 'white');
    });

    // share file from chat
    msgerShareFileBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const shareTarget = getConversationShareTarget('a file');
        if (!shareTarget) return;
        selectFileToShare(shareTarget.peerId, shareTarget.broadcast, shareTarget.peerName);
    });

    // open Video Url Player
    const openVideoUrlShare = () => {
        const shareTarget = getConversationShareTarget('video or audio');
        if (!shareTarget) return;
        sendVideoUrl(shareTarget.videoPeerId, shareTarget.peerName, shareTarget.broadcast);
    };
    msgerVideoUrlBtn.addEventListener('click', openVideoUrlShare);
    shareMediaBtn.addEventListener('click', openVideoUrlShare);

    // Execute a function when the user releases a key on the keyboard
    msgerInput.addEventListener('keyup', (e) => {
        // Number 13 is the "Enter" key on the keyboard
        if (e.keyCode === 13 && (isMobileDevice || !e.shiftKey)) {
            e.preventDefault();
            msgerSendBtn.click();
        }
    });

    // on input check 4emoji from map
    msgerInput.oninput = function () {
        if (isChatPasteTxt) return;
        for (let i in chatInputEmoji) {
            let regex = new RegExp(escapeSpecialChars(i), 'gim');
            this.value = this.value.replace(regex, chatInputEmoji[i]);
        }
        checkLineBreaks();
    };

    msgerInput.onpaste = () => {
        isChatPasteTxt = true;
        checkLineBreaks();
    };

    // clean input msg txt
    msgerCleanTextBtn.addEventListener('click', (e) => {
        cleanMessageInput();
    });

    // paste to input msg txt
    msgerPasteBtn.addEventListener('click', (e) => {
        pasteToMessageInput();
    });

    // chat show on message
    msgerShowChatOnMsg.addEventListener('change', (e) => {
        playSound('switch');
        showChatOnMessage = e.currentTarget.checked;
        showChatOnMessage
            ? userLog('switch', 'Chat will be shown, when you receive a new message', undefined, undefined, true)
            : userLog('switch', 'Chat not will be shown, when you receive a new message', undefined, undefined, false);
        lsSettings.show_chat_on_msg = showChatOnMessage;
        lS.setSettings(lsSettings);
    });

    // speech incoming message
    if (isSpeechSynthesisSupported) {
        msgerSpeechMsg.addEventListener('change', (e) => {
            playSound('switch');
            speechInMessages = e.currentTarget.checked;
            speechInMessages
                ? userLog(
                      'switch',
                      'When You receive a new message, it will be converted into speech',
                      undefined,
                      undefined,
                      true
                  )
                : userLog('switch', 'You have disabled speech messages', undefined, undefined, false);
            lsSettings.speech_in_msg = speechInMessages;
            lS.setSettings(lsSettings);
        });
    } else {
        elemDisplay(msgerSpeechMsgDiv, false);
    }

    // chat time format
    msgerTime12h.addEventListener('change', (e) => {
        playSound('switch');
        setChatTime12h(e.currentTarget.checked);
        lsSettings.chat_time_12h = chatTime12h;
        lS.setSettings(lsSettings);
    });

    // chat send msg
    msgerSendBtn.addEventListener('click', async (e) => {
        // prevent refresh page
        e.preventDefault();
        await sendChatMessage();
    });

    // adapt input font size 4 mobile
    if (isMobileDevice) msgerInput.style.fontSize = 'xx-small';
}

/**
 * Participants room buttons click event
 */
function setParticipantsBtn() {
    if (participantsActionsDropdown && participantsActionsButton && participantsActionsMenu) {
        let closeTimeout;
        const openMenu = () => {
            clearTimeout(closeTimeout);
            participantsActionsMenu.classList.add('show');
            participantsActionsButton.setAttribute('aria-expanded', 'true');
        };
        const closeMenu = () => {
            clearTimeout(closeTimeout);
            participantsActionsMenu.classList.remove('show');
            participantsActionsButton.setAttribute('aria-expanded', 'false');
        };
        const scheduleClose = () => {
            clearTimeout(closeTimeout);
            closeTimeout = setTimeout(closeMenu, 180);
        };

        participantsActionsButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            participantsActionsMenu.classList.contains('show') ? closeMenu() : openMenu();
        });

        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
            participantsActionsButton.addEventListener('mouseenter', openMenu);
            participantsActionsButton.addEventListener('mouseleave', scheduleClose);
            participantsActionsMenu.addEventListener('mouseenter', openMenu);
            participantsActionsMenu.addEventListener('mouseleave', scheduleClose);
        }

        participantsActionsMenu.addEventListener('click', closeMenu);
        document.addEventListener('click', (e) => {
            if (!participantsActionsDropdown.contains(e.target)) closeMenu();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMenu();
        });
    }

    participantsInviteBtn.addEventListener('click', () => {
        shareRoomUrl();
    });
    participantsCopyInviteLinkBtn.addEventListener('click', () => {
        copyRoomURL();
    });
    participantsEmailInviteBtn.addEventListener('click', () => {
        shareRoomByEmail();
    });
    participantsBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        const openedChatForParticipants = !isChatRoomVisible;

        if (!isMobileDevice && canBePinned()) {
            if (isCaptionPinned) {
                userLog('toast', 'Please unpin the Caption that appears to be currently pinned');
                return;
            }

            if (isChatRoomVisible && isChatPinned && msgerDraggable.classList.contains('msger-pinned-sidebar-open')) {
                if (isChatOpenedByParticipantsBtn) {
                    hideChatRoomAndEmojiPicker();
                    isChatOpenedByParticipantsBtn = false;
                    return;
                }

                msgerDraggable.classList.remove('msger-pinned-sidebar-open');
                msgerCPBtn.classList.remove('active');
                syncChatToolbarButtons();
                closeAllMsgerParticipantDropdownMenus();
                screenReaderAccessibility.announceMessage('Participants list closed');
                return;
            }

            msgerDraggable.classList.add('msger-pinned-sidebar-open');

            isOpeningParticipants = true;
            msgerCPBtn.classList.add('active');

            !isChatRoomVisible ? showChatRoomDraggable() : syncChatToolbarButtons();

            isChatOpenedByParticipantsBtn = openedChatForParticipants;

            if (!isChatPinned) {
                chatPin();
            }

            // Wait for the panel-slide-in animation to play before overlaying the participants sidebar.
            await sleep(500);

            isOpeningParticipants = false;
            if (!isChatRoomVisible) {
                syncChatToolbarButtons();
                return;
            }
            msgerCPBtn.classList.add('active');
            syncChatToolbarButtons();
            searchPeerBarName?.focus();
            screenReaderAccessibility.announceMessage('Participants list opened');
            return;
        }

        if (!isChatRoomVisible) {
            showChatRoomDraggable();
        }

        const shouldShowParticipants = !isParticipantsVisible;
        const shouldHideChatWithParticipants = !shouldShowParticipants && isChatOpenedByParticipantsBtn;

        if (shouldHideChatWithParticipants) {
            hideChatRoomAndEmojiPicker();
            isChatOpenedByParticipantsBtn = false;
            return;
        }

        isChatOpenedByParticipantsBtn = shouldShowParticipants ? openedChatForParticipants : false;

        syncParticipantsPanelVisibility(shouldShowParticipants);

        if (shouldShowParticipants) {
            searchPeerBarName?.focus();
            screenReaderAccessibility.announceMessage('Participants list opened');
            return;
        }

        screenReaderAccessibility.announceMessage('Participants list closed');
    });
}

function openPinnedParticipantsSidebar(announce = false) {
    if (!isChatPinned) {
        return;
    }

    msgerDraggable.classList.add('msger-pinned-sidebar-open');
    msgerCPBtn.classList.add('active');
    searchPeerBarName?.focus();

    if (announce) {
        screenReaderAccessibility.announceMessage('Pinned chat participants opened');
    }
}

/**
 * Caption room buttons click event
 */
function setCaptionRoomBtn() {
    if (buttons.main.showCaptionRoomBtn) {
        // open hide caption
        captionBtn.addEventListener('click', (e) => {
            !isCaptionBoxVisible ? showCaptionDraggable() : hideCaptionBox();
        });

        // Maximize caption
        captionMaxBtn.addEventListener('click', (e) => {
            captionMaximize();
        });
        // minimize caption
        captionMinBtn.addEventListener('click', (e) => {
            captionMinimize();
        });

        // toggle caption pin
        captionTogglePin.addEventListener('click', () => {
            toggleCaptionPin();
        });

        // ghost theme + undo
        captionTheme.addEventListener('click', (e) => {
            if (e.target.className == className.ghost) {
                e.target.className = className.undo;
                setSP('--msger-bg', 'rgba(0, 0, 0, 0.100)');
            } else {
                e.target.className = className.ghost;
                setTheme();
            }
        });

        // clean caption transcripts
        captionClean.addEventListener('click', (e) => {
            if (transcripts.length != 0) {
                return cleanCaptions();
            }
            userLog('info', 'No captions to delete');
        });

        // save caption transcripts to file
        captionSaveBtn.addEventListener('click', (e) => {
            if (transcripts.length != 0) {
                return downloadCaptions();
            }
            userLog('info', 'No captions to save');
        });

        // dropdown caption menu
        // Prevent drag handler on captionHeader from intercepting dropdown interactions
        captionDropDownContent.addEventListener('mousedown', (e) => e.stopPropagation());
        captionDropDownMenuBtn.addEventListener('mousedown', (e) => e.stopPropagation());

        captionDropDownMenuBtn.addEventListener('click', () => {
            toggleCaptionDropDownMenu();
        });

        // transcript show on message
        transcriptShowOnMsgEl.addEventListener('change', (e) => {
            playSound('switch');
            transcriptShowOnMsg = e.currentTarget.checked;
            transcriptShowOnMsg
                ? userLog(
                      'switch',
                      'Caption will be shown, when you receive a new transcript',
                      undefined,
                      undefined,
                      true
                  )
                : userLog(
                      'switch',
                      'Caption will not be shown, when you receive a new transcript',
                      undefined,
                      undefined,
                      false
                  );
            lsSettings.transcript_show_on_msg = transcriptShowOnMsg;
            lS.setSettings(lsSettings);
        });

        // transcript send to all
        transcriptSendToAllEl.addEventListener('change', (e) => {
            playSound('switch');
            transcriptSendToAll = e.currentTarget.checked;
            transcriptSendToAll
                ? userLog('switch', 'Transcription will be sent to all participants', undefined, undefined, true)
                : userLog('switch', 'Transcription will not be sent to participants', undefined, undefined, false);
            lsSettings.transcript_send_to_all = transcriptSendToAll;
            lS.setSettings(lsSettings);
        });

        // Whisper mode: switch between Web Speech API and server-side Whisper.
        // The WebRTC call is never affected by this toggle.
        transcriptWhisperModeEl?.addEventListener('change', (e) => {
            playSound('switch');
            const enabled = setWhisperMode(e.currentTarget.checked);
            // setWhisperMode may refuse while a transcription is running.
            e.currentTarget.checked = enabled;
            enabled
                ? userLog('switch', 'Server-side Whisper transcription enabled', undefined, undefined, true)
                : userLog('switch', 'Using browser Web Speech transcription', undefined, undefined, false);
        });

        // close caption box - show left button and status menu if hide
        captionClose.addEventListener('click', (e) => {
            captionMinimize();
            hideCaptionBox();
            showButtonsBarAndMenu();
        });

        // hide it
        elemDisplay(speechRecognitionStop, false);

        // Start/stop transcription. Handlers branch on the selected mode so the
        // same buttons drive either the Web Speech API or server-side Whisper.
        speechRecognitionStart.addEventListener('click', (e) => {
            // Transcription can only capture speech when the microphone is on.
            if (!myAudioStatus) {
                confirmTranscriptionStartWithAudioOff();
                return;
            }
            startTranscription();
        });
        speechRecognitionStop.addEventListener('click', (e) => {
            if (whisperMode) return stopWhisperTranscription();
            if (speechRecognition) stopSpeech();
        });
        elemDisplay(captionFooter, !!speechRecognition || isWhisperAvailable(), 'flex');
    } else {
        elemDisplay(captionBtn, false);
        // https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API#browser_compatibility
    }
}

/**
 * Start transcription using the selected mode (Web Speech API or server-side Whisper).
 */
function startTranscription() {
    if (whisperMode) return startWhisperTranscription();
    if (speechRecognition) startSpeech();
}

/**
 * Transcription can only capture speech when the microphone is on. Ask the user
 * to turn it on before starting.
 */
function confirmTranscriptionStartWithAudioOff() {
    Swal.fire({
        allowOutsideClick: false,
        background: swBg,
        position: 'center',
        imageUrl: images.caption,
        title: 'Your microphone is off',
        text: 'Transcription needs your microphone on to capture your speech. Turn it on to start transcribing.',
        showCancelButton: true,
        confirmButtonText: 'Turn on microphone',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            if (!myAudioStatus && audioBtn) {
                audioBtn.click();
            }
            startTranscription();
        }
    });
}

/**
 * Reveal the transcription UI when the server offers Whisper, even if the
 * browser has no Web Speech API. Called once server info is received.
 */
function applyWhisperUiAvailability() {
    if (!isWhisperAvailable()) return;
    if (transcriptWhisperLi) transcriptWhisperLi.classList.remove('hidden');
    if (buttons.main.showCaptionRoomBtn) {
        elemDisplay(captionBtn, true);
        elemDisplay(captionFooter, true, 'flex');
    }
    // Hide the Web-Speech-only language/dialect selectors when they are irrelevant.
    updateTranscriptionSelectsVisibility();
}

/**
 * Set room emoji reaction button
 */
function setRoomEmojiButton() {
    // Map sound emojis to their shortcodes for sound playback
    const soundEmojis = [
        { emoji: '👍', shortcodes: ':+1:' },
        { emoji: '👎', shortcodes: ':-1:' },
        { emoji: '👌', shortcodes: ':ok_hand:' },
        { emoji: '😀', shortcodes: ':grinning:' },
        { emoji: '😃', shortcodes: ':smiley:' },
        { emoji: '😂', shortcodes: ':joy:' },
        { emoji: '😘', shortcodes: ':kissing_heart:' },
        { emoji: '❤️', shortcodes: ':heart:' },
        { emoji: '🎺', shortcodes: ':trumpet:' },
        { emoji: '🎉', shortcodes: ':tada:' },
        { emoji: '😮', shortcodes: ':open_mouth:' },
        { emoji: '👏', shortcodes: ':clap:' },
        { emoji: '✨', shortcodes: ':sparkles:' },
        { emoji: '⭐', shortcodes: ':star:' },
        { emoji: '🌟', shortcodes: ':star2:' },
        { emoji: '💫', shortcodes: ':dizzy:' },
        { emoji: '🚀', shortcodes: ':rocket:' },
    ];

    const header = document.createElement('div');
    header.className = 'room-emoji-header';

    const title = document.createElement('div');
    title.className = 'room-emoji-title';

    const titleMark = document.createElement('span');
    titleMark.className = 'room-emoji-title-mark';
    titleMark.innerHTML = '<i class="fas fa-face-smile" aria-hidden="true"></i>';

    const titleText = document.createElement('span');
    titleText.className = 'room-emoji-title-text';
    titleText.textContent = 'Room Reactions';

    title.appendChild(titleMark);
    title.appendChild(titleText);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'room-emoji-close-btn';
    closeBtn.setAttribute('aria-label', 'Close room reactions');
    closeBtn.innerHTML = icons.close;

    header.appendChild(title);
    header.appendChild(closeBtn);

    const tabContainer = document.createElement('div');
    tabContainer.className = 'room-emoji-tab-container';
    tabContainer.setAttribute('role', 'tablist');
    tabContainer.setAttribute('aria-label', 'Room reactions categories');

    function createRoomEmojiTab(id, iconClass, label, panelId) {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.id = id;
        tab.innerHTML = `<i class="${iconClass}" aria-hidden="true"></i><span>${label}</span>`;
        tab.className = 'room-emoji-tab';
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', 'false');
        tab.setAttribute('aria-controls', panelId);
        tabContainer.appendChild(tab);
        return tab;
    }

    const allTab = createRoomEmojiTab('roomEmojiAllTab', 'fas fa-face-smile', 'All', 'roomEmojiMart');
    const soundTab = createRoomEmojiTab('roomEmojiSoundsTab', 'fas fa-volume-high', 'Sounds', 'roomEmojiSounds');
    const gifTab = createRoomEmojiTab('roomEmojiGifTab', 'fas fa-film', 'GIF', 'roomEmojiGif');
    elemDisplay(gifTab, false); // shown by initRoomGif() once KLIPY GIF search is available

    // EmojiMart picker (default)
    const emojiMartDiv = document.createElement('div');
    emojiMartDiv.id = 'roomEmojiMart';
    emojiMartDiv.className = 'room-emoji-mart';
    emojiMartDiv.setAttribute('role', 'tabpanel');
    const pickerRoomOptions = {
        theme: 'dark',
        onEmojiSelect: sendEmojiToRoom,
    };
    const emojiRoomPicker = new EmojiMart.Picker(pickerRoomOptions);
    emojiMartDiv.appendChild(emojiRoomPicker);

    // Custom sound emoji grid (6 per row, circular hover effect)
    const emojiGrid = document.createElement('div');
    emojiGrid.id = 'roomEmojiSounds';
    emojiGrid.className = 'room-emoji-grid';
    emojiGrid.setAttribute('role', 'tabpanel');

    soundEmojis.forEach(({ emoji, shortcodes }) => {
        const btn = document.createElement('button');
        btn.textContent = emoji;
        btn.className = 'room-emoji-btn';
        btn.onclick = () => sendEmojiToRoom({ native: emoji, shortcodes });
        emojiGrid.appendChild(btn);
    });

    // GIF tab: same KLIPY picker used in chat (GifSearch), wired up by initRoomGif()
    const gifPanel = document.createElement('div');
    gifPanel.id = 'roomEmojiGif';
    gifPanel.className = 'room-emoji-gif';
    gifPanel.setAttribute('role', 'tabpanel');

    const gifSearchInput = document.createElement('input');
    gifSearchInput.id = 'roomGifSearchInput';
    gifSearchInput.className = 'chat-gif-search';
    gifSearchInput.type = 'search';
    gifSearchInput.autocomplete = 'off';
    gifSearchInput.setAttribute('aria-label', 'Search GIFs');

    const gifResults = document.createElement('div');
    gifResults.id = 'roomGifResults';
    gifResults.className = 'chat-gif-results';

    const gifStatus = document.createElement('div');
    gifStatus.id = 'roomGifStatus';
    gifStatus.className = 'chat-gif-status hidden';
    gifStatus.setAttribute('aria-live', 'polite');

    const gifAttribution = document.createElement('a');
    gifAttribution.className = 'chat-gif-attribution';
    gifAttribution.href = 'https://klipy.com';
    gifAttribution.target = '_blank';
    gifAttribution.rel = 'noopener noreferrer';
    gifAttribution.setAttribute('translate', 'no');
    gifAttribution.textContent = 'Powered by KLIPY';

    gifPanel.appendChild(gifSearchInput);
    gifPanel.appendChild(gifResults);
    gifPanel.appendChild(gifStatus);
    gifPanel.appendChild(gifAttribution);

    gifSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            toggleEmojiPicker();
            roomEmojiPickerBtn.focus();
        }
    });

    const roomEmojiTabs = [
        { tab: allTab, panel: emojiMartDiv },
        { tab: soundTab, panel: emojiGrid },
        { tab: gifTab, panel: gifPanel },
    ];

    function setActiveRoomEmojiTab(activeTab) {
        roomEmojiTabs.forEach(({ tab, panel }) => {
            const isActive = tab === activeTab;
            tab.classList.toggle('active', isActive);
            tab.setAttribute('aria-selected', String(isActive));
            panel.classList.toggle('visible', isActive);
        });
        if (activeTab === gifTab) openRoomGif();
    }

    roomEmojiTabs.forEach(({ tab }) => {
        tab.onclick = () => setActiveRoomEmojiTab(tab);
    });
    setActiveRoomEmojiTab(allTab);

    // Picker container
    emojiPickerContainer.innerHTML = '';
    emojiPickerContainer.appendChild(header);
    emojiPickerContainer.appendChild(tabContainer);
    emojiPickerContainer.appendChild(emojiMartDiv);
    emojiPickerContainer.appendChild(emojiGrid);
    emojiPickerContainer.appendChild(gifPanel);
    elemDisplay(emojiPickerContainer, false);

    initRoomGif();

    if (!isMobileDevice) {
        dragElement(emojiPickerContainer, header);
    }

    roomEmojiPickerBtn.addEventListener('click', (e) => {
        toggleEmojiPicker();
    });
    setMyHandReactionsDropdown();
    myHandRoomReactionsBtn.addEventListener('click', (e) => {
        toggleEmojiPicker();
    });
    closeBtn.addEventListener('click', (e) => {
        toggleEmojiPicker();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || emojiPickerContainer.style.display !== 'block') return;
        e.stopPropagation();
        toggleEmojiPicker();
        roomEmojiPickerBtn.focus();
    });

    function sendEmojiToRoom(data) {
        const message = {
            type: 'roomEmoji',
            room_id: roomId,
            peer_name: myPeerName,
            emoji: data.native,
            shortcodes: data.shortcodes,
        };
        if (thereArePeerConnections()) {
            sendToServer('message', message);
        }
        handleEmoji(message);
    }

    function toggleEmojiPicker() {
        const roomEmojiPickerIcon = roomEmojiPickerBtn.querySelector('i');
        const isOpen = emojiPickerContainer.style.display !== 'block';
        emojiPickerContainer.style.display = isOpen ? 'block' : 'none';
        roomEmojiPickerBtn.classList.toggle('is-active', isOpen);
        roomEmojiPickerBtn.setAttribute('aria-pressed', String(isOpen));
        myHandRoomReactionsBtn.classList.toggle('is-active', isOpen);
        myHandRoomReactionsBtn.setAttribute('aria-pressed', String(isOpen));
        setColor(roomEmojiPickerIcon, isOpen ? '#ffd600' : 'var(--btn-bar-bg-color)');
        setColor(myHandRoomReactionsBtn.querySelector('i'), isOpen ? '#ffd600' : '');
    }
}

/**
 * Raise Hand chevron: dropup with the Room Reactions entry, opened on hover or click like the other toolbar chevrons
 */
function setMyHandReactionsDropdown() {
    let closeTimeout;
    const openMenu = () => {
        clearTimeout(closeTimeout);
        myHandReactionsMenu.classList.add('show');
        myHandReactionsBtn.setAttribute('aria-expanded', 'true');
    };
    const closeMenu = () => {
        clearTimeout(closeTimeout);
        myHandReactionsMenu.classList.remove('show');
        myHandReactionsBtn.setAttribute('aria-expanded', 'false');
    };
    const scheduleClose = () => {
        clearTimeout(closeTimeout);
        closeTimeout = setTimeout(closeMenu, 180);
    };

    myHandReactionsBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        myHandReactionsMenu.classList.contains('show') ? closeMenu() : openMenu();
    });

    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        myHandReactionsBtn.addEventListener('mouseenter', openMenu);
        myHandReactionsBtn.addEventListener('mouseleave', scheduleClose);
        myHandReactionsMenu.addEventListener('mouseenter', openMenu);
        myHandReactionsMenu.addEventListener('mouseleave', scheduleClose);
    }

    myHandReactionsMenu.addEventListener('click', closeMenu);
    // Keep the menu open while flipping the switch (stopPropagation skips the close above)
    myHandGestureBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setGestureHandRaise(!gestureHandRaiseEnabled);
    });
    document.addEventListener('click', (e) => {
        if (!myHandReactionsDropdown.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMenu();
    });
}

/**
 * Emoji picker chat room button click event
 */
function setChatEmojiBtn() {
    msgerEmojiBtn.addEventListener('click', (e) => {
        // prevent refresh page
        e.preventDefault();
        if (isMobileDevice || e.detail === 0) {
            hideShowEmojiPicker();
            return;
        }
        // Mouse: hover already opens the picker, the click pins it against mouseleave (click again to close)
        if (isChatEmojiLocked) {
            hideChatEmojiPicker();
        } else {
            showChatEmojiPicker();
            setChatEmojiLocked(true);
        }
    });
    if (!isMobileDevice) {
        msgerEmojiBtn.addEventListener('mouseenter', () => !isChatEmojiVisible && showChatEmojiPicker());
        msgerEmojiBtn.closest('.msger-composer')?.addEventListener('mouseleave', () => {
            if (!isChatEmojiLocked) hideChatEmojiPicker();
        });
    }
    // Add emoji picker
    const pickerOptions = {
        theme: 'dark',
        onEmojiSelect: addEmojiToMsg,
    };
    const emojiPicker = new EmojiMart.Picker(pickerOptions);
    msgerEmojiPicker.appendChild(emojiPicker);

    handleClickOutside(emojiPicker, msgerEmojiBtn, () => {
        if (isChatEmojiVisible) {
            hideChatEmojiPicker();
        }
    });

    const closeOnEscape = (e) => {
        if (e.key !== 'Escape' || !isChatEmojiVisible) return;
        e.stopPropagation();
        hideChatEmojiPicker();
        msgerEmojiBtn.focus();
    };
    // Document level so Esc works even when focus is not inside the picker (e.g. opened by hover)
    document.addEventListener('keydown', closeOnEscape);
}

/**
 * Add emoji to chat message: one pick closes the picker (Zoom/Teams style), Shift+click keeps it open to add several
 * @param {object} data emoji-mart emoji data
 * @param {Event} event click/keyboard event
 */
function addEmojiToMsg(data, event) {
    msgerInput.value += data.native;
    if (event?.shiftKey) return;
    hideChatEmojiPicker();
    if (!isMobileDevice) msgerInput.focus();
}

/**
 * GIF picker (KLIPY) chat room button click event
 */
function setChatGifBtn() {
    if (!msgerGifBtn || !msgerGifPicker) return;

    msgerGifBtn.addEventListener('click', (e) => {
        e.preventDefault();
        toggleChatGif();
    });

    msgerGifSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            setChatGifOpen(false);
            msgerGifBtn.focus();
        }
    });

    handleClickOutside(msgerGifPicker, msgerGifBtn, () => {
        if (isChatGifVisible) setChatGifOpen(false);
    });

    initChatGif();
}

/**
 * Init the GIF picker. Idempotent: called when the room UI is ready and again once serverInfo arrives.
 */
function initChatGif() {
    if (!msgerGifBtn || chatGifSearch) return;
    if (!buttons.chat.showGifBtn || !gifSearchConfig || typeof GifSearch === 'undefined') {
        elemDisplay(msgerGifBtn, false);
        return;
    }
    try {
        chatGifSearch = new GifSearch({
            apiKey: gifSearchConfig.apiKey,
            contentFilter: gifSearchConfig.contentFilter,
            container: msgerGifPicker,
            input: msgerGifSearchInput,
            results: msgerGifResults,
            status: msgerGifStatus,
            onSelect: (url) => {
                setChatGifOpen(false);
                sendGif(url);
            },
        });
        elemDisplay(msgerGifBtn, true, 'inline-flex');
    } catch (err) {
        console.warn('GIF search init failed', err?.message || err);
        elemDisplay(msgerGifBtn, false);
    }
}

/**
 * Init the Room Reactions GIF tab. Idempotent: called when the picker is built and again once serverInfo arrives.
 */
function initRoomGif() {
    const gifTab = getId('roomEmojiGifTab');
    if (!gifTab || roomGifSearch) return;
    if (!gifSearchConfig || typeof GifSearch === 'undefined') {
        elemDisplay(gifTab, false);
        return;
    }
    try {
        roomGifSearch = new GifSearch({
            apiKey: gifSearchConfig.apiKey,
            contentFilter: gifSearchConfig.contentFilter,
            container: getId('roomEmojiGif'),
            input: getId('roomGifSearchInput'),
            results: getId('roomGifResults'),
            status: getId('roomGifStatus'),
            onSelect: (url) => sendRoomGif(url),
        });
        elemDisplay(gifTab, true, 'inline-flex');
    } catch (err) {
        console.warn('Room GIF search init failed', err?.message || err);
        elemDisplay(gifTab, false);
    }
}

function openRoomGif() {
    if (!roomGifSearch) return;
    roomGifSearch.open();
    if (!isMobileDevice) getId('roomGifSearchInput')?.focus();
}

/**
 * Send a GIF reaction to the room, shown over my video tile
 * @param {string} url KLIPY media URL
 */
function sendRoomGif(url) {
    if (!isValidRoomGifUrl(url)) return;
    const message = {
        type: 'roomGif',
        room_id: roomId,
        peer_id: myPeerId,
        peer_name: myPeerName,
        gif: url,
    };
    if (thereArePeerConnections()) {
        sendToServer('message', message);
    }
    handleRoomGif(message);
}

/**
 * Chat translation button: opens the language picker. The picked language applies to my outgoing messages only.
 */
function setChatTranslateBtn() {
    if (!msgerTranslateBtn || !msgerTranslatePicker) return;

    msgerTranslateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        setChatTranslateOpen(!isChatTranslateVisible);
    });

    msgerTranslatePicker.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            setChatTranslateOpen(false);
            msgerTranslateBtn.focus();
        }
    });

    msgerTranslatePicker.addEventListener('click', (e) => {
        const item = e.target.closest('.chat-translate-item');
        if (!item) return;
        selectChatTranslateLang(item.dataset.lang || '');
        setChatTranslateOpen(false);
        msgerInput.focus();
    });

    handleClickOutside(msgerTranslatePicker, msgerTranslateBtn, () => {
        if (isChatTranslateVisible) setChatTranslateOpen(false);
    });

    initChatTranslate();
}

/**
 * Init the chat translation button and language list. Idempotent: called when the room UI is ready
 * and again once serverInfo arrives. The button stays hidden unless the server enables translation.
 */
function initChatTranslate() {
    if (!msgerTranslateBtn || !msgerTranslateList) return;
    const languages = chatTranslationConfig?.languages;
    if (!buttons.chat.showTranslateBtn || !Array.isArray(languages) || !languages.length) {
        selectChatTranslateLang('');
        setChatTranslateOpen(false);
        elemDisplay(msgerTranslateBtn, false);
        return;
    }
    if (!msgerTranslateList.querySelector('[data-lang]:not([data-lang=""])')) {
        languages.forEach(({ code, name }) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'chat-translate-item';
            item.setAttribute('role', 'option');
            item.setAttribute('translate', 'no');
            item.dataset.lang = code;
            item.textContent = name;
            msgerTranslateList.appendChild(item);
        });
    }
    elemDisplay(msgerTranslateBtn, true, 'inline-flex');
}

function setChatTranslateOpen(isOpen) {
    if (!msgerTranslateBtn || !msgerTranslatePicker) return;
    if (isOpen && !chatTranslationConfig) return;
    if (isOpen && isChatEmojiVisible) hideChatEmojiPicker();
    if (isOpen && isChatGifVisible) setChatGifOpen(false);
    isChatTranslateVisible = isOpen;
    msgerTranslatePicker.classList.toggle('show', isOpen);
    msgerTranslateBtn.setAttribute('aria-expanded', String(isOpen));
    syncChatTranslateBtn();
    if (isOpen) msgerTranslatePicker.querySelector('.chat-translate-item.active')?.scrollIntoView({ block: 'nearest' });
}

/**
 * Color the translate button like the other chat buttons: yellow while the picker is open (Emoji/GIF),
 * lime while a language is set (Markdown on)
 */
function syncChatTranslateBtn() {
    if (!msgerTranslateBtn) return;
    msgerTranslateBtn.classList.toggle('active', !!chatTranslateLang);
    setColor(msgerTranslateBtn, isChatTranslateVisible ? '#FFFF00' : chatTranslateLang ? 'lime' : '#FFFFFF');
}

/**
 * Set the language of my outgoing messages
 * @param {string} code language code, empty to turn translation off
 */
function selectChatTranslateLang(code) {
    chatTranslateLang = code || '';
    syncChatTranslateBtn();
    if (msgerTranslateBadge) msgerTranslateBadge.textContent = chatTranslateLang.split('-')[0].toUpperCase();
    msgerTranslateList?.querySelectorAll('.chat-translate-item').forEach((item) => {
        item.classList.toggle('active', (item.dataset.lang || '') === chatTranslateLang);
    });
}

/**
 * Translate the text typed in the chat input into the picked language (no-op when translation is off).
 * On failure the text is kept in the input and nothing is sent, to never leak the untranslated message by mistake.
 * @returns {Promise<boolean>} true when the message can be sent
 */
async function translateChatInput() {
    const text = msgerInput.value.trim();
    if (!chatTranslateLang || !chatTranslationConfig || !text || isValidHttpURL(text)) return true;

    isChatTranslating = true;
    msgerInput.readOnly = true;
    msgerSendBtn.disabled = true;
    try {
        const res = await signalingSocket.request('translateChatMessage', {
            room_id: roomId,
            text,
            language: chatTranslateLang,
        });
        if (!res || res.error || !res.text) {
            userLog('warning', res?.error || 'Translation failed, message not sent');
            return false;
        }
        msgerInput.value = res.text;
        return true;
    } catch (err) {
        console.warn('Chat translation error', err?.message || err);
        userLog('warning', 'Translation failed, message not sent');
        return false;
    } finally {
        isChatTranslating = false;
        msgerInput.readOnly = false;
        msgerSendBtn.disabled = false;
        msgerInput.focus();
    }
}

function toggleChatGif() {
    setChatGifOpen(!isChatGifVisible);
}

function setChatGifOpen(isOpen) {
    if (!msgerGifPicker || !msgerGifBtn) return;
    if (isOpen && !chatGifSearch) return;
    if (isOpen && isChatEmojiVisible) hideChatEmojiPicker();
    if (isOpen && isChatTranslateVisible) setChatTranslateOpen(false);
    isChatGifVisible = isOpen;
    msgerGifPicker.classList.toggle('show', isOpen);
    setColor(msgerGifBtn, isOpen ? '#FFFF00' : '#FFFFFF');
    msgerGifBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
        chatGifSearch.open();
        if (!isMobileDevice) msgerGifSearchInput.focus();
    }
}

/**
 * Send the selected GIF through the regular chat pipeline, keeping any draft text.
 * @param {string} url KLIPY media url
 */
function sendGif(url) {
    if (!url || !isImageURL(url)) return;
    if (isChatGPTConversationActive()) {
        return userLog('info', 'GIFs cannot be sent to ChatGPT', 'top-end');
    }
    // Passed directly (not via the input): sendChatMessage awaits before reading the input, so a
    // temporary input swap would be restored to the draft before being sent. Not awaited: the call
    // may resolve only when an alert is dismissed.
    sendChatMessage(url);
}

/**
 * Set my hand button click event
 */
function setMyHandBtn() {
    myHandBtn.addEventListener('click', async (e) => {
        setMyHandStatus();
    });
}

/**
 * Whiteboard: https://github.com/fabricjs/fabric.js
 */
function setMyWhiteboardBtn() {
    dragElement(whiteboard, whiteboardHeader);
    dragElement(whiteboard, whiteboardBottomDragHandle);
    dragElement(whiteboard, whiteboardBottomLeftDragHandle);

    setupWhiteboard();

    whiteboardBtn.addEventListener('click', (e) => {
        handleWhiteboardToggle();
    });
    whiteboardPencilBtn.addEventListener('click', (e) => {
        whiteboardResetAllMode();
        whiteboardIsPencilMode(true);
    });
    whiteboardObjectBtn.addEventListener('click', (e) => {
        whiteboardResetAllMode();
        whiteboardIsObjectMode(true);
    });
    whiteboardStickyNoteBtn.addEventListener('click', (e) => {
        whiteboardAddObj('stickyNote');
    });
    whiteboardVanishingBtn.addEventListener('click', (e) => {
        whiteboardResetAllMode();
        whiteboardIsVanishingMode(true);
    });
    whiteboardUndoBtn.addEventListener('click', (e) => {
        whiteboardAction(getWhiteboardAction('undo'));
    });
    whiteboardRedoBtn.addEventListener('click', (e) => {
        whiteboardAction(getWhiteboardAction('redo'));
    });
    whiteboardDropDownMenuBtn.addEventListener('click', function () {
        if (whiteboardDropdownMenu.style.display === 'block') {
            elemDisplay(whiteboardDropdownMenu, false);
        } else {
            elemDisplay(whiteboardDropdownMenu, true, 'block');
            updateWhiteboardDropdownMaxHeight();
        }
    });
    whiteboardSaveBtn.addEventListener('click', (e) => {
        wbCanvasSaveImg();
    });
    whiteboardImgFileBtn.addEventListener('click', (e) => {
        whiteboardAddObj('imgFile');
    });
    whiteboardPdfFileBtn.addEventListener('click', (e) => {
        whiteboardAddObj('pdfFile');
    });
    whiteboardImgUrlBtn.addEventListener('click', (e) => {
        whiteboardAddObj('imgUrl');
    });
    whiteboardTextBtn.addEventListener('click', (e) => {
        whiteboardAddObj('text');
    });
    whiteboardLineBtn.addEventListener('click', (e) => {
        whiteboardAddObj('line');
    });
    whiteboardArrowBtn.addEventListener('click', (e) => {
        whiteboardAddObj('arrow');
    });
    whiteboardRectBtn.addEventListener('click', (e) => {
        whiteboardAddObj('rect');
    });
    whiteboardDiamondBtn.addEventListener('click', (e) => {
        whiteboardAddObj('diamond');
    });
    whiteboardTriangleBtn.addEventListener('click', (e) => {
        whiteboardAddObj('triangle');
    });
    whiteboardCircleBtn.addEventListener('click', (e) => {
        whiteboardAddObj('circle');
    });
    whiteboardFrameBtn.addEventListener('click', (e) => {
        whiteboardAddObj('frame');
    });
    whiteboardGroupBtn.addEventListener('click', (e) => {
        whiteboardGroupSelection();
    });
    whiteboardUngroupBtn.addEventListener('click', (e) => {
        whiteboardUngroupSelection();
    });
    whiteboardEraserBtn.addEventListener('click', (e) => {
        whiteboardResetAllMode();
        whiteboardIsEraserMode(true);
    });
    whiteboardCleanBtn.addEventListener('click', (e) => {
        confirmCleanBoard();
    });
    whiteboardParticipantNamesControl.addEventListener('click', (event) => {
        event.stopPropagation();
    });
    whiteboardParticipantNamesSwitch.addEventListener('change', (event) => {
        if (!isPresenter) return setWhiteboardParticipantNames(wbShowParticipantNames);
        const status = event.currentTarget.checked;
        setWhiteboardParticipantNames(status);
        whiteboardAction({ ...getWhiteboardAction('participantNames'), status });
        userLog('switch', `Whiteboard participant names ${status ? 'ON' : 'OFF'}`, undefined, undefined, status);
    });
    whiteboardLockBtn.addEventListener('click', (e) => {
        toggleLockUnlockWhiteboard();
    });
    whiteboardUnlockBtn.addEventListener('click', (e) => {
        toggleLockUnlockWhiteboard();
    });
    whiteboardCloseBtn.addEventListener('click', (e) => {
        handleWhiteboardToggle();
    });
    wbDrawingColorEl.addEventListener('change', (e) => {
        wbCanvas.freeDrawingBrush.color = wbDrawingColorEl.value;
        whiteboardResetAllMode();
        whiteboardIsPencilMode(true);
    });
    wbBackgroundColorEl.addEventListener('change', (e) => {
        setWhiteboardBgColor(wbBackgroundColorEl.value);
    });
    whiteboardGhostButton.addEventListener('click', (e) => {
        wbIsBgTransparent = !wbIsBgTransparent;
        setWhiteboardControlState(whiteboardGhostButton, wbIsBgTransparent);
        //setWhiteboardBgColor(wbIsBgTransparent ? 'rgba(0, 0, 0, 0.100)' : wbBackgroundColorEl.value);
        wbIsBgTransparent ? wbCanvasBackgroundColor('rgba(0, 0, 0, 0.100)') : setTheme();
    });
    // Canvas Grid
    if (isDesktopDevice) {
        whiteboardGridBtn.addEventListener('click', (e) => {
            toggleCanvasGrid();
        });
    } else {
        elemDisplay(whiteboardGridBtn, false);
    }
    // Zoom controls
    whiteboardZoomInBtn.addEventListener('click', () => wbZoomBy(1.2));
    whiteboardZoomOutBtn.addEventListener('click', () => wbZoomBy(1 / 1.2));
    whiteboardZoomResetBtn.addEventListener('click', () => wbFitBoard());
    whiteboardZoomFitBtn.addEventListener('click', () => wbZoomToContent());
    whiteboardShortcutsBtn.addEventListener('click', (e) => {
        showWhiteboardShortcuts();
    });

    // Hide the whiteboard dropdown menu if clicked outside
    document.addEventListener('click', (event) => {
        if (!whiteboardDropDownMenuBtn.contains(event.target) && !whiteboardDropDownMenuBtn.contains(event.target)) {
            elemDisplay(whiteboardDropdownMenu, false);
        }
    });
}

/**
 * Shared editor (Quill), synced peer-to-peer over the chat data channels:
 * the document never goes through the signaling server.
 */
function setEditorBtn() {
    if (!RoomEditor.isSupported()) {
        elemDisplay(editorBtn, false);
        return;
    }

    roomEditor = new RoomEditor({
        container: editorContainer,
        send: sendEditorData,
        getMyPeerId: () => myPeerId,
        isPresenter: () => isPresenter,
        isPeerPresenter: (peerId) => !!allPeers[peerId]?.peer_presenter,
        onLockChange: handleEditorLockChange,
        onOpenRequest: () => {
            if (!editorIsOpen) toggleEditor();
        },
    });

    dragElement(editorRoom, editorHeader);

    editorBtn.addEventListener('click', toggleEditor);
    editorCloseBtn.addEventListener('click', toggleEditor);
    editorShareBtn.addEventListener('click', () => {
        if (!thereArePeerConnections()) {
            return userLog('info', 'No participants detected');
        }
        roomEditor.openForEveryone();
        userLog('info', 'The editor has been opened for everyone');
    });
    editorLockBtn.addEventListener('click', () => roomEditor.setLocked(true));
    editorUnlockBtn.addEventListener('click', () => roomEditor.setLocked(false));
    editorCopyBtn.addEventListener('click', copyEditorText);
    editorSaveBtn.addEventListener('click', saveEditorContent);
    editorClearBtn.addEventListener('click', confirmClearEditor);

    updateEditorLockUI();
}

/**
 * Send editor data through the chat data channels
 * @param {object} data editor payload
 * @param {string} [peerId] send only to this peer, otherwise broadcast
 */
function sendEditorData(data, peerId) {
    const message = JSON.stringify(data);
    const targets = peerId ? [peerId] : Object.keys(chatDataChannels);
    for (const id of targets) {
        const channel = chatDataChannels[id];
        if (channel?.readyState !== 'open') continue;
        try {
            channel.send(message);
        } catch (err) {
            console.error('Editor data channel send', err);
        }
    }
}

/**
 * Show - Hide shared editor
 */
function toggleEditor() {
    editorIsOpen = !editorIsOpen;
    if (editorIsOpen) {
        playSound('newMessage');
        if (isMobileDevice && settingsExtraMenu) {
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
        }
        editorRoom.style.top = '50%';
        editorRoom.style.left = '50%';
    }
    editorRoom.classList.toggle('hidden', !editorIsOpen);
    if (editorIsOpen && !isMobileDevice && !roomEditor.isReadOnly()) roomEditor.quill.focus();
    screenReaderAccessibility.announceMessage(editorIsOpen ? 'Editor opened' : 'Editor closed');
}

/**
 * Editor lock state changed (locally by the presenter or remotely)
 * @param {boolean} locked
 * @param {string} peerId who changed it
 * @param {boolean} isLocal changed by me
 */
function handleEditorLockChange(locked, peerId, isLocal) {
    updateEditorLockUI();
    if (isLocal) {
        userLog(
            'switch',
            locked
                ? 'The editor is locked. \n The participants cannot edit it.'
                : 'The editor is unlocked. \n The participants can edit it.',
            undefined,
            undefined,
            locked
        );
        if (locked) playSound('locked');
    } else if (editorIsOpen) {
        userLog('info', locked ? 'The presenter has locked the editor' : 'The presenter has unlocked the editor');
    }
}

/**
 * Update editor header buttons according to presenter role and lock state
 */
function updateEditorLockUI() {
    if (!roomEditor) return;
    roomEditor.applyReadOnly();
    const locked = roomEditor.locked;
    const readOnly = roomEditor.isReadOnly();
    elemDisplay(editorShareBtn, isPresenter, 'inline-flex');
    elemDisplay(editorLockBtn, isPresenter && !locked, 'inline-flex');
    elemDisplay(editorUnlockBtn, isPresenter && locked, 'inline-flex');
    elemDisplay(editorLockStatus, readOnly, 'inline-flex');
    elemDisplay(editorClearBtn, !readOnly, 'inline-flex');
    editorRoom.classList.toggle('is-readonly', readOnly);
}

/**
 * Copy the editor plain text to clipboard
 */
async function copyEditorText() {
    const text = roomEditor.getText().trim();
    if (!text) return userLog('info', 'The editor is empty');
    (await copyTextToClipboard(text))
        ? msgPopup('success', 'Editor text copied!', 'top-end', 1000)
        : msgPopup('error', 'Unable to copy to clipboard', 'top-end', 6000);
}

/**
 * Save the editor content as HTML file
 */
function saveEditorContent() {
    if (roomEditor.isEmpty()) return userLog('info', 'The editor is empty');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>MiroTalk Editor</title></head><body>${roomEditor.getHTML()}</body></html>`;
    saveBlobToFile(new Blob([html], { type: 'text/html' }), `Editor-${getDataTimeString()}.html`);
}

/**
 * Confirm and clear the editor for everyone
 */
function confirmClearEditor() {
    if (roomEditor.isReadOnly() || roomEditor.isEmpty()) return;
    playSound('newMessage');
    Swal.fire({
        background: swBg,
        imageUrl: images.delete,
        position: 'center',
        title: 'Clear the editor',
        text: 'Are you sure you want to clear the editor for everyone?',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Clear editor',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            roomEditor.clear();
            playSound('delete');
        }
    });
}

/**
 * Room polls: the signaling server keeps the poll state and counts the votes
 * (one per participant), this client only sends intents and renders the results.
 */
function setPollBtn() {
    roomPolls = new RoomPolls({
        elements: {
            list: getId('pollList'),
            empty: getId('pollEmpty'),
            form: getId('pollForm'),
            question: getId('pollQuestion'),
            options: getId('pollOptions'),
            addOptionBtn: getId('pollAddOptionBtn'),
            anonymous: getId('pollAnonymous'),
            cancelBtn: getId('pollCancelBtn'),
            count: pollCount,
        },
        send: (action, data) =>
            sendToServer('poll', {
                room_id: roomId,
                peer_name: myPeerName,
                peer_uuid: myPeerUUID,
                action,
                ...data,
            }),
        getMyPeerId: () => myPeerId,
        isPresenter: () => isPresenter,
        onPollCreated: handlePollCreated,
        onError: (message) => userLog('warning', message),
        confirmDelete: confirmDeletePoll,
    });

    dragElement(pollRoom, pollHeader);

    pollBtn.addEventListener('click', togglePoll);
    pollCloseBtn.addEventListener('click', togglePoll);
    pollNewBtn.addEventListener('click', () =>
        pollActiveTab === 'quiz' ? roomQuizzes.showForm() : roomPolls.showForm()
    );
    pollEmptyNewBtn.addEventListener('click', () => roomPolls.showForm());

    setQuizzes();
    setPollTab('polls');
    pollTabPolls.addEventListener('click', () => setPollTab('polls'));
    pollTabQuiz.addEventListener('click', () => setPollTab('quiz'));
    [pollTabPolls, pollTabQuiz].forEach((tab) =>
        tab.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            setPollTab(pollActiveTab === 'quiz' ? 'polls' : 'quiz');
            (pollActiveTab === 'quiz' ? pollTabQuiz : pollTabPolls).focus();
        })
    );
}

/**
 * Room quizzes: the signaling server keeps the questions, the correct answers and the scores,
 * and only sends to the participants what was revealed. They share the polls panel (Quiz tab).
 */
function setQuizzes() {
    roomQuizzes = new RoomQuizzes({
        elements: {
            list: getId('quizList'),
            empty: getId('quizEmpty'),
            form: getId('quizForm'),
            title: getId('quizTitle'),
            modeStep: getId('quizModeStep'),
            modeAll: getId('quizModeAll'),
            anonymous: getId('quizAnonymous'),
            questions: getId('quizQuestions'),
            addQuestionBtn: getId('quizAddQuestionBtn'),
            cancelBtn: getId('quizCancelBtn'),
            count: quizCount,
            loadBtn: getId('quizLoadBtn'),
            saveBtn: getId('quizSaveBtn'),
            fileInput: getId('quizFileInput'),
        },
        send: (action, data) =>
            sendToServer('quiz', {
                room_id: roomId,
                peer_name: myPeerName,
                peer_uuid: myPeerUUID,
                action,
                ...data,
            }),
        getMyPeerId: () => myPeerId,
        onQuizEvent: handleQuizEvent,
        onError: (message) => userLog('warning', message),
        onLoaded: () => userLog('success', 'Quiz loaded: review it, then create it', 'top-end', 4000),
        confirmDelete: confirmDeleteQuiz,
        download: saveBlobToFile,
        // Same picture as the video tile: custom avatar, else the Gravatar of an e-mail name, else initials
        resolveAvatar: (name, avatarUrl) => {
            if (avatarUrl && isValidAvatarURL(avatarUrl)) return avatarUrl;
            return useAvatarSvg && isValidEmail(name) ? genGravatar(name, 64) : null;
        },
    });
    quizEmptyNewBtn.addEventListener('click', () => roomQuizzes.showForm());
}

/**
 * Switch the polls panel between the polls and the quizzes
 * @param {string} tab 'polls' | 'quiz'
 */
function setPollTab(tab) {
    pollActiveTab = tab === 'quiz' ? 'quiz' : 'polls';
    const isQuiz = pollActiveTab === 'quiz';
    pollTabPolls.classList.toggle('active', !isQuiz);
    pollTabQuiz.classList.toggle('active', isQuiz);
    pollTabPolls.setAttribute('aria-selected', String(!isQuiz));
    pollTabQuiz.setAttribute('aria-selected', String(isQuiz));
    pollTabPolls.tabIndex = isQuiz ? -1 : 0;
    pollTabQuiz.tabIndex = isQuiz ? 0 : -1;
    pollPanePolls.classList.toggle('hidden', isQuiz);
    pollPaneQuiz.classList.toggle('hidden', !isQuiz);
    setTippy(pollNewBtn, isQuiz ? 'New quiz' : 'New poll', 'bottom');
    const newLabel = isQuiz ? 'New quiz' : 'New poll';
    // pollNewBtn keeps a static aria-label, so setTippy does not sync it
    pollNewBtn.setAttribute('aria-label', window.i18n?.t?.(newLabel, 'tooltips') || newLabel);
}

/**
 * Open the polls panel on a tab
 * @param {string} tab 'polls' | 'quiz'
 */
function showPollPanel(tab) {
    // togglePoll plays the open sound
    pollIsOpen ? playSound('newMessage') : togglePoll();
    setPollTab(tab);
}

/**
 * Quiz message from the signaling server
 * @param {object} data
 */
function handleQuiz(data) {
    roomQuizzes?.handle(data);
}

/**
 * A quiz moved on: bring it to the participants' attention
 * @param {object} quiz public quiz
 * @param {string} event 'created' | 'start' | 'reveal' | 'next' | 'finish'
 * @param {boolean} isMine action performed by me
 */
function handleQuizEvent(quiz, event, isMine) {
    if (isMine) return;
    switch (event) {
        case 'start':
            showPollPanel('quiz');
            userLog(
                'info',
                (window.i18n?.t('{name} started a quiz', 'toasts') || '{name} started a quiz').replace(
                    '{name}',
                    quiz.creator_name
                ),
                'top-end',
                4000
            );
            break;
        case 'next':
        case 'finish':
            showPollPanel('quiz');
            break;
        case 'reveal':
            playSound('newMessage');
            break;
        default:
            break;
    }
}

/**
 * Confirm the deletion of a quiz for everyone
 * @returns {Promise<boolean>} confirmed
 */
function confirmDeleteQuiz() {
    playSound('newMessage');
    return Swal.fire({
        background: swBg,
        imageUrl: images.delete,
        position: 'center',
        title: 'Delete quiz',
        text: 'Are you sure you want to delete this quiz for everyone?',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Delete quiz',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) playSound('delete');
        return result.isConfirmed;
    });
}

/**
 * Poll message from the signaling server
 * @param {object} data
 */
function handlePoll(data) {
    roomPolls?.handle(data);
}

/**
 * A new poll was created: bring it to everyone's attention
 * @param {object} poll public poll
 * @param {boolean} isMine created by me
 */
function handlePollCreated(poll, isMine) {
    if (isMine) return;
    // togglePoll plays the open sound; an open panel keeps its tab (e.g. a running quiz)
    if (pollIsOpen) {
        playSound('newMessage');
    } else {
        togglePoll();
        setPollTab('polls');
    }
    userLog(
        'info',
        (window.i18n?.t('{name} started a poll', 'toasts') || '{name} started a poll').replace(
            '{name}',
            poll.creator_name
        ),
        'top-end',
        4000
    );
}

/**
 * Show - Hide polls
 */
function togglePoll() {
    pollIsOpen = !pollIsOpen;
    if (pollIsOpen) {
        playSound('newMessage');
        if (isMobileDevice && settingsExtraMenu) {
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
        }
        pollRoom.style.top = '50%';
        pollRoom.style.left = '50%';
    }
    pollRoom.classList.toggle('hidden', !pollIsOpen);
    screenReaderAccessibility.announceMessage(pollIsOpen ? 'Polls opened' : 'Polls closed');
}

/**
 * Confirm the deletion of a poll for everyone
 * @returns {Promise<boolean>} confirmed
 */
function confirmDeletePoll() {
    playSound('newMessage');
    return Swal.fire({
        background: swBg,
        imageUrl: images.delete,
        position: 'center',
        title: 'Delete poll',
        text: 'Are you sure you want to delete this poll for everyone?',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Delete poll',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) playSound('delete');
        return result.isConfirmed;
    });
}

/**
 * Breakout rooms: the signaling server keeps the state and moves the peers, this client
 * reloads on the target room with the server-issued ticket.
 */
function setBreakoutBtn() {
    roomBreakouts = new RoomBreakouts({
        elements: {
            setup: getId('breakoutSetup'),
            roomCount: getId('breakoutRoomCount'),
            duration: getId('breakoutDuration'),
            allowReturn: getId('breakoutAllowReturn'),
            shuffleBtn: getId('breakoutShuffleBtn'),
            names: getId('breakoutNames'),
            peers: getId('breakoutPeers'),
            active: getId('breakoutActive'),
            activeRooms: getId('breakoutActiveRooms'),
            broadcastBtn: getId('breakoutBroadcastBtn'),
            endBtn: getId('breakoutEndBtn'),
            timer: getId('breakoutTimer'),
            banner: getId('breakoutBanner'),
            bannerName: getId('breakoutBannerName'),
            bannerTimer: getId('breakoutBannerTimer'),
            returnBtn: getId('breakoutReturnBtn'),
            helpBtn: getId('breakoutHelpBtn'),
        },
        send: (action, data) =>
            sendToServer('breakout', {
                room_id: roomId,
                peer_name: myPeerName,
                peer_uuid: myPeerUUID,
                action,
                ...data,
            }),
        getMyPeerId: () => myPeerId,
        onMove: handleBreakoutMove,
        onTicket: ({ room_id, token }) => saveBreakoutTicket(room_id, token),
        onMessage: handleBreakoutMessage,
        onHelp: handleBreakoutHelp,
        onNotice: (text) => userLog('info', text, 'top-end', 5000),
        onError: (message) => userLog('warning', message),
        onManagerChange: updateBreakoutBtn,
        confirmClose: confirmCloseBreakouts,
        promptBroadcast: promptBreakoutMessage,
    });

    dragElement(breakoutRoom, breakoutHeader);

    breakoutBtn.addEventListener('click', toggleBreakout);
    breakoutCloseBtn.addEventListener('click', toggleBreakout);
}

/**
 * Only the presenters managing the room (as known by the server) see the breakout rooms button.
 * The server sends no breakout state when the feature is disabled (BREAKOUT_ROOMS_ENABLED).
 * @returns {boolean}
 */
function isBreakoutBtnVisible() {
    return !!buttons.main.showBreakoutBtn && !!roomBreakouts?.isManager();
}

function updateBreakoutBtn() {
    elemDisplay(breakoutBtn, isBreakoutBtnVisible());
    if (!isBreakoutBtnVisible() && breakoutIsOpen) toggleBreakout();
    updateSettingsExtraGroups();
}

/**
 * Breakout message from the signaling server
 * @param {object} data
 */
function handleBreakout(data) {
    roomBreakouts?.handle(data);
}

/**
 * Show - Hide breakout rooms
 */
function toggleBreakout() {
    breakoutIsOpen = !breakoutIsOpen;
    if (breakoutIsOpen) {
        playSound('newMessage');
        if (isMobileDevice && settingsExtraMenu) {
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
        }
        breakoutRoom.style.top = '50%';
        breakoutRoom.style.left = '50%';
        roomBreakouts.send('state');
    }
    breakoutRoom.classList.toggle('hidden', !breakoutIsOpen);
    screenReaderAccessibility.announceMessage(breakoutIsOpen ? 'Breakout rooms opened' : 'Breakout rooms closed');
}

/**
 * Keep the ticket for the target room across the page reload (this tab only)
 * @param {string} room
 * @param {string} token
 */
function saveBreakoutTicket(room, token) {
    try {
        window.sessionStorage.setItem(BREAKOUT_TICKET_KEY, JSON.stringify({ room, token }));
    } catch (err) {
        console.warn('Breakout ticket not saved', err);
    }
}

/**
 * @returns {object|null} { room, token } stored ticket
 */
function readBreakoutTicket() {
    try {
        const ticket = JSON.parse(window.sessionStorage.getItem(BREAKOUT_TICKET_KEY) || 'null');
        return typeof ticket?.room === 'string' && typeof ticket.token === 'string' ? ticket : null;
    } catch {
        return null;
    }
}

/**
 * @returns {string|null} ticket for the current room
 */
function getBreakoutTicket() {
    const ticket = readBreakoutTicket();
    return ticket?.room === roomId ? ticket.token : null;
}

/**
 * @param {string} urlRoomId room id read from the URL
 * @returns {string} the stored ticket room id when the URL is an encoded form of it, else urlRoomId
 */
function getBreakoutTicketRoom(urlRoomId) {
    const ticket = readBreakoutTicket();
    if (!ticket || ticket.room === urlRoomId) return urlRoomId;
    try {
        return decodeURIComponent(urlRoomId) === ticket.room ? ticket.room : urlRoomId;
    } catch {
        return urlRoomId;
    }
}

/**
 * Same join URL on another room, keeping my name and media state and skipping the join prompts
 * @param {string} targetRoom
 * @returns {string}
 */
function getBreakoutRoomURL(targetRoom) {
    const url = new URL(window.location.href);
    url.pathname = getJoinRoomPath(targetRoom);
    url.hash = '';
    ['room', 'duration', 'name', 'audio', 'video', 'notify'].forEach((param) => url.searchParams.delete(param));
    url.searchParams.set('name', myPeerName);
    url.searchParams.set('audio', myAudioStatus ? '1' : '0');
    url.searchParams.set('video', myVideoStatus ? '1' : '0');
    url.searchParams.set('notify', '0');
    return url.toString();
}

/**
 * The server moves me to another room
 * @param {object} data { room_id, room_name, is_main, reason, token }
 */
async function handleBreakoutMove(data) {
    const { room_id, room_name, is_main, reason, token } = data;
    if (isLeavingRoom || room_id === roomId) return;
    saveBreakoutTicket(room_id, token);
    const url = getBreakoutRoomURL(room_id);

    if (reason !== 'self') {
        playSound('newMessage');
        let text = translateDialogText('The breakout rooms have been closed.');
        if (!is_main) {
            text = translateDialogText('You are moving to {room}').replace('{room}', room_name);
        } else if (reason === 'host') {
            text = translateDialogText('The host is moving you to the main room.');
        } else if (reason === 'timeout') {
            text = translateDialogText('The breakout time is over.');
        }
        await Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: swBg,
            position: 'center',
            title: is_main ? 'Back to the main room' : 'Breakout room',
            text,
            timer: 5000,
            timerProgressBar: true,
            confirmButtonText: 'Go now',
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
    }
    exitRoom(url);
}

/**
 * Message sent by the presenter to one or every room
 * @param {object} data { message, peer_name }
 */
function handleBreakoutMessage(data) {
    playSound('notify');
    Swal.fire({
        background: swBg,
        position: 'top',
        imageUrl: images.message,
        title: translateDialogText('Message from {name}').replace('{name}', data.peer_name || 'Presenter'),
        text: data.message,
        confirmButtonText: 'OK',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
}

/**
 * Presenters: a breakout room asks for help, offer to join it
 * @param {object} data { room_index, room_name, peer_name }
 */
function handleBreakoutHelp(data) {
    playSound('notify');
    Swal.fire({
        background: swBg,
        position: 'top',
        imageUrl: images.message,
        title: 'Help requested',
        text: translateDialogText('{name} asks for help in {room}')
            .replace('{name}', data.peer_name || 'A participant')
            .replace('{room}', data.room_name || ''),
        showCancelButton: true,
        confirmButtonText: 'Join room',
        cancelButtonText: 'Later',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) roomBreakouts?.join(data.room_index);
    });
}

/**
 * @param {string} [roomName] room to message, every room when unset
 * @returns {Promise<string|null>} message to send
 */
function promptBreakoutMessage(roomName) {
    return Swal.fire({
        background: swBg,
        position: 'center',
        imageUrl: images.message,
        title: roomName ? translateDialogText('Message {room}').replace('{room}', roomName) : 'Message all rooms',
        input: 'textarea',
        inputPlaceholder: roomName ? 'Type a message for this room' : 'Type a message for everyone',
        inputAttributes: { maxlength: 300 },
        showCancelButton: true,
        confirmButtonText: 'Send',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => (result.isConfirmed ? result.value : null));
}

/**
 * @returns {Promise<boolean>} confirmed
 */
function confirmCloseBreakouts() {
    playSound('newMessage');
    return Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Close breakout rooms',
        text: 'Everyone will return to the main room.',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Close rooms',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => result.isConfirmed);
}

/**
 * File Transfer button click event
 */
function setMyFileShareBtn() {
    // make send-receive file div draggable
    if (!isMobileDevice) {
        dragElement(sendFileDiv, sendFileDragHandle);
        dragElement(receiveFileDiv, receiveFileDragHandle);
    }

    fileShareBtn.addEventListener('click', (e) => {
        //window.open("https://fromsmash.com"); // for Big Data
        const shareTarget = getConversationShareTarget('a file');
        if (!shareTarget) return;
        selectFileToShare(shareTarget.peerId, shareTarget.broadcast, shareTarget.peerName);
    });
    sendAbortBtn.addEventListener('click', (e) => {
        abortFileTransfer();
    });
    receiveAbortBtn.addEventListener('click', (e) => {
        abortReceiveFileTransfer();
    });
    receiveHideBtn.addEventListener('click', (e) => {
        hideFileTransfer();
    });
}

/**
 * Set snapshot room button click event
 */
function setSnapshotRoomBtn() {
    snapshotRoomBtn.addEventListener('click', async (e) => {
        await snapshotRoom();
    });
}

/**
 * Snapshot Screen, Window or Tab
 */
async function snapshotRoom() {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    const video = document.createElement('video');

    try {
        const captureStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
        });

        video.srcObject = captureStream;
        video.onloadedmetadata = () => {
            video.play();
        };

        // Wait for the video to start playing
        video.onplay = async () => {
            playSound('snapshot');

            // Sleep some ms
            await sleep(1000);

            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);

            // Create a link element to download the image
            const link = document.createElement('a');
            link.href = canvas.toDataURL('image/png');
            link.download = 'Room_' + roomId + '_' + getDataTimeString() + '_snapshot.png';
            link.click();

            // Stop all video tracks to release the capture stream
            captureStream.getTracks().forEach((track) => track.stop());

            // Clean up: remove references to avoid memory leaks
            video.srcObject = null;
            canvas.width = 0;
            canvas.height = 0;
        };
    } catch (err) {
        console.error('Error: ' + err);
        userLog('error', 'Snapshot room error ' + err.message, 6000);
    }
}

/**
 * Document Picture-in-Picture button click event
 */
function setDocumentPiPBtn() {
    documentPiPBtn.addEventListener('click', async () => {
        if (!showDocumentPipBtn) return;
        if (documentPictureInPicture.window) {
            documentPictureInPicture.window.close();
            console.log('DOCUMENT PIP close');
            return;
        }
        await documentPictureInPictureOpen();
    });
}

/**
 * Restart documentPictureInPicture
 * @returns void
 */
async function documentPictureInPictureRestart() {
    if (!showDocumentPipBtn || !documentPictureInPicture.window) return;
    documentPictureInPictureClose();
    setTimeout(async () => {
        await documentPictureInPictureOpen();
    }, 300);
}

/**
 *  Close documentPictureInPicture
 */
async function documentPictureInPictureClose() {
    if (!showDocumentPipBtn) return;
    if (documentPictureInPicture.window) {
        documentPictureInPicture.window.close();
        console.log('DOCUMENT PIP close');
    }
}

/**
 * Open documentPictureInPicture
 */
async function documentPictureInPictureOpen() {
    if (!showDocumentPipBtn) return;
    try {
        const pipWindow = await documentPictureInPicture.requestWindow({
            width: 300,
            height: 720,
        });

        function updateCustomProperties() {
            const documentStyle = getComputedStyle(document.documentElement);

            pipWindow.document.documentElement.style = `
                --body-bg: ${documentStyle.getPropertyValue('--body-bg')};
            `;
        }

        updateCustomProperties();

        const pipStylesheet = document.createElement('link');
        const pipVideoContainer = document.createElement('div');

        pipStylesheet.type = 'text/css';
        pipStylesheet.rel = 'stylesheet';
        pipStylesheet.href = '../css/documentPiP.css';

        pipVideoContainer.className = 'pipVideoContainer';

        pipWindow.document.head.append(pipStylesheet);

        const fontAwesome = document.querySelector('link[href*="font-awesome"]');
        if (fontAwesome) {
            const pipFontAwesome = document.createElement('link');
            pipFontAwesome.rel = 'stylesheet';
            pipFontAwesome.href = fontAwesome.href;
            pipWindow.document.head.append(pipFontAwesome);
        }

        const pipControls = createDocumentPipControls(pipWindow);

        pipWindow.document.body.append(pipVideoContainer, pipControls.element);

        let elementObservers = [];

        function disconnectElementObservers() {
            elementObservers.forEach((observer) => observer.disconnect());
            elementObservers = [];
        }

        function cloneVideoElements() {
            let foundVideo = false;

            disconnectElementObservers();
            pipVideoContainer.innerHTML = '';

            [...getSlALL('video')].forEach((video) => {
                console.log('DOCUMENT PIP found video id -----> ' + video.id);

                // No video stream detected or is video share from URL...
                if (!video.srcObject || video.id === '__videoShare') return;

                // Skip hidden helper videos (background effects / auto framing sources) that have no id
                if (!video.id || video.getAttribute('aria-hidden') === 'true') return;

                const isLocalVideo = video.id === 'myVideo';

                const isPIPAllowed = !video.classList.contains('videoCircle'); // not in privacy mode

                // Check if video can be add on pipVideo
                isLocalVideo
                    ? console.log('DOCUMENT PIP LOCAL: PiP allowed? -----> ' + isPIPAllowed)
                    : console.log('DOCUMENT PIP REMOTE: PiP allowed? -----> ' + isPIPAllowed);

                if (!isPIPAllowed) return;

                // Video is ON and not in privacy mode continue....

                foundVideo = true;

                const pipVideo = document.createElement('video');

                pipVideo.classList.add('pipVideo');
                pipVideo.classList.toggle('mirror', video.classList.contains('mirror'));
                pipVideo.srcObject = video.srcObject;
                pipVideo.autoplay = true;
                pipVideo.muted = true;

                pipVideoContainer.append(pipVideo);

                function observeElementClassChanges(element, observerName) {
                    const observer = new MutationObserver((mutations) => {
                        mutations.forEach((mutation) => {
                            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                                console.log(
                                    `${observerName}: Element ${mutation.target.id} class changed:`,
                                    mutation.target.className
                                );
                                cloneVideoElements(); // Or other desired function
                            }
                        });
                    });

                    observer.observe(element, { attributes: true, attributeFilter: ['class'] });
                    elementObservers.push(observer);
                    return observer;
                }

                // Start observing for new videos and class changes (Video Privacy ON/OFF)
                if (video) observeElementClassChanges(video, 'Video');

                // Get videoStatus...
                const peerIdSeparatorIndex = video.id.lastIndexOf('___');
                const peer_id = peerIdSeparatorIndex === -1 ? video.id : video.id.slice(0, peerIdSeparatorIndex);
                const videoStatus = getId(isLocalVideo ? 'myVideoStatusIcon' : peer_id + '_videoStatus');

                // Start observing for new videosStatus and class changes (video ON/OFF)
                if (videoStatus) observeElementClassChanges(videoStatus, 'VideoStatus');
            });

            // Keep the window open (the controls stay usable) and show a camera-off placeholder
            if (!foundVideo) {
                const noVideo = document.createElement('div');
                noVideo.className = 'pipNoVideo';
                noVideo.innerHTML = '<i class="fas fa-video-slash" aria-hidden="true"></i>';
                pipVideoContainer.append(noVideo);
            }

            return foundVideo;
        }

        cloneVideoElements();

        const videoObserver = new MutationObserver(() => {
            cloneVideoElements();
        });

        videoObserver.observe(videoMediaContainer, {
            childList: true,
        });

        const documentObserver = new MutationObserver(() => {
            updateCustomProperties();
        });

        documentObserver.observe(document.documentElement, {
            attributeFilter: ['style'],
        });

        pipWindow.addEventListener('unload', () => {
            videoObserver.disconnect();
            documentObserver.disconnect();
            disconnectElementObservers();
            pipControls.destroy();
        });
    } catch (err) {
        userLog('warning', err.message, 6000);
    }
}

/**
 * Create the Document PiP footer controls (mic, cam, raise hand, leave).
 * Each PiP button proxies the matching bottom button, so all checks
 * (media availability, push-to-talk, exit flow) stay in one place.
 * @param {Window} pipWindow
 * @returns {{ element: HTMLElement, destroy: Function }}
 */
function createDocumentPipControls(pipWindow) {
    const pipDocument = pipWindow.document;

    // Visible in the main toolbar (ignores the toolbar auto-hide on #bottomButtons itself)
    const isShown = (el) => {
        if (!el) return false;
        for (let node = el; node && node !== bottomButtons; node = node.parentElement) {
            if (getComputedStyle(node).display === 'none') return false;
        }
        return true;
    };

    const controls = [
        {
            id: 'pipAudioBtn',
            target: audioBtn,
            isOn: () => myAudioStatus,
            onTitle: () => window.i18n?.t('Stop the audio', 'tooltips') ?? 'Stop the audio',
            offTitle: () => window.i18n?.t('Start the audio', 'tooltips') ?? 'Start the audio',
            offClass: 'muted',
            pushToTalk: true,
        },
        {
            id: 'pipVideoBtn',
            target: videoBtn,
            isOn: () => myVideoStatus,
            onTitle: () => window.i18n?.t('Stop the video', 'tooltips') ?? 'Stop the video',
            offTitle: () => window.i18n?.t('Start the video', 'tooltips') ?? 'Start the video',
            offClass: 'muted',
        },
        {
            id: 'pipHandBtn',
            target: myHandBtn,
            isOn: () => myHandStatus,
            onTitle: () => window.i18n?.t('Lower your hand', 'tooltips') ?? 'Lower your hand',
            offTitle: () => window.i18n?.t('Raise your hand', 'tooltips') ?? 'Raise your hand',
            onClass: 'raised',
        },
        {
            id: 'pipLeaveBtn',
            target: leaveRoomBtn,
            isOn: () => true,
            onTitle: () => window.i18n?.t('Leave room', 'tooltips') ?? 'Leave room',
            onClass: 'leave',
            leave: true,
        },
    ];

    const element = pipDocument.createElement('div');
    element.className = 'pipControls';

    controls.forEach((control) => {
        const button = pipDocument.createElement('button');
        button.id = control.id;
        button.type = 'button';
        button.className = 'pipControlButton';
        button.append(pipDocument.createElement('i'));

        button.addEventListener('click', () => {
            if (control.leave) {
                pipWindow.close();
                window.focus();
                return leaveRoom();
            }
            if (isShown(control.target) && !control.target.disabled) control.target.click();
        });

        if (control.pushToTalk) {
            button.addEventListener('pointerdown', (e) => {
                if (!isPushToTalkActive) return;
                button.setPointerCapture(e.pointerId);
                setPushToTalkPressed(true);
            });
            button.addEventListener('pointerup', () => setPushToTalkPressed(false));
            button.addEventListener('pointercancel', () => setPushToTalkPressed(false));
        }

        control.button = button;
        element.append(button);
    });

    const sync = () => {
        controls.forEach((control) => {
            const { button, target } = control;
            button.hidden = !isShown(target);
            if (button.hidden) return;

            const isOn = !!control.isOn();
            const title = isOn ? control.onTitle() : control.offTitle();

            // Bottom buttons carry their Font Awesome icon classes directly
            button.firstChild.className = [...target.classList].filter((name) => name.startsWith('fa')).join(' ');
            button.disabled = !!target.disabled;
            button.title = title;
            button.setAttribute('aria-label', title);
            if (control.onClass) button.classList.toggle(control.onClass, isOn);
            if (control.offClass) button.classList.toggle(control.offClass, !isOn);
        });
    };

    sync();

    const observer = new MutationObserver(sync);
    if (bottomButtons) {
        observer.observe(bottomButtons, {
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'style', 'disabled'],
        });
    }

    return { element, destroy: () => observer.disconnect() };
}

/**
 * My settings button click event
 */
function setMySettingsBtn() {
    mySettingsBtn.addEventListener('click', (e) => {
        if (isMobileDevice) {
            elemDisplay(bottomButtons, false);
            isButtonsVisible = false;
        }
        hideShowMySettings();
    });
    mySettingsCloseBtn.addEventListener('click', (e) => {
        hideShowMySettings();
    });
    if (mySettingsNavToggleBtn) {
        mySettingsNavToggleBtn.addEventListener('click', () => {
            toggleMobileSettingsNav();
        });
    }
    if (mySettingsNavBackdrop) {
        mySettingsNavBackdrop.addEventListener('click', () => {
            closeMobileSettingsNav();
        });
    }
    speakerTestBtn.addEventListener('click', (e) => {
        playSpeaker(audioOutputSelect?.value, 'speaker');
    });
    myPeerNameSetBtn.addEventListener('click', (e) => {
        updateMyPeerName();
    });
    myProfileAvatarUploadBtn.addEventListener('click', async () => {
        await updateMyPeerAvatarByUrl();
    });
    myProfileAvatarResetBtn.addEventListener('click', () => {
        resetMyPeerAvatarInMemory();
    });
    updateMyAvatarResetButtonVisibility();
    // Sounds
    switchSounds.addEventListener('change', (e) => {
        notifyBySound = e.currentTarget.checked;
        lsSettings.sounds = notifyBySound;
        lS.setSettings(lsSettings);
        userLog(
            'switch',
            `${icons.sounds} Notify & sounds ` + (notifyBySound ? 'ON' : 'OFF'),
            undefined,
            undefined,
            notifyBySound
        );
        playSound('switch');
    });
    switchShare.addEventListener('change', (e) => {
        notify = e.currentTarget.checked;
        lsSettings.share_on_join = notify;
        lS.setSettings(lsSettings);
        userLog('switch', `${icons.share} Share room on join ` + (notify ? 'ON' : 'OFF'), undefined, undefined, notify);
        playSound('switch');
    });
    switchKeepButtonsVisible.addEventListener('change', (e) => {
        isButtonsBarOver = isKeepButtonsVisible = e.currentTarget.checked;
        lsSettings.keep_buttons_visible = isButtonsBarOver;
        lS.setSettings(lsSettings);
        syncKeepButtonsVisibleBtn();
        syncButtonsBarReserve();
        const status = isButtonsBarOver ? 'enabled' : 'disabled';
        userLog('switch', `Buttons always visible ${status}`, undefined, undefined, isKeepButtonsVisible);
        playSound('switch');
    });
    switchKeepVideoButtonsVisible.addEventListener('change', (e) => {
        const keep = e.currentTarget.checked;
        lsSettings.keep_video_buttons_visible = keep;
        lS.setSettings(lsSettings);
        syncKeepVideoButtonsVisible();
        userLog('switch', `Video buttons always visible ${keep ? 'enabled' : 'disabled'}`, undefined, undefined, keep);
        playSound('switch');
    });
    keepButtonsVisibleBtn.addEventListener('click', () => {
        switchKeepButtonsVisible.checked = !switchKeepButtonsVisible.checked;
        switchKeepButtonsVisible.dispatchEvent(new Event('change'));
    });

    if (!isDesktopDevice) {
        elemDisplay(pinChatByDefaultRow, false);
    } else {
        switchPinChatByDefault.addEventListener('change', (e) => {
            pinChatByDefault = e.currentTarget.checked;
            lsSettings.pin_chat_by_default = pinChatByDefault;
            lS.setSettings(lsSettings);
            userLog(
                'switch',
                `Chat opens pinned by default ${pinChatByDefault ? 'ON' : 'OFF'}`,
                undefined,
                undefined,
                pinChatByDefault
            );
            playSound('switch');
        });
    }

    // WakeLock for mobile/tablet
    if (!isDesktopDevice && isWakeLockSupported()) {
        switchKeepAwake.addEventListener('change', (e) => {
            applyKeepAwake(e.currentTarget.checked, true);
            playSound('switch');
        });
    } else {
        elemDisplay(keepAwakeButton, false);
    }

    if (isMobileDevice) {
        elemDisplay(pushToTalkDiv, false);
    } else {
        // Push to talk
        switchPushToTalk.addEventListener('change', (e) => {
            const enablePushToTalk = e.currentTarget.checked;
            if (!enablePushToTalk && isPushToTalkPressed) setPushToTalkPressed(false);
            isPushToTalkActive = enablePushToTalk;
            isPushToTalkPressed = false;
            handleAudio(audioBtn, false, !isPushToTalkActive, false);
            updatePushToTalkUi(isPushToTalkActive);
            const audioMenuPushToTalk = getId('audioMenuPushToTalk');
            if (audioMenuPushToTalk) audioMenuPushToTalk.checked = isPushToTalkActive;
            userLog(
                'switch',
                `👆 Push to talk ` + (isPushToTalkActive ? 'ON' : 'OFF'),
                undefined,
                undefined,
                isPushToTalkActive
            );
            playSound('switch');
        });
    }

    switchAudioPitchBar.addEventListener('change', (e) => {
        isAudioPitchBar = e.currentTarget.checked;
        lsSettings.pitch_bar = isAudioPitchBar;
        lS.setSettings(lsSettings);
        userLog(
            'switch',
            `${icons.pitchBar} Audio pitch bar ` + (isAudioPitchBar ? 'ON' : 'OFF'),
            undefined,
            undefined,
            isAudioPitchBar
        );
        playSound('switch');
    });

    switchSpeakingHighlight.addEventListener('change', (e) => {
        isSpeakingHighlight = e.currentTarget.checked;
        if (!isSpeakingHighlight) clearSpeakingTiles();
        lsSettings.speaking_highlight = isSpeakingHighlight;
        lS.setSettings(lsSettings);
        userLog(
            'switch',
            `${icons.speakingHighlight} Active speaker highlight ` + (isSpeakingHighlight ? 'ON' : 'OFF'),
            undefined,
            undefined,
            isSpeakingHighlight
        );
        playSound('switch');
    });

    // make chat room draggable for desktop
    if (!isMobileDevice) dragElement(mySettings, mySettingsHeader);

    // Recording pause/resume
    pauseRecBtn.addEventListener('click', (e) => {
        pauseRecording();
    });
    resumeRecBtn.addEventListener('click', (e) => {
        resumeRecording();
    });
    // Styles
    keepCustomTheme.onchange = (e) => {
        themeCustom.keep = e.currentTarget.checked;
        themeSelect.disabled = themeCustom.keep;
        updateThemeCardsDisabled();
        lsSettings.theme_custom = themeCustom.keep;
        lsSettings.theme_color = themeCustom.color;
        lS.setSettings(lsSettings);
        setTheme();
        userLog(
            'switch',
            `${icons.theme} Custom theme keep ` + (themeCustom.keep ? 'ON' : 'OFF'),
            undefined,
            undefined,
            themeCustom.keep
        );
        playSound('switch');
        e.target.blur();
    };
}

/**
 * Settings extra buttons
 */
function setMySettingsExtraBtns() {
    // Settings Split Dropdown logic (desktop hover support)
    if (settingsSplit && settingsExtraDropdown && settingsExtraToggle && settingsExtraMenu) {
        let showTimeout;
        let hideTimeout;
        function showMenu() {
            clearTimeout(hideTimeout);
            updateSettingsExtraGroups();
            settingsExtraMenu.classList.remove('hidden');
            settingsExtraMenu.classList.add('show');
        }
        function hideMenu() {
            clearTimeout(showTimeout);
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
        }
        // Toggle on click (arrow button)
        settingsExtraToggle.addEventListener('click', function (e) {
            e.stopPropagation();
            !settingsExtraMenu.classList.contains('hidden') ? hideMenu() : showMenu();
        });

        // Desktop hover support
        const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (supportsHover) {
            let closeTimeout;
            const cancelClose = () => {
                if (!closeTimeout) return;
                clearTimeout(closeTimeout);
                closeTimeout = null;
            };
            const scheduleClose = () => {
                cancelClose();
                closeTimeout = setTimeout(() => hideMenu(), 180);
            };
            settingsExtraToggle.addEventListener('mouseenter', () => {
                cancelClose();
                showMenu();
            });
            settingsExtraToggle.addEventListener('mouseleave', scheduleClose);
            settingsExtraMenu.addEventListener('mouseenter', cancelClose);
            settingsExtraMenu.addEventListener('mouseleave', scheduleClose);
        }

        // Optional: close on click outside
        document.addEventListener('click', function (e) {
            if (!settingsExtraToggle.contains(e.target) && !settingsExtraMenu.contains(e.target)) {
                hideMenu();
            }
        });

        const openSettingsFromTools = (tabButton, tabName) => {
            if (!tabButton) return;
            if (isMobileDevice) {
                elemDisplay(bottomButtons, false);
                isButtonsVisible = false;
            }
            if (!isMySettingsVisible) {
                hideShowMySettings();
            }
            openTab({ currentTarget: tabButton }, tabName);
            hideMenu();
        };

        if (openConnectivitySettingsBtn) {
            openConnectivitySettingsBtn.addEventListener('click', () => {
                openSettingsFromTools(tabConnectivityBtn, 'tabConnectivity');
            });
        }

        if (openNetworkSettingsBtn) {
            openNetworkSettingsBtn.addEventListener('click', () => {
                openSettingsFromTools(tabNetworkBtn, 'tabNetwork');
            });
        }
    }
}

/**
 * Compact screens (keep in sync with the toolbar media query in client.css): swap camera and screen share
 * leave the bottom bar so it fits one row, and labeled stand-ins in the settings extra menu mirror them.
 */
function setToolbarOverflow() {
    const swapCameraMenuBtn = getId('swapCameraMenuBtn');
    const screenShareMenuBtn = getId('screenShareMenuBtn');
    const screenStopMenuBtn = getId('screenStopMenuBtn');
    if (!swapCameraMenuBtn || !screenShareMenuBtn || !screenStopMenuBtn) return;

    const isShown = (btn) => btn.style.display !== 'none';
    const isSharing = () => screenShareBtn.classList.contains('fa-stop-circle');

    const sync = () => {
        elemDisplay(swapCameraMenuBtn, isShown(swapCameraBtn), 'flex');
        elemDisplay(screenShareMenuBtn, isShown(screenShareBtn) && !isSharing(), 'flex');
        elemDisplay(screenStopMenuBtn, isShown(screenShareBtn) && isSharing(), 'flex');
        updateSettingsExtraGroups();
    };

    const proxy = (menuBtn, target) => {
        menuBtn.addEventListener('click', () => {
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
            target.click();
        });
    };
    proxy(swapCameraMenuBtn, swapCameraBtn);
    proxy(screenShareMenuBtn, screenShareBtn);
    proxy(screenStopMenuBtn, screenShareBtn);

    const observer = new MutationObserver(sync);
    [swapCameraBtn, screenShareBtn].forEach((btn) => {
        observer.observe(btn, { attributes: true, attributeFilter: ['class', 'style'] });
    });
    sync();
}

function updateSettingsExtraGroups() {
    settingsExtraMenu.querySelectorAll('.extra-menu-group').forEach((header) => {
        const ids = (header.dataset.buttons || '').split(',');
        const anyVisible = ids.some((id) => {
            const btn = document.getElementById(id.trim());
            return btn && !btn.classList.contains('hidden') && btn.style.display !== 'none';
        });
        header.style.display = anyVisible ? '' : 'none';
    });
    settingsExtraMenu.querySelectorAll('.extra-menu-divider').forEach((div) => {
        let prev = div.previousElementSibling;
        while (prev && !prev.classList.contains('extra-menu-group')) {
            prev = prev.previousElementSibling;
        }
        let next = div.nextElementSibling;
        while (next && !next.classList.contains('extra-menu-group')) {
            next = next.nextElementSibling;
        }
        const prevVisible = prev && prev.style.display !== 'none';
        const nextVisible = next && next.style.display !== 'none';
        div.style.display = prevVisible && nextVisible ? '' : 'none';
    });
}

/**
 * About button click event
 */
function setAboutBtn() {
    aboutBtn.addEventListener('click', (e) => {
        showAbout();
    });
}

/**
 * Leave room button click event
 */
let exitMenuHideTimer = null;

function setLeaveRoomBtn() {
    leaveRoomBtn.addEventListener('click', (e) => {
        if ((e && e.shiftKey) || !isPresenter || !thereArePeerConnections()) {
            hideExitMenu();
            return leaveRoom();
        }
        if (isMobileDevice || isTabletDevice) {
            exitMenu && !exitMenu.classList.contains('hidden') ? hideExitMenu() : showExitMenu();
            return;
        }
        hideExitMenu();
        leaveRoom();
    });
    if (exitLeaveBtn) exitLeaveBtn.onclick = handleExitLeave;
    if (exitLeaveAllBtn) exitLeaveAllBtn.onclick = handleExitLeaveForAll;
    if (exitDropdown && isDesktopDevice) {
        exitDropdown.addEventListener('mouseenter', showExitMenu);
        exitDropdown.addEventListener('mouseleave', scheduleHideExitMenu);
    }
    document.addEventListener('click', handleExitMenuOutsideClick);
}

/**
 * Show the exit dropdown menu. The "End room for all" entry is
 * only available to the presenter.
 */
function showExitMenu() {
    if (!exitMenu || !isPresenter || !thereArePeerConnections()) return;
    if (exitMenuHideTimer) {
        clearTimeout(exitMenuHideTimer);
        exitMenuHideTimer = null;
    }
    if (exitLeaveAllBtn) {
        exitLeaveAllBtn.classList.remove('hidden');
    }
    exitMenu.classList.remove('hidden');
}

/**
 * Hide the exit dropdown menu after a short delay so the pointer can
 * travel from the button to the menu without it closing.
 */
function scheduleHideExitMenu() {
    if (exitMenuHideTimer) clearTimeout(exitMenuHideTimer);
    exitMenuHideTimer = setTimeout(hideExitMenu, 400);
}

/**
 * Hide the exit dropdown menu.
 */
function hideExitMenu() {
    if (exitMenuHideTimer) {
        clearTimeout(exitMenuHideTimer);
        exitMenuHideTimer = null;
    }
    if (exitMenu) exitMenu.classList.add('hidden');
}

function handleExitLeave() {
    if (exitMenu) exitMenu.classList.add('hidden');
    leaveRoom();
}

function handleExitLeaveForAll() {
    if (exitMenu) exitMenu.classList.add('hidden');
    leaveRoomForAll();
}

function handleExitMenuOutsideClick(e) {
    if (!exitDropdown || !exitMenu) return;
    if (exitMenu.classList.contains('hidden')) return;
    if (!exitDropdown.contains(e.target)) exitMenu.classList.add('hidden');
}

/**
 * Presenter: kick out all other peers, then leave the room.
 */
function leaveRoomForAll() {
    if (!isPresenter) return leaveRoom();
    try {
        if (allPeers && typeof allPeers === 'object') {
            for (const peer_id in allPeers) {
                if (!allPeers[peer_id]) continue;
                if (peer_id === myPeerId) continue;
                sendToServer('kickOut', {
                    room_id: roomId,
                    peer_id: peer_id,
                    peer_uuid: myPeerUUID,
                    peer_name: myPeerName,
                });
            }
        }
    } catch (err) {
        console.warn('[leaveRoomForAll] failed to kick all peers', err);
    }
    leaveRoom();
}

/**
 * Handle left buttons - status menù show - hide on body mouse move
 */
function handleBodyOnMouseMove() {
    document.body.addEventListener('mousemove', (e) => {
        showButtonsBarAndMenu();
    });

    bottomButtons.addEventListener('mouseover', () => {
        isButtonsBarOver = true;
    });
    bottomButtons.addEventListener('mouseout', () => {
        isButtonsBarOver = false;
    });

    // Show/hide, wrapping on small screens and position changes all resize the bar
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncButtonsBarReserve).observe(bottomButtons);

    checkButtonsBarAndMenu();
}

/**
 * Setup local audio - video devices - theme ...
 */
function setupMySettings() {
    // tab buttons
    tabRoomBtn.addEventListener('click', (e) => {
        openTab(e, 'tabRoom');
    });
    tabVideoBtn.addEventListener('click', (e) => {
        openTab(e, 'tabVideo');
    });
    tabAudioBtn.addEventListener('click', (e) => {
        openTab(e, 'tabAudio');
    });
    tabVideoShareBtn.addEventListener('click', (e) => {
        openTab(e, 'tabMedia');
        prefillShareMediaUrlFromClipboard();
    });
    tabRecordingBtn.addEventListener('click', (e) => {
        openTab(e, 'tabRecording');
    });
    tabProfileBtn.addEventListener('click', (e) => {
        openTab(e, 'tabProfile');
    });
    tabShortcutsBtn.addEventListener('click', (e) => {
        openTab(e, 'tabShortcuts');
    });
    tabConnectivityBtn.addEventListener('click', (e) => {
        openTab(e, 'tabConnectivity');
    });
    tabNetworkBtn.addEventListener('click', (e) => {
        openTab(e, 'tabNetwork');
    });
    tabLayoutBtn.addEventListener('click', (e) => {
        openTab(e, 'tabLayout');
    });
    tabStylingBtn.addEventListener('click', (e) => {
        openTab(e, 'tabStyling');
    });
    tabLanguagesBtn.addEventListener('click', (e) => {
        openTab(e, 'tabLanguages');
    });
    // Copy or share room URL
    copyRoomUrlBtn.addEventListener('click', () => {
        typeof navigator.share === 'function' ? shareRoomUrl() : copyRoomURL();
    });
    // Fetch and display all active rooms with their participant counts
    activeRoomsBtn.addEventListener('click', () => {
        getActiveRooms();
    });
    // send invite by email to join room in a specified data-time
    roomSendEmailBtn.addEventListener('click', () => {
        shareRoomByEmail();
    });
    // tab media
    shareMediaAudioVideoBtn.addEventListener('click', (e) => {
        shareMediaFromSettings();
    });
    shareMediaUrlInput.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            shareMediaFromSettings();
        }
    });
    shareMediaFileBtn.addEventListener('click', () => {
        selectLocalMediaFile();
    });
    if (!isLocalFileShareSupported()) elemDisplay(shareMediaFileField, false);
    // select audio input
    audioInputSelect.addEventListener('change', async () => {
        detectBluetoothHeadset();
        await changeLocalMicrophone(audioInputSelect.value);
        refreshLsDevices();
    });

    // audio options
    switchNoiseSuppression.onchange = async (e) => {
        if (!buttons.settings.customNoiseSuppression) return;
        lsSettings.mic_noise_suppression_user_set = true;
        lS.setSettings(lsSettings);
        await applyNoiseSuppression(e.currentTarget.checked);
        switchNoiseSuppression.blur();
    };

    // select audio output
    audioOutputSelect.addEventListener('change', async () => {
        await changeAudioDestination();
        refreshLsDevices();
    });
    // speaker master output volume
    if (speakerVolume) {
        speakerVolume.oninput = () => {
            setSpeakerVolume(speakerVolume.value);
        };
        speakerVolume.onchange = () => {
            lsSettings.speaker_volume = Number(speakerVolume.value);
            lS.setSettings(lsSettings);
        };
    }
    // select video input
    videoSelect.addEventListener('change', async () => {
        await changeLocalCamera(videoSelect.value);
        await handleLocalCameraMirror();
        await documentPictureInPictureRestart();
        refreshLsDevices();
    });
    // select video quality
    setupBackgroundControls();

    videoQualitySelect.addEventListener('change', async (e) => {
        await setLocalVideoQuality();
    });

    // Firefox may not handle well...
    if (isFirefox) {
        elemDisplay(videoFpsDiv, false);
    }

    // select video fps
    videoFpsSelect.addEventListener('change', (e) => {
        videoMaxFrameRate = parseInt(videoFpsSelect.value, 10);
        setLocalMaxFps(videoMaxFrameRate);
        lsSettings.video_fps = e.currentTarget.selectedIndex;
        lsSettings.video_fps_user_set = true;
        lS.setSettings(lsSettings);
    });
    // select screen fps
    screenFpsSelect.addEventListener('change', (e) => {
        screenMaxFrameRate = parseInt(screenFpsSelect.value, 10);
        if (isScreenStreaming) setLocalMaxFps(screenMaxFrameRate, 'screen');
        lsSettings.screen_fps = e.currentTarget.selectedIndex;
        lS.setSettings(lsSettings);
    });
    // select screen quality
    screenQualitySelect.addEventListener('change', async (e) => {
        if (isScreenStreaming) await setLocalScreenQuality();
        lsSettings.screen_quality = e.currentTarget.selectedIndex;
        lS.setSettings(lsSettings);
    });

    // Mobile not support screen sharing
    if (isMobileDevice) {
        screenFpsSelect.value = null;
        screenFpsSelect.disabled = true;
        screenQualitySelect.value = null;
        screenQualitySelect.disabled = true;
    }
    // select themes
    themeSelect.addEventListener('change', (e) => {
        lsSettings.theme = themeSelect.selectedIndex;
        lS.setSettings(lsSettings);
        setTheme();
    });

    document.querySelectorAll('.theme-card').forEach((card) => {
        card.onclick = () => {
            if (card.classList.contains('disabled')) return;
            const index = parseInt(card.dataset.index);
            themeSelect.selectedIndex = index;
            updateThemeCardsActive();
            if (themeCardDebounce) clearTimeout(themeCardDebounce);
            themeCardDebounce = setTimeout(() => {
                themeCardDebounce = null;
                themeSelect.dispatchEvent(new Event('change'));
            }, 200);
        };
    });
    // video object fit
    videoObjFitSelect.addEventListener('change', (e) => {
        lsSettings.video_obj_fit = videoObjFitSelect.selectedIndex;
        lS.setSettings(lsSettings);
        setSP('--video-object-fit', videoObjFitSelect.value);
    });
    // Mobile only supports the horizontal (bottom row) buttons bar
    if (isMobileDevice) {
        btnsBarSelect.disabled = true;
    } else {
        btnsBarSelect.addEventListener('change', (e) => {
            lsSettings.buttons_bar = btnsBarSelect.selectedIndex;
            lS.setSettings(lsSettings);
            setButtonsBarPosition(btnsBarSelect.value);
        });
    }

    let isSelectingParticipantView = false;

    function openParticipantViewMenu() {
        participantViewButton._tippy?.hide();
        participantViewButton._tippy?.disable();
        participantViewMenu.classList.add('show');
        participantViewButton.setAttribute('aria-expanded', 'true');
    }
    function closeParticipantViewMenu() {
        participantViewMenu.classList.remove('show');
        participantViewButton.setAttribute('aria-expanded', 'false');
        participantViewButton._tippy?.enable();
    }

    participantViewButton.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        participantViewMenu.classList.contains('show') ? closeParticipantViewMenu() : openParticipantViewMenu();
    });
    participantViewMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        const camLayoutButton = e.target.closest('[data-screen-cam-layout]');
        if (camLayoutButton) {
            playSound('click');
            setScreenCameraLayout(camLayoutButton.dataset.screenCamLayout);
            return;
        }
        const viewButton = e.target.closest('[data-participant-view]');
        if (!viewButton) return;
        isSelectingParticipantView = true;
        try {
            setParticipantViewMode(viewButton.dataset.participantView);
        } finally {
            isSelectingParticipantView = false;
        }
    });
    document.addEventListener('click', (e) => {
        // Layout changes trigger pin/unpin clicks outside the dropdown.
        if (!isSelectingParticipantView && !participantViewDropdown.contains(e.target)) {
            closeParticipantViewMenu();
        }
    });
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        let closeTimeout;
        const cancelClose = () => clearTimeout(closeTimeout);
        const scheduleClose = () => {
            cancelClose();
            closeTimeout = setTimeout(closeParticipantViewMenu, 180);
        };
        participantViewButton.addEventListener('mouseenter', () => {
            cancelClose();
            openParticipantViewMenu();
        });
        participantViewButton.addEventListener('mouseleave', scheduleClose);
        participantViewMenu.addEventListener('mouseenter', cancelClose);
        participantViewMenu.addEventListener('mouseleave', scheduleClose);
    }
    participantViewMode.addEventListener('change', () => {
        setParticipantViewMode(participantViewMode.value);
    });
    BtnAspectRatio.addEventListener('change', () => {
        lsSettings.video_aspect_ratio = Number(BtnAspectRatio.value);
        lS.setSettings(lsSettings);
        adaptAspectRatio();
    });
    screenCamLayoutSelect.addEventListener('change', () => {
        playSound('click');
        setScreenCameraLayout(screenCamLayoutSelect.value);
    });

    // Mobile has no manual pin/unpin and no bottom-bar layout dropdown, but keeps the Layout tab
    if (!isMobileDevice) {
        pinVideoPositionSelect.addEventListener('change', (e) => {
            setParticipantViewMode(pinVideoPositionSelect.value);
        });
        elemDisplay(participantViewDropdown, true, 'block');
    } else {
        elemDisplay(pinUnpinGridDiv, false);
        elemDisplay(btnsBarSelect.closest('.settings-field'), false);
    }
    // room actions
    captionEveryoneBtn.addEventListener('click', (e) => {
        sendToServer('caption', {
            room_id: roomId,
            peer_name: myPeerName,
            action: 'start',
            data: {
                recognitionLanguageIndex: recognitionLanguage.selectedIndex,
                recognitionDialectIndex: recognitionDialect.selectedIndex,
            },
        });
        syncCaptionEveryoneButtons(true);
    });
    captionEveryoneStopBtn.addEventListener('click', (e) => {
        sendToServer('caption', {
            room_id: roomId,
            peer_name: myPeerName,
            action: 'stop',
        });
        syncCaptionEveryoneButtons(false);
    });
    noiseSuppressionOnEveryoneBtn?.addEventListener('click', () => setNoiseSuppressionForAllPeers(true));
    noiseSuppressionOffEveryoneBtn?.addEventListener('click', () => setNoiseSuppressionForAllPeers(false));
    noiseSuppressionOnEveryoneBtnDesktop?.addEventListener('click', () => noiseSuppressionOnEveryoneBtn?.click());
    noiseSuppressionOffEveryoneBtnDesktop?.addEventListener('click', () => noiseSuppressionOffEveryoneBtn?.click());
    muteEveryoneBtn.addEventListener('click', (e) => {
        disableAllPeers('audio');
    });
    hideEveryoneBtn.addEventListener('click', (e) => {
        disableAllPeers('video');
    });
    stopScreenEveryoneBtn.addEventListener('click', (e) => {
        disableAllPeers('screen');
    });
    ejectEveryoneBtn.addEventListener('click', (e) => {
        ejectEveryone();
    });
    captionEveryoneBtnDesktop?.addEventListener('click', () => captionEveryoneBtn.click());
    captionEveryoneStopBtnDesktop?.addEventListener('click', () => captionEveryoneStopBtn.click());
    muteEveryoneBtnDesktop?.addEventListener('click', () => muteEveryoneBtn.click());
    hideEveryoneBtnDesktop?.addEventListener('click', () => hideEveryoneBtn.click());
    stopScreenEveryoneBtnDesktop?.addEventListener('click', () => stopScreenEveryoneBtn.click());
    ejectEveryoneBtnDesktop?.addEventListener('click', () => ejectEveryoneBtn.click());
    syncCaptionEveryoneButtons(false);
    lockRoomBtn.addEventListener('click', (e) => {
        handleRoomAction({ action: 'lock' }, true);
    });
    unlockRoomBtn.addEventListener('click', (e) => {
        handleRoomAction({ action: 'unlock' }, true);
    });
    joinLockBtn.addEventListener('click', (e) => {
        confirmJoinLock(true);
    });
    joinUnlockBtn.addEventListener('click', (e) => {
        confirmJoinLock(false);
    });
    lobbyOnBtn.addEventListener('click', (e) => {
        handleRoomAction({ action: 'lobbyOn' }, true);
    });
    lobbyOffBtn.addEventListener('click', (e) => {
        confirmLobbyOff();
    });
    setupRoomLobby();
}

/**
 * Handle keyboard shortcuts
 */
function handleShortcuts() {
    if (!isDesktopDevice || !buttons.settings.showShortcutsBtn) {
        elemDisplay(tabShortcutsBtn, false);
        setKeyboardShortcuts(false);
    } else {
        switchShortcuts.addEventListener('change', (e) => {
            const status = setKeyboardShortcuts(e.currentTarget.checked);
            userLog('switch', `Keyboard shortcuts ${status}`, undefined, undefined, isShortcutsEnabled);
            playSound('switch');
        });

        document.addEventListener('keydown', (event) => {
            if (!isShortcutsEnabled || isChatRoomVisible || wbIsOpen) return;

            const notPresenter = isRulesActive && !isPresenter;

            const key = event.key.toLowerCase(); // Convert to lowercase for simplicity

            console.log(`Detected shortcut: ${key}`);

            switch (key) {
                case 'a':
                    if (notPresenter && !buttons.main.showAudioBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to enable audio');
                        break;
                    }
                    audioBtn.click();
                    break;
                case 'v':
                    if (notPresenter && !buttons.main.showVideoBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to enable video');
                        break;
                    }
                    videoBtn.click();
                    break;
                case 's':
                    if (notPresenter && !buttons.main.showScreenBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to share the screen');
                        break;
                    }
                    screenShareBtn.click();
                    break;
                case 'h':
                    if (notPresenter && !buttons.main.showMyHandBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to raise your hand');
                        break;
                    }
                    myHandBtn.click();
                    break;
                case 'c':
                    if (notPresenter && !buttons.main.showChatRoomBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to open the chat');
                        break;
                    }
                    chatRoomBtn.click();
                    break;
                case 'o':
                    if (notPresenter && !buttons.main.showMySettingsBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to open the settings');
                        break;
                    }
                    mySettingsBtn.click();
                    break;
                case 'x':
                    if (notPresenter && !buttons.main.showHideMeBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to hide yourself');
                        break;
                    }
                    hideMeBtn.click();
                    break;
                case 'r':
                    if (notPresenter && !buttons.main.showRecordStreamBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to start recording');
                        break;
                    }
                    recordStreamBtn.click();
                    break;
                case 'e':
                    if (notPresenter && !buttons.main.showRoomEmojiPickerBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to open the room reactions');
                        break;
                    }
                    roomEmojiPickerBtn.click();
                    break;
                case 'k':
                    if (notPresenter && !buttons.main.showCaptionRoomBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to start transcription');
                        break;
                    }
                    captionBtn.click();
                    break;
                case 'w':
                    if (notPresenter && !buttons.main.showWhiteboardBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to open the whiteboard');
                        break;
                    }
                    whiteboardBtn.click();
                    break;
                case 'd':
                    if (!showDocumentPipBtn) {
                        toastMessage('warning', 'The document PIP is not supported in this browser');
                        break;
                    }
                    if (notPresenter && !buttons.main.showDocumentPipBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to open the document PIP');
                        break;
                    }
                    documentPiPBtn.click();
                    break;
                case 't':
                    if (notPresenter && !buttons.main.showSnapshotRoomBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to take a snapshot');
                        break;
                    }
                    snapshotRoomBtn.click();
                    break;
                case 'f':
                    if (notPresenter && !buttons.settings.showFileShareBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to share files');
                        break;
                    }
                    fileShareBtn.click();
                    break;
                case 'm':
                    if (notPresenter && !buttons.main.showShareMediaBtn) {
                        toastMessage('warning', 'The presenter has disabled your ability to share media');
                        break;
                    }
                    shareMediaBtn.click();
                    break;
                //...
                default:
                    console.log(`Unhandled shortcut key: ${key}`);
            }
        });
    }
}

/**
 * Set Keyboard Shortcuts enabled
 * @param {boolean} enabled
 * @return {String} enabled/disabled
 */
function setKeyboardShortcuts(enabled) {
    isShortcutsEnabled = enabled;
    lsSettings.keyboard_shortcuts = isShortcutsEnabled;
    lS.setSettings(lsSettings);
    return isShortcutsEnabled ? 'enabled' : 'disabled';
}

/**
 * Load settings from local storage
 */
function loadSettingsFromLocalStorage() {
    showChatOnMessage = lsSettings.show_chat_on_msg;
    transcriptShowOnMsg = lsSettings.transcript_show_on_msg !== undefined ? lsSettings.transcript_show_on_msg : true;
    transcriptSendToAll = lsSettings.transcript_send_to_all !== undefined ? lsSettings.transcript_send_to_all : true;
    speechInMessages = lsSettings.speech_in_msg;
    setChatTime12h(
        typeof lsSettings.chat_time_12h === 'boolean'
            ? lsSettings.chat_time_12h
            : buttons?.chat?.chatTimeFormat === '12h'
    );
    pinChatByDefault = lsSettings.pin_chat_by_default;
    msgerShowChatOnMsg.checked = showChatOnMessage;
    msgerSpeechMsg.checked = speechInMessages;
    msgerTime12h.checked = chatTime12h;
    transcriptShowOnMsgEl.checked = transcriptShowOnMsg;
    transcriptSendToAllEl.checked = transcriptSendToAll;
    screenFpsSelect.selectedIndex = lsSettings.screen_fps;
    screenQualitySelect.selectedIndex = Number.isInteger(lsSettings.screen_quality) ? lsSettings.screen_quality : 0;
    videoFpsSelect.selectedIndex = lsSettings.video_fps;
    // Until the user picks a frame rate the server default applies (shown when it is one of the options)
    const useServerFps = conferenceProfile.lockVideoQuality || !lsSettings.video_fps_user_set;
    if (useServerFps) videoFpsSelect.value = String(conferenceProfile.videoFps);
    if (videoFpsSelect.selectedIndex < 0) videoFpsSelect.selectedIndex = lsSettings.video_fps;
    if (conferenceProfile.lockVideoQuality) {
        videoQualitySelect.value = 'default';
        [videoQualitySelect.closest('.settings-field'), videoFpsDiv].forEach(
            (field) => field && elemDisplay(field, false)
        );
    }
    screenFpsSelectedIndex = screenFpsSelect.selectedIndex;
    screenQualitySelectedIndex = screenQualitySelect.selectedIndex;
    videoFpsSelectedIndex = videoFpsSelect.selectedIndex;
    screenMaxFrameRate = parseInt(getSelectedIndexValue(screenFpsSelect), 10);
    videoMaxFrameRate = useServerFps ? conferenceProfile.videoFps : parseInt(getSelectedIndexValue(videoFpsSelect), 10);
    notifyBySound = lsSettings.sounds;
    isKeepButtonsVisible = lsSettings.keep_buttons_visible;
    isAudioPitchBar = lsSettings.pitch_bar;
    isSpeakingHighlight = lsSettings.speaking_highlight !== false;
    isShortcutsEnabled = lsSettings.keyboard_shortcuts;
    switchSounds.checked = notifyBySound;
    switchShare.checked = notify;
    switchKeepButtonsVisible.checked = isKeepButtonsVisible;
    switchKeepVideoButtonsVisible.checked = lsSettings.keep_video_buttons_visible === true;
    syncKeepButtonsVisibleBtn();
    syncKeepVideoButtonsVisible();
    switchPinChatByDefault.checked = pinChatByDefault;
    switchAudioPitchBar.checked = isAudioPitchBar;
    switchSpeakingHighlight.checked = isSpeakingHighlight;
    switchShortcuts.checked = isShortcutsEnabled;
    keepCustomTheme.checked = themeCustom.keep;
    themeSelect.disabled = themeCustom.keep;
    updateThemeCardsDisabled();
    themeCustom.input.value = themeCustom.color;

    switchNoiseSuppression.checked = lsSettings.mic_noise_suppression;

    setSpeakerVolume(lsSettings.speaker_volume !== undefined ? lsSettings.speaker_volume : 100);

    videoObjFitSelect.selectedIndex = lsSettings.video_obj_fit;
    btnsBarSelect.selectedIndex = lsSettings.buttons_bar;
    pinVideoPositionSelect.selectedIndex = lsSettings.pin_grid;
    if (isMobileDevice) removeUnsupportedMobileParticipantViews();
    const useDefaultView =
        conferenceProfile.defaultView && (conferenceProfile.lockView || !lsSettings.participant_view_user_set);
    participantViewMode.value = useDefaultView ? conferenceProfile.defaultView : lsSettings.participant_view || 'grid';
    // Restores after unpins (speaker left, screen share stopped...) follow the effective view
    if (useDefaultView) lsSettings.participant_view = conferenceProfile.defaultView;
    if (conferenceProfile.lockView) {
        participantViewMode.disabled = true;
        pinVideoPositionSelect.disabled = true;
        elemDisplay(participantViewDropdown, false);
    }
    BtnAspectRatio.value = String(lsSettings.video_aspect_ratio || 0);
    if (isMobileDevice) screenCamLayoutSelect.querySelector('option[value="split"]')?.remove();
    ScreenCameraLayout.setSnapToCorners(isMobileDevice);
    updateScreenCameraLayoutUI(ScreenCameraLayout.setMode(mobileScreenCameraLayout(lsSettings.screen_cam_layout)));
    setSP('--video-object-fit', videoObjFitSelect.value);
    setButtonsBarPosition(btnsBarSelect.value);
    setParticipantViewMode(participantViewMode.value, false, false);
}

/**
 * Get value from element selected index
 * @param {object} elem
 * @returns any value
 */
function getSelectedIndexValue(elem) {
    return elem.options[elem.selectedIndex].value;
}

/**
 * Handle Camera mirror logic
 */
async function handleLocalCameraMirror() {
    if (camera === 'environment') {
        // Back camera → No mirror
        initVideo.classList.remove('mirror');
        myVideo.classList.remove('mirror');
    } else {
        // Disable mirror for rear camera
        initVideo.classList.add('mirror');
        myVideo.classList.add('mirror');
    }
}

/**
 * Toggle username emoji
 */
function toggleUsernameEmoji() {
    usernameEmoji.classList.toggle('hidden');
}

/**
 * Handle username emoji picker
 */
function handleUsernameEmojiPicker() {
    const pickerOptions = {
        theme: 'dark',
        onEmojiSelect: addEmojiToUsername,
    };
    const emojiUsernamePicker = new EmojiMart.Picker(pickerOptions);
    usernameEmoji.appendChild(emojiUsernamePicker);

    function addEmojiToUsername(data) {
        getId('usernameInput').value += data.native;
        updateInitVideoOffAvatar();
        toggleUsernameEmoji();
    }

    handleClickOutside(emojiUsernamePicker, initUsernameEmojiButton, () => {
        if (usernameEmoji && !usernameEmoji.classList.contains('hidden')) {
            usernameEmoji.classList.add('hidden');
        }
    });
}

/**
 * Toggle vide mirror
 */
function toggleInitVideoMirror() {
    initVideo.classList.toggle('mirror');
    // myVideo may not exist yet before joining/creating local tile
    if (typeof myVideo !== 'undefined' && myVideo) {
        myVideo.classList.toggle('mirror');
    }
}

/**
 * Get audio - video constraints
 * @returns {object} audio - video constraints
 */
function getAudioVideoConstraints() {
    const audioSource = audioInputSelect.value;
    const videoSource = videoSelect.value;
    let videoConstraints = useVideo;
    if (videoConstraints) {
        videoConstraints = getVideoConstraints(videoQualitySelect.value ? videoQualitySelect.value : 'default');
        videoConstraints['deviceId'] = videoSource ? { exact: videoSource } : undefined;
    }
    let audioConstraints = { audio: false };
    if (useAudio) {
        audioConstraints = getAudioConstraints(audioSource);
    }
    return {
        audioConstraints,
        video: videoConstraints,
    };
}

/**
 * Get Resolution Map
 * https://webrtc.github.io/samples/src/content/getusermedia/resolution/
 */
function getResolutionMap() {
    return {
        qvga: [320, 240],
        '360p': [640, 360],
        vga: [640, 480],
        hd: [1280, 720],
        fhd: [1920, 1080],
        '2k': [2560, 1440],
        '4k': [3840, 2160],
        '6k': [6144, 3456],
        '8k': [7680, 4320],
    };
}

/**
 * Get safe cross-browser video constraints
 * @param {string} videoQuality desired video quality
 * @returns {object} video constraints
 */
function getVideoConstraints(videoQuality) {
    const frameRate = videoMaxFrameRate || 30;

    const resolutionMap = getResolutionMap();

    // Default from the server (HD on desktop, a lighter profile on mobile)
    let [width, height] = resolutionMap[conferenceProfile.videoResolution] || [1280, 720];

    if (videoQuality === 'default') {
        // Default 4k
        if (forceCamMaxResolutionAndFps) {
            width = 3840;
            height = 2160;
        }
    } else if (resolutionMap[videoQuality]) {
        [width, height] = resolutionMap[videoQuality];
    }

    const constraints = {
        width: { ideal: width },
        height: { ideal: height },
        frameRate: { ideal: frameRate },
    };

    console.log('Get Video constraints', constraints);
    return constraints;
}

/**
 * Get audio constraints
 * @param {string} deviceId audio input device ID
 * @returns {object} audio constraints
 */
function getAudioConstraints(deviceId = null) {
    // Use built-in WebRTC noise suppression unless RNNoise is available and selected by the user
    const useBuiltInNoiseSuppression = !isRNNoiseSuppressionSelected();

    // Enhanced audio constraints for better quality and volume on all devices
    // On mobile, use { ideal: true } so getUserMedia succeeds even if the
    // device's built-in mic cannot honour a constraint (e.g. iOS Safari may
    // silently suppress audio when echoCancellation is strictly required).
    const audioConstraints = {
        echoCancellation: isMobileDevice ? { ideal: true } : true,
        autoGainControl: isMobileDevice ? { ideal: true } : true,
        noiseSuppression: useBuiltInNoiseSuppression,
    };
    /* 
    deviceId handling is platform-dependent:
        - iOS Safari: routing is OS-controlled; ignore deviceId.
        - Mobile (Android): best-effort with `ideal`.
        - Desktop: `exact` is reliable.
    */
    if (deviceId) {
        if (isMobileSafari) {
            // ignore
        } else if (isMobileDevice) {
            audioConstraints.deviceId = { ideal: deviceId };
        } else {
            audioConstraints.deviceId = { exact: deviceId };
        }
    }

    return {
        audio: audioConstraints,
    };
}

/**
 * Set local max fps: https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/applyConstraints
 * @param {string} maxFrameRate desired max frame rate
 * @param {string} type camera/screen default camera
 */
async function setLocalMaxFps(maxFrameRate, type = 'camera') {
    if (!useVideo || isFirefox) return;

    const videoTrack = cameraEffects?.cameraTrack || getVideoTrack(localVideoMediaStream);
    const screenTrack = getVideoTrack(localScreenMediaStream);

    if (!videoTrack && !screenTrack) return;

    (type === 'screen' ? screenTrack : videoTrack)
        .applyConstraints({ frameRate: maxFrameRate })
        .then(() => {
            logStreamSettingsInfo('setLocalMaxFps', videoTrack ? localVideoMediaStream : localScreenMediaStream);
            type === 'camera'
                ? (videoFpsSelectedIndex = videoFpsSelect.selectedIndex)
                : (screenFpsSelectedIndex = screenFpsSelect.selectedIndex);
        })
        .catch((err) => {
            console.error('setLocalMaxFps', err);
            type === 'camera'
                ? (videoFpsSelect.selectedIndex = videoFpsSelectedIndex)
                : (screenFpsSelect.selectedIndex = screenFpsSelectedIndex);
            userLog('toast', "Your device doesn't support the selected fps, please select the another one.");
        });
}

/**
 * Set local video quality: https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/applyConstraints
 */
async function setLocalVideoQuality() {
    const videoTrack = cameraEffects?.cameraTrack || getVideoTrack(localVideoMediaStream);
    const screenTrack = getVideoTrack(localScreenMediaStream);

    if (!videoTrack && !screenTrack) return;

    const videoQuality = videoQualitySelect.value ? videoQualitySelect.value : 'default';
    const videoConstraints = getVideoConstraints(videoQuality);

    (videoTrack || screenTrack)
        .applyConstraints(videoConstraints)
        .then(() => {
            logStreamSettingsInfo('setLocalVideoQuality', videoTrack ? localVideoMediaStream : localScreenMediaStream);
            videoQualitySelectedIndex = videoQualitySelect.selectedIndex;
        })
        .catch((err) => {
            videoQualitySelect.selectedIndex = videoQualitySelectedIndex;
            console.error('setLocalVideoQuality', err);
            userLog('toast', "Your device doesn't support the selected video quality, please select the another one.");
        });
}

/**
 * Set local screen quality: https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/applyConstraints
 */
async function setLocalScreenQuality() {
    const screenTrack = getVideoTrack(localScreenMediaStream);
    if (!screenTrack) return;

    const screenConstraints = getScreenShareVideoConstraints();
    screenTrack
        .applyConstraints(screenConstraints)
        .then(() => {
            logStreamSettingsInfo('setLocalScreenQuality', localScreenMediaStream);
            screenQualitySelectedIndex = screenQualitySelect.selectedIndex;
        })
        .catch((err) => {
            screenQualitySelect.selectedIndex = screenQualitySelectedIndex;
            console.error('setLocalScreenQuality', err);
            userLog('toast', "Your device doesn't support the selected screen quality, please select another one.");
        });
}

/**
 * Change audio output (Speaker)
 */
async function changeAudioDestination(audioElement = false, deferUntilUserActivation = true) {
    const audioDestination = audioOutputSelect.value;
    if (audioElement) {
        // change audio output to specified participant audio
        await attachSinkId(audioElement, audioDestination, deferUntilUserActivation);
    } else {
        const audioElements = audioMediaContainer.querySelectorAll('audio');
        // change audio output for all participants audio
        const promises = [];
        audioElements.forEach((audioElement) => {
            // discard my own audio on this device, so I won't hear myself.
            if (audioElement.id != 'myAudio') {
                promises.push(attachSinkId(audioElement, audioDestination, deferUntilUserActivation));
            }
        });
        // Wait for all audio outputs to be changed
        await Promise.allSettled(promises);
    }
}

/**
 * Attach audio output device to audio element using device/sink ID.
 * @param {object} element audio element to attach the audio output
 * @param {string} sinkId uuid audio output device
 * @param {boolean} deferUntilUserActivation when true, defer applying setSinkId() until the next user gesture if no user activation is present
 */
async function attachSinkId(element, sinkId, deferUntilUserActivation = true) {
    if (typeof element.sinkId === 'undefined') {
        console.warn('Browser does not support output device selection.');
        return;
    }

    // Helper to actually set the sinkId and handle errors uniformly
    const doSetSinkId = async () => {
        try {
            await element.setSinkId(sinkId);
            console.log(`Success, audio output device attached: ${sinkId}`);
        } catch (err) {
            let errorMessage = err;
            if (err.name === 'SecurityError') {
                errorMessage = 'SecurityError: You need to use HTTPS for selecting audio output device';
            } else if (err.name === 'NotAllowedError') {
                errorMessage = 'NotAllowedError: Permission to use audio output device is not granted';
            } else if (err.name === 'NotFoundError') {
                errorMessage = 'NotFoundError: The specified audio output device was not found';
            } else if (err.message) {
                errorMessage = `Error: ${err.message}`;
            } else {
                errorMessage = `Error: ${err}`;
            }
            console.error(`attachSinkId error: ${errorMessage}`);
            // Jump back to first output device in the list as it's the default.
            if (typeof audioOutputSelect !== 'undefined' && audioOutputSelect) {
                audioOutputSelect.selectedIndex = 0;
            }
            throw err;
        }
    };

    // If a user gesture is required (Chrome policy), defer until the next interaction
    const needsUserGesture = !!(navigator.userActivation && !navigator.userActivation.isActive);
    if (needsUserGesture) {
        // Automatic calls (e.g. on new audio consumer) must NOT register a global
        // user-activation listener: applying setSinkId() on an unrelated click resets
        // the audio pipeline and breaks echo cancellation. The selected speaker is
        // re-applied the next time the user explicitly interacts with the speaker select.
        if (!deferUntilUserActivation) return;
        // Show a single notification prompting the user to click
        if (!window.__sinkGestureNotified) {
            window.__sinkGestureNotified = true;
            console.warn('Click anywhere to apply the speaker change');
        }

        return new Promise((resolve) => {
            const applyOnGesture = async () => {
                try {
                    await doSetSinkId();
                    resolve(true);
                } catch (e) {
                    resolve(false);
                } finally {
                    // Clean up all event listeners
                    window.removeEventListener('pointerdown', applyOnGesture);
                    window.removeEventListener('keydown', applyOnGesture);
                    window.removeEventListener('touchstart', applyOnGesture);
                    window.__sinkGestureNotified = false;
                }
            };
            const opts = { once: true };
            // Use pointerdown (covers mouse/touch/pen), touchstart (fallback for older browsers), and keydown
            window.addEventListener('pointerdown', applyOnGesture, opts);
            window.addEventListener('keydown', applyOnGesture, opts);
            window.addEventListener('touchstart', applyOnGesture, opts);
        });
    }

    // Otherwise, set immediately
    return doSetSinkId();
}

/**
 * AttachMediaStream stream to element
 * @param {object} element element to attach the stream
 * @param {object} stream media stream audio - video
 */
function attachMediaStream(element, stream) {
    if (!element || !stream) return;
    //console.log("DEPRECATED, attachMediaStream will soon be removed.");
    element.srcObject = stream;
    console.log('Success, media stream attached', stream.getTracks());
    if (element.tagName === 'AUDIO') syncRecordingAudio();
}

/**
 * Create a loading spinner overlay inside a video wrap element.
 * The spinner is automatically hidden once the video starts playing.
 * @param {HTMLElement} wrap - The parent wrapper div (.Camera or .Screen)
 * @param {HTMLVideoElement} videoEl - The video element to monitor
 */
function createVideoLoadingSpinner(wrap, videoEl) {
    const spinnerWrap = document.createElement('div');
    spinnerWrap.className = 'video-loading-spinner';

    const loadingSpinner = document.createElement('div');
    loadingSpinner.className = 'loading-spinner';

    const spinnerRing = document.createElement('div');
    spinnerRing.className = 'spinner-ring';

    const spinnerLogo = document.createElement('img');
    spinnerLogo.className = 'spinner-logo';
    spinnerLogo.src = '../images/logo.svg';
    spinnerLogo.alt = 'logo';

    loadingSpinner.appendChild(spinnerRing);
    loadingSpinner.appendChild(spinnerLogo);
    spinnerWrap.appendChild(loadingSpinner);
    wrap.appendChild(spinnerWrap);

    let fallbackTimer = null;

    function hideSpinner() {
        if (spinnerWrap.style.display === 'none') return;
        spinnerWrap.style.display = 'none';
        videoEl.removeEventListener('playing', hideSpinner);
        videoEl.removeEventListener('loadeddata', hideSpinner);
        videoEl.removeEventListener('loadedmetadata', hideSpinner);
        videoEl.removeEventListener('canplay', hideSpinner);
        if (fallbackTimer) {
            clearInterval(fallbackTimer);
            fallbackTimer = null;
        }
    }

    videoEl.addEventListener('playing', hideSpinner);
    videoEl.addEventListener('loadeddata', hideSpinner);
    videoEl.addEventListener('loadedmetadata', hideSpinner);
    videoEl.addEventListener('canplay', hideSpinner);

    fallbackTimer = window.setInterval(() => {
        if (videoEl.readyState >= HTMLMediaElement.HAVE_METADATA || videoEl.videoWidth > 0 || videoEl.currentTime > 0) {
            hideSpinner();
        }
    }, 250);

    // If the video is already playing or has data, hide immediately
    if (videoEl.readyState >= HTMLMediaElement.HAVE_METADATA || videoEl.videoWidth > 0) {
        hideSpinner();
    }
}

/**
 * Show left buttons & status
 * if buttons visible or I'm on hover do nothing return
 * if mobile and chatroom open do nothing return
 * if mobile and myCaption visible do nothing
 * if mobile and mySettings open do nothing return
 */
function showButtonsBarAndMenu() {
    if (
        wbIsBgTransparent ||
        isButtonsBarOver ||
        isButtonsVisible ||
        (isMobileDevice && isChatRoomVisible) ||
        (isMobileDevice && isCaptionBoxVisible) ||
        (isMobileDevice && isMySettingsVisible)
    )
        return;
    toggleClassElements('navbar', 'block');
    toggleClassElements('videoPeerName', 'flex');
    elemDisplay(bottomButtons, true, 'flex');
    isButtonsVisible = true;
}

/**
 * Check every 10 sec if need to hide buttons bar and status menu
 */
function checkButtonsBarAndMenu() {
    if (lsSettings.keep_buttons_visible) {
        toggleClassElements('navbar', 'block');
        toggleClassElements('videoPeerName', 'flex');
        elemDisplay(bottomButtons, true, 'flex');
        isButtonsVisible = true;
    } else {
        if (!isButtonsBarOver) {
            toggleClassElements('navbar', 'none');
            toggleClassElements('videoPeerName', 'none');
            elemDisplay(bottomButtons, false);
            isButtonsVisible = false;
        }
    }
    setTimeout(() => {
        checkButtonsBarAndMenu();
    }, 10000);
}

/**
 * Copy room url to clipboard and share it with navigator share if supported
 * https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
 */
async function shareRoomUrl() {
    // navigator share
    if (navigator.share) {
        try {
            // url is passed separately so share targets can still load its preview metadata
            const roomURL = getRoomURL();
            await navigator.share({ text: getInviteText(false), url: roomURL });
            userLog('toast', 'Room Shared successfully!');
        } catch (err) {
            // User closed the share sheet: nothing to do
            if (err?.name === 'AbortError') return;
            /*
            This feature is available only in secure contexts (HTTPS),
            in some or all supporting browsers and mobile devices
            */
            console.error('Navigator share error', err);

            shareRoomMeetingURL();
        }
    } else {
        shareRoomMeetingURL();
    }
}

/**
 * Share meeting room
 * @param {boolean} checkScreen check screen share
 */
function shareRoomMeetingURL(checkScreen = false) {
    playSound('newMessage');
    const roomURL = getRoomURL();
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Share the room',
        html: renderRoomTemplate('tpl-share-room-modal', {
            text: {
                roomURL,
            },
        }),
        showDenyButton: true,
        showCancelButton: true,
        reverseButtons: true,
        confirmButtonText: `Copy invite`,
        denyButtonText: `Email invite`,
        cancelButtonText: `Close`,
        focusConfirm: true,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            copyRoomInvite();
        } else if (result.isDenied) {
            shareRoomByEmail();
        }
        // share screen on join room
        if (checkScreen) checkShareScreen();
    });
    makeRoomQR();
}

/**
 * Make Room QR
 * https://github.com/neocotic/qrious
 */
function makeRoomQR() {
    const qr = new QRious({
        element: getId('qrRoom'),
        value: myRoomUrl,
    });
    qr.set({
        size: 256,
    });
}

/**
 * Make Room Popup QR
 */
function makeRoomPopupQR() {
    const qr = new QRious({
        element: document.getElementById('qrRoomPopup'),
        value: myRoomUrl,
    });
    qr.set({
        size: 256,
    });
}

/**
 * Build a ready-to-paste invite message
 * @param {boolean} includeUrl append the room URL to the message
 * @returns {string} invite text
 */
function getInviteText(includeUrl = true) {
    const lines = [`Join my MiroTalk P2P meeting: ${roomId}`];
    if (includeUrl) lines.push(getRoomURL());
    if (isRoomLocked && thisRoomPassword) lines.push(`Password: ${thisRoomPassword}`);
    return lines.join('\n');
}

/**
 * Copy text to clipboard, falling back to execCommand where the Clipboard API is unavailable
 * @param {string} text
 * @returns {Promise<boolean>} true if copied
 */
async function copyTextToClipboard(text) {
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (err) {
        console.warn('Clipboard API error', err);
    }
    const tmpInput = document.createElement('textarea');
    tmpInput.value = text;
    tmpInput.setAttribute('readonly', '');
    tmpInput.style.position = 'fixed';
    tmpInput.style.opacity = '0';
    document.body.appendChild(tmpInput);
    tmpInput.select();
    tmpInput.setSelectionRange(0, text.length); // For mobile devices
    let copied = false;
    try {
        copied = document.execCommand('copy');
    } catch (err) {
        console.warn('execCommand copy error', err);
    }
    document.body.removeChild(tmpInput);
    return copied;
}

/**
 * Copy Room URL to clipboard
 */
async function copyRoomURL() {
    const roomURL = getRoomURL();
    if (await copyTextToClipboard(roomURL)) {
        console.log('Copied to clipboard Join Link ', roomURL);
        userLog('toast', 'Meeting URL copied to clipboard');
    } else {
        shareRoomMeetingURL();
    }
}

/**
 * Copy the full invite message (room, URL and password if locked) to clipboard
 */
async function copyRoomInvite() {
    if (await copyTextToClipboard(getInviteText())) {
        userLog('toast', 'Invite copied to clipboard');
    } else {
        userLog('warning', 'Unable to copy the invite, please copy the URL manually');
    }
}

/**
 * Send the room ID via email at the scheduled date and time.
 */
function translateDialogText(text) {
    return window.i18n && typeof window.i18n.t === 'function' ? window.i18n.t(text, 'dialogs') : text;
}

function getEmailInvitationDetails() {
    const popup = Swal.getPopup();
    const dateTime = popup?.querySelector('#datetimePicker')?.value?.trim() || '';
    const start = CalendarInvite.parseLocalDateTime(dateTime);
    if (!start) {
        Swal.showValidationMessage(translateDialogText('Choose a meeting date and time'));
        return null;
    }
    const duration = CalendarInvite.parseDuration(popup?.querySelector('#meetingDurationInput')?.value);
    if (!duration) {
        Swal.showValidationMessage(translateDialogText('Choose a duration between 1 and 1440 minutes'));
        return null;
    }
    const roomPassword = isRoomLocked && thisRoomPassword ? thisRoomPassword : '';
    Swal.resetValidationMessage();
    return { start, duration, roomPassword };
}

function downloadMeetingIcs({ start, duration, roomPassword }) {
    const roomURL = getRoomURL();
    const description = [`Click to join: ${roomURL}`];
    if (roomPassword) description.push(`Password: ${roomPassword}`);
    const ics = CalendarInvite.buildIcs({
        title: `MiroTalk P2P meeting: ${roomId}`,
        description: description.join('\n'),
        url: roomURL,
        start,
        durationMinutes: duration,
        uid: `${crypto.randomUUID?.() || Date.now().toString(36)}@${location.hostname || 'mirotalk'}`,
        productName: 'MiroTalk P2P',
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    saveDataToFile(URL.createObjectURL(blob), CalendarInvite.toFileName(roomId));
    userLog('toast', 'Calendar event downloaded');
}

function setupMeetingDurationPicker(popup) {
    const output = popup?.querySelector('#meetingDurationInput');
    const custom = popup?.querySelector('#meetingDurationCustom');
    const hours = popup?.querySelector('#meetingDurationHours');
    const minutes = popup?.querySelector('#meetingDurationMinutes');
    if (!output || !custom || !hours || !minutes) return;

    for (let h = 0; h <= 24; h++) hours.add(new Option(String(h), String(h)));
    for (let m = 0; m < 60; m += 5) minutes.add(new Option(String(m).padStart(2, '0'), String(m)));

    // Disable combinations outside 5 min – 24 h so the custom value is always valid.
    const syncCustom = () => {
        const isMax = hours.value === '24';
        if (isMax) minutes.value = '0';
        if (hours.value === '0' && minutes.value === '0') minutes.value = '5';
        [...minutes.options].forEach((option) => {
            option.disabled = (isMax && option.value !== '0') || (hours.value === '0' && option.value === '0');
        });
        output.value = String(Number(hours.value) * 60 + Number(minutes.value));
    };

    popup.querySelectorAll('input[name="meetingDuration"]').forEach((radio) => {
        radio.addEventListener('change', () => {
            if (!radio.checked) return;
            const isCustom = radio.value === 'custom';
            custom.hidden = !isCustom;
            if (!isCustom) {
                output.value = radio.value;
                return;
            }
            const current = Number(output.value) || 60;
            hours.value = String(Math.floor(current / 60));
            minutes.value = String(Math.floor((current % 60) / 5) * 5);
            syncCustom();
        });
    });
    hours.addEventListener('change', syncCustom);
    minutes.addEventListener('change', syncCustom);
}

function getMeetingDurationChipsHtml() {
    const presets = [
        { value: '15', label: translateDialogText('15 min') },
        { value: '30', label: translateDialogText('30 min') },
        { value: '45', label: translateDialogText('45 min') },
        { value: '60', label: translateDialogText('1 h'), checked: true },
        { value: '90', label: translateDialogText('1 h 30 min') },
        { value: '120', label: translateDialogText('2 h') },
        { value: 'custom', label: translateDialogText('Custom') },
    ];
    return presets
        .map(
            ({ value, label, checked }) => `
                <label class="email-invitation-duration-chip${value === 'custom' ? ' is-custom' : ''}">
                    <input type="radio" name="meetingDuration" value="${value}"${checked ? ' checked' : ''} />
                    <span>${label}</span>
                </label>`
        )
        .join('');
}

function shareRoomByEmail() {
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.message,
        position: 'center',
        title: translateDialogText('Schedule email invitation'),
        html: `
            <div class="email-invitation-date-field">
                <label for="datetimePicker">${translateDialogText('Meeting date and time')}</label>
                <div class="email-invitation-date-control">
                    <i class="fas fa-calendar-days" aria-hidden="true"></i>
                    <input
                        type="text"
                        id="datetimePicker"
                        class="flatpickr"
                        placeholder="${translateDialogText('Choose date and time')}"
                        aria-label="${translateDialogText('Meeting date and time')}"
                    />
                </div>
            </div>
            <div class="email-invitation-date-field">
                <span id="meetingDurationLabel" class="email-invitation-field-title">${translateDialogText('Duration')}</span>
                <div class="email-invitation-duration-presets" role="radiogroup" aria-labelledby="meetingDurationLabel">
                    ${getMeetingDurationChipsHtml()}
                </div>
                <div id="meetingDurationCustom" class="email-invitation-duration-custom" hidden>
                    <label class="email-invitation-duration-select">
                        <select id="meetingDurationHours" aria-label="${translateDialogText('hours')}"></select>
                        <span>${translateDialogText('hours')}</span>
                    </label>
                    <label class="email-invitation-duration-select">
                        <select id="meetingDurationMinutes" aria-label="${translateDialogText('minutes')}"></select>
                        <span>${translateDialogText('minutes')}</span>
                    </label>
                </div>
                <input type="hidden" id="meetingDurationInput" value="60" />
            </div>
        `,
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: translateDialogText('Open email'),
        denyButtonText: translateDialogText('Download .ics'),
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        didOpen: () => {
            flatpickr('#datetimePicker', {
                enableTime: true,
                dateFormat: 'Y-m-d H:i',
                time_24hr: true,
            });
            setupMeetingDurationPicker(Swal.getPopup());
        },
        preDeny: () => {
            const details = getEmailInvitationDetails();
            if (details) downloadMeetingIcs(details);
            // Keep the popup open so the invitation email can still be sent.
            return false;
        },
        preConfirm: () => {
            const details = getEmailInvitationDetails();
            if (!details) return false;

            const when = CalendarInvite.formatMeetingTime({
                start: details.start,
                durationMinutes: details.duration,
                hour12: new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12,
            });
            const lines = [
                `You're invited to a MiroTalk P2P meeting.`,
                '',
                `Date: ${when.date}`,
                `Time: ${when.time} (${when.timeZone})`,
                `Duration: ${when.duration}`,
            ];
            if (details.roomPassword) lines.push(`Password: ${details.roomPassword}`);
            lines.push('', 'Join the meeting:', getRoomURL(), '');
            const emailSubject = `Please join our MiroTalk P2P Video Chat Meeting`;
            const emailBody = lines.join('\r\n');
            document.location = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
        },
    });
}

/**
 * Get Room URL
 * @returns {url} roomURL
 */
function getRoomURL() {
    return myRoomUrl;
    // return isHostProtected && isPeerAuthEnabled
    //     ? window.location.origin + '/join/?room=' + roomId + '&token=' + myToken
    //     : myRoomUrl;
}

/**
 * Handle Audio ON - OFF
 * @param {object} e event
 * @param {boolean} init on join room
 * @param {null|boolean} force audio off (default null can be true/false)
 * @param {boolean} playStatusSound play the standard microphone status sound
 */
function handleAudio(e, init, force = null, playStatusSound = true) {
    if (!useAudio) return;
    // https://developer.mozilla.org/en-US/docs/Web/API/MediaStream/getAudioTracks

    const audioStatus = force !== null ? force : !myAudioStatus;

    myAudioStatus = audioStatus;

    if (!setMicrophoneEnabled(audioStatus)) console.warn('[handleAudio] No audio track found');

    // Update button classes
    if (force != null) {
        setMediaButtonsClass([{ element: e, status: audioStatus, mediaType: 'audio' }]);
    } else {
        setMediaButtonsClass([{ element: e.target, status: audioStatus, mediaType: 'audio' }]);
    }

    setMediaButtonsClass([{ element: audioBtn, status: audioStatus, mediaType: 'audio' }]);

    if (init) {
        setMediaButtonsClass([{ element: initAudioBtn, status: audioStatus, mediaType: 'audio' }]);
        setTippy(initAudioBtn, audioStatus ? 'Stop the audio' : 'Start the audio', 'right');
        initMicrophoneSelect.disabled = !audioStatus;
        lS.setInitConfig(lS.MEDIA_TYPE.audio, audioStatus);
    }

    setMyAudioStatus(myAudioStatus, playStatusSound);

    // Screen reader announcement
    screenReaderAccessibility.announceMessage(audioStatus ? 'Microphone on' : 'Microphone off');
}

/**
 * iOS keeps the voice-processing audio session while the mic is captured, even with its track disabled:
 * all other playback (e.g. shared media by URL) gets attenuated, and ducked further whenever the user speaks.
 * So on iOS a mute releases the mic, and unmute captures it again. Push-to-talk keeps it for an instant resume.
 * Call after myAudioStatus is updated.
 * @param {boolean} enabled
 * @returns {boolean} false if there is no microphone to enable/disable
 */
function setMicrophoneEnabled(enabled) {
    const audioTrack = getAudioTrack(localAudioMediaStream);
    const isMicHeld = audioTrack?.readyState === 'live' || isMicReleasedOnMute; // incl. a re-capture in progress
    if (!enabled && isIOSDevice && !isPushToTalkActive && isMicHeld) {
        releaseMicrophone();
    } else if (enabled && isMicReleasedOnMute) {
        recaptureMicrophone().catch((err) => console.error('[Microphone] Re-capture on unmute failed', err));
    } else if (audioTrack) {
        audioTrack.enabled = enabled;
    } else {
        return false;
    }
    return true;
}

/**
 * Stop the microphone capture. The peers' audio senders keep the ended track, so unmute is a plain replaceTrack.
 */
function releaseMicrophone() {
    // Also cancels a microphone capture still in progress
    microphoneRequest++;
    const micStream = noiseProcessor?.originalStream || noiseProcessor?.mediaStream || localAudioMediaStream;
    stopNoiseSuppressionPipeline();
    stopAudioTracks(micStream);
    if (localAudioMediaStream !== micStream) stopAudioTracks(localAudioMediaStream);
    isMicReleasedOnMute = true;
    console.log('[Microphone] Released on mute');
}

/**
 * Capture the microphone released on mute again and send it to the peers
 */
async function recaptureMicrophone() {
    await changeLocalMicrophone(audioInputSelect.value);
    if (!myAudioStatus || !isMicReleasedOnMute) return;
    if (getAudioTrack(localAudioMediaStream)?.readyState === 'live') {
        isMicReleasedOnMute = false;
        console.log('[Microphone] Re-captured on unmute');
        return;
    }
    // No microphone could be captured (denied, busy): show it as off again
    handleAudio(audioBtn, false, false);
}

/**
 * Stop audio track from MediaStream
 * @param {MediaStream} stream
 */
async function stopAudioTracks(stream) {
    if (!stream) return;
    stream.getTracks().forEach((track) => {
        if (track.kind === 'audio') track.stop();
    });
}

/**
 * Handle Video ON - OFF
 * @param {object} e event
 * @param {boolean} init on join room
 * @param {null|boolean} force video off (default null can be true/false)
 */
async function handleVideo(e, init, force = null) {
    if (!useVideo) return;
    // https://developer.mozilla.org/en-US/docs/Web/API/MediaStream/getVideoTracks

    const videoStatus = force !== null ? force : !myVideoStatus;

    myVideoStatus = videoStatus;

    updateBackgroundControls();
    const videoTrack = getVideoTrack(localVideoMediaStream);
    if (videoTrack) {
        videoTrack.enabled = videoStatus;
    }

    // Update button classes
    if (force != null) {
        setMediaButtonsClass([{ element: e, status: videoStatus, mediaType: 'video' }]);
    } else {
        setMediaButtonsClass([{ element: e.target, status: videoStatus, mediaType: 'video' }]);
    }

    setMediaButtonsClass([{ element: videoBtn, status: videoStatus, mediaType: 'video' }]);

    if (init) {
        setMediaButtonsClass([{ element: initVideoBtn, status: videoStatus, mediaType: 'video' }]);
        setTippy(initVideoBtn, videoStatus ? 'Stop the video' : 'Start the video', 'top');
        displayElements([
            { element: initVideo, display: videoStatus, mode: 'block' },
            { element: initVideoMirrorBtn, display: videoStatus },
        ]);
        initVideoSelect.disabled = !videoStatus;
        lS.setInitConfig(lS.MEDIA_TYPE.video, videoStatus);
        if (videoStatus) {
            initVideoOffShow(false);
            initVideoContainerShow();
        } else {
            initVideoOffShow();
        }
    }

    if (!videoStatus) {
        if (!init || !isScreenStreaming) {
            // Stop the video track based on the condition
            init
                ? await stopVideoTracks(initStream) // Stop init video track (camera LED off)
                : await stopVideoTracks(localVideoMediaStream); // Stop local video track (camera LED off)
        }
    } else {
        init
            ? await changeInitCamera(initVideoSelect.value) // Resume the video track for the init camera (camera LED on)
            : await changeLocalCamera(videoSelect.value); // Resume the video track for the local camera (camera LED on)
    }

    setMyVideoStatus(videoStatus);

    // Screen reader announcement
    screenReaderAccessibility.announceMessage(videoStatus ? 'Camera on' : 'Camera off');
}

/**
 * Handle initVideoContainer
 * @param {boolean} show
 */
function initVideoContainerShow(show = true) {
    initVideoContainer.classList.toggle('is-off', !show);
}

/**
 * Show/hide the pre-join camera-off placeholder
 * Keep the preview area when video is enabled in config: "Camera is off" if a camera exists, else "No camera available"
 * @param {boolean} show
 */
function initVideoOffShow(show = true) {
    const canShow = show && buttons.main.showVideoBtn;
    elemDisplay(initVideoOff, canShow, 'flex');
    if (show) initVideoContainerShow(canShow);
    // Depends only on camera availability, so it stays stacked while screen sharing
    initUser.classList.toggle('is-stacked', buttons.main.showVideoBtn && initVideoSelect.options.length === 0);
    if (canShow) {
        const initVideoLoader = getId('initVideoLoader');
        if (initVideoLoader) initVideoLoader.style.display = 'none';
        updateInitVideoOff();
    }
}

/**
 * Update the pre-join camera-off placeholder text and click-to-enable state
 */
function updateInitVideoOff() {
    const hasCamera = initVideoSelect.options.length > 0;
    const canToggle =
        hasCamera && useVideo && !isScreenStreaming && initVideoBtn.offsetParent !== null && !initVideoBtn.disabled;

    initVideoOffText.textContent = hasCamera
        ? window.i18n?.t('Camera is off', 'labels') || 'Camera is off'
        : !useVideo && mediaErrors.video && getMediaUnavailableInfo('video').type === 'blocked'
          ? window.i18n?.t('Camera access is blocked', 'labels') || 'Camera access is blocked'
          : window.i18n?.t('No camera available', 'labels') || 'No camera available';

    initVideoOff.classList.toggle('clickable', canToggle);
    if (canToggle) {
        initVideoOff.setAttribute('role', 'button');
        initVideoOff.setAttribute('tabindex', '0');
    } else {
        initVideoOff.removeAttribute('role');
        initVideoOff.removeAttribute('tabindex');
    }
    updateInitVideoOffAvatar();
}

/**
 * Show the username initials (same initials and color as the in-room avatar) or a camera-off icon
 */
function updateInitVideoOffAvatar() {
    const hasCamera = initVideoSelect.options.length > 0;
    const name = (getId('usernameInput')?.value || '').trim();
    const customAvatar = myPeerAvatar && isValidAvatarURL(myPeerAvatar) ? myPeerAvatar : null;

    // Already showing the custom avatar: typing the name must not make it flicker
    if (hasCamera && customAvatar && initVideoOffAvatar.querySelector('img')?.src === customAvatar) return;

    clearTimeout(initGravatarTimer);
    const avatarToken = ++initGravatarToken;

    initVideoOffAvatar.replaceChildren();
    initVideoOffAvatar.style.backgroundColor = '';
    initVideoOffAvatar.classList.remove('initials');

    if (!hasCamera || (!name && !customAvatar)) {
        const icon = document.createElement('i');
        icon.className = 'fas fa-video-slash';
        initVideoOffAvatar.appendChild(icon);
        return;
    }

    if (name) {
        const red = Math.pow(name.charCodeAt(0), 7) % 200;
        const green = Math.pow(name.charCodeAt(1) || name.charCodeAt(0), 7) % 200;
        const blue = (red + green) % 200;
        initVideoOffAvatar.style.backgroundColor = `rgb(${red}, ${green}, ${blue})`;
        initVideoOffAvatar.classList.add('initials');
        initVideoOffAvatar.textContent = name.substring(0, 2).toUpperCase();
    } else {
        const icon = document.createElement('i');
        icon.className = 'fas fa-video-slash';
        initVideoOffAvatar.appendChild(icon);
    }

    const isPlaceholderVisible = initVideoOff.style.display === 'flex';
    if (!isPlaceholderVisible) return;

    // Keep the fallback (initials/icon) until the image loads, and if it fails
    const loadAvatarImage = (src, onError) => {
        const img = new Image();
        img.alt = '';
        img.onload = () => {
            if (avatarToken !== initGravatarToken) return;
            initVideoOffAvatar.style.backgroundColor = '';
            initVideoOffAvatar.classList.remove('initials');
            initVideoOffAvatar.replaceChildren(img);
        };
        img.onerror = () => {
            if (avatarToken === initGravatarToken) onError?.();
        };
        img.src = src;
    };

    // Same priority as in-room: custom avatar, then Gravatar for emails, then initials
    const loadGravatar = () => {
        if (!useAvatarSvg || !isValidEmail(name)) return;
        initGravatarTimer = setTimeout(() => loadAvatarImage(genGravatar(name, 176)), 400);
    };
    customAvatar ? loadAvatarImage(customAvatar, loadGravatar) : loadGravatar();
}

/**
 * Turn on the camera by clicking the pre-join camera-off placeholder
 */
function handleInitVideoOffClick() {
    if (initVideoOff.classList.contains('clickable') && !myVideoStatus) initVideoBtn.click();
}

/**
 * Stop video track from MediaStream
 * @param {MediaStream} stream
 */
async function stopVideoTracks(stream) {
    if (!stream) return;
    if (cameraEffects && stream.getVideoTracks().includes(cameraEffects.outputTrack)) {
        cameraEffects.stop();
        cameraEffects = null;
    }
    stream.getTracks().forEach((track) => {
        if (track.kind === 'video') track.stop();
    });
}

/**
 * SwapCamera front (user) - rear (environment)
 */
async function swapCamera() {
    // setup camera
    let camVideo = false;
    camera = camera == 'user' ? 'environment' : 'user';
    camVideo = camera == 'user' ? true : { facingMode: { exact: camera } };

    // Show loading spinner while switching camera
    const myVideoWrap = getId('myVideoWrap');
    const spinner = myVideoWrap ? myVideoWrap.querySelector('.video-loading-spinner') : null;
    if (spinner) elemDisplay(spinner, true, 'flex');

    // some devices can't swap the cam, if have Video Track already in execution.
    await stopLocalVideoTrack();

    try {
        // https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
        let camStream = await navigator.mediaDevices.getUserMedia({ video: camVideo });
        if (camStream) {
            camStream = await prepareCameraBackground(camStream);
            localVideoMediaStream = camStream;
            myVideo.srcObject = camStream;
            await refreshMyLocalStream(camStream);
            await refreshMyStreamToPeers(camStream);
            await setLocalMaxFps(videoMaxFrameRate);
            await handleLocalCameraMirror();
            await setMyVideoStatusTrue();
        }
    } catch (err) {
        console.log('[Error] to swapping camera', err);
        userLog('error', 'Error to swapping the camera ' + err);
        // https://blog.addpipe.com/common-getusermedia-errors/
    } finally {
        if (spinner) elemDisplay(spinner, false);
    }
}

/**
 * Stop Local Video Track
 */
async function stopLocalVideoTrack() {
    cameraEffects?.stop();
    cameraEffects = null;
    if (useVideo || !isScreenStreaming) {
        const localVideoTrack = getVideoTrack(localVideoMediaStream);
        if (localVideoTrack) {
            console.log('stopLocalVideoTrack', localVideoTrack);
            localVideoTrack.stop();
        }
    }
}

/**
 * Stop Local Audio Track
 */
async function stopLocalAudioTrack() {
    const localAudioTrack = getAudioTrack(localAudioMediaStream);
    if (localAudioTrack) {
        console.log('stopLocalAudioTrack', localAudioTrack);
        localAudioTrack.stop();
    }
}

/**
 * Load Screen media to video element
 */
async function loadScreenMedia() {
    // If user started screen sharing before joining, create the screen tile now
    if (myScreenStatus && localScreenMediaStream) {
        await loadLocalMedia(localScreenMediaStream, 'screen');
    }
}

/**
 * Toggle screen sharing and handle related actions
 * @param {boolean} init - Indicates if it's the initial screen share state
 * @param {MediaStream} providedStream - Stream to share instead of the display capture (local file share)
 */
async function toggleScreenSharing(init = false, providedStream = null) {
    try {
        screenMaxFrameRate = parseInt(screenFpsSelect.value, 10);
        const constraints = getScreenShareConstraints();
        isVideoPrivacyActive = false;
        setVideoPrivacyStatus('myVideo', isVideoPrivacyActive);
        if (!init) emitPeerStatus('privacy', isVideoPrivacyActive);

        !isScreenStreaming
            ? await startScreenSharing(constraints, init, providedStream)
            : await stopScreenSharing(init);

        updateScreenSharingUI(isScreenStreaming, init);
    } catch (err) {
        if (err && err.name === 'NotAllowedError') {
            console.error('[ScreenShare] Screen sharing permission was denied by the user.');
        } else {
            await handleToggleScreenException(`[Warning] Unable to share the screen: ${err}`, init);
        }
        if (init) return;
    }
}

/**
 * Get screen share video constraints
 * @returns {object} screen share video constraints
 */
function getScreenShareVideoConstraints() {
    const frameRate = screenMaxFrameRate || 30;
    const screenQuality = screenQualitySelect.value ? screenQualitySelect.value : 'native';
    const videoConstraints = {
        frameRate: { ideal: frameRate },
    };

    if (screenQuality !== 'native') {
        const resolutionMap = getResolutionMap();
        if (resolutionMap[screenQuality]) {
            const [width, height] = resolutionMap[screenQuality];
            videoConstraints.width = { max: width };
            videoConstraints.height = { max: height };
        }
    }

    return videoConstraints;
}

/**
 * Get screen share constraints
 */
function getScreenShareConstraints() {
    return {
        audio: true,
        video: getScreenShareVideoConstraints(),
    };
}

/**
 * Start screen sharing with given constraints
 * @param {object} constraints - MediaStreamConstraints for screen sharing
 * @param {boolean} init - Indicates if it's the initial screen share
 * @param {MediaStream} providedStream - Stream to share instead of the display capture (local file share)
 */
async function startScreenSharing(constraints, init, providedStream = null) {
    const displayStream = providedStream || (await navigator.mediaDevices.getDisplayMedia(constraints));
    if (!displayStream) return;
    localScreenDisplayStream = displayStream;
    const screenVideoTrack = getVideoTrack(displayStream);
    if (!screenVideoTrack) {
        console.error('[ScreenShare] No video track in display stream');
        return;
    }
    // Screen audio travels as its own track (the mic keeps its sender), so peers can set its volume apart
    const screenAudioTrack = getAudioTrack(displayStream);
    localScreenMediaStream = screenAudioTrack
        ? new MediaStream([screenVideoTrack, screenAudioTrack])
        : new MediaStream([screenVideoTrack]);
    isScreenStreaming = true;
    myScreenStatus = true;
    syncWakeLockDebounced();
    const extras = getLocalScreenExtras();
    if (extras) {
        try {
            peerInfo.extras = { ...(peerInfo.extras || {}), ...extras };
        } catch (_) {}
        await emitPeerStatus('screen', true, extras);
    }
    if (!init) {
        emitPeersAction('screenStart', extras);
        await loadScreenMedia();
        await refreshMyStreamToPeers(undefined, true);
    }
    screenVideoTrack.onended = () => {
        // A shared file ends its tracks when it finishes; replaying swaps in new ones
        if (isScreenStreaming && !localFileShare) toggleScreenSharing(init);
    };
    if (init) {
        if (initStream) await stopTracks(initStream);
        initStream = displayStream;
        const initVideoTrack = getVideoTrack(initStream);
        if (initVideoTrack) {
            const newInitStream = new MediaStream([initVideoTrack]);
            elemDisplay(initVideo, true, 'block');
            initVideo.classList.toggle('mirror');
            initVideo.srcObject = newInitStream;
            const initVideoLoader = getId('initVideoLoader');
            if (initVideoLoader) initVideoLoader.style.display = 'none';
            disable(initVideoSelect, true);
            disable(initVideoBtn, true);
        } else {
            elemDisplay(initVideo, false);
        }
        initVideoOffShow(false);
        initVideoContainerShow();
    }
    if (!init) {
        screenReaderAccessibility.announceMessage('Screen sharing started');
    }
}

/**
 * Stop screen sharing and clean up resources
 * @param {boolean} init - Indicates if it's the initial screen share
 */
async function stopScreenSharing(init) {
    const myScreenWrap = getId('myScreenWrap');
    const myScreenPinBtn = getId('myScreenPinBtn');
    if (!init && myScreenWrap && isVideoPinned && pinnedVideoPlayerId === 'myScreen') {
        console.log('[ScreenShare] Unpinning my screen before removal');
        if (myScreenPinBtn) myScreenPinBtn.click();
    }
    if (!init && myScreenWrap) {
        VideoDrawingOverlay.destroyById(myPeerId);
        const myScreenDropdownBtn = getId('myScreenDropdownBtn');
        if (myScreenDropdownBtn && myScreenDropdownBtn._dropdownContent) {
            myScreenDropdownBtn._dropdownContent.remove();
        }
        ScreenCameraLayout.release(myScreenWrap, videoMediaContainer);
        myScreenWrap.remove();
    }
    if (localScreenMediaStream) {
        localScreenMediaStream.getTracks().forEach((t) => t.stop());
    }
    if (localScreenDisplayStream) {
        localScreenDisplayStream.getTracks().forEach((t) => t.stop());
    }
    localScreenDisplayStream = null;
    localScreenMediaStream = null;
    cleanupLocalFileShare();
    if (!init) adaptAspectRatio();
    isScreenStreaming = false;
    myScreenStatus = false;
    syncWakeLockDebounced();
    if (!init) {
        emitPeersAction('screenStop');
        try {
            peerInfo.extras = {};
        } catch (_) {}
        await emitPeerStatus('screen', false, {});
        const micTrack = getAudioTrack(localAudioMediaStream);
        if (useAudio && (!micTrack || micTrack.readyState === 'ended')) {
            try {
                await changeLocalMicrophone(audioInputSelect.value);
                console.log('[ScreenShare] Require microphone after screen share stop');
            } catch (err) {
                console.error('[ScreenShare] Failed to reacquire microphone after screen share stop:', err);
            }
        } else {
            if (micTrack) {
                micTrack.enabled = true;
                await refreshMyStreamToPeers(localAudioMediaStream, true);
                console.log('[ScreenShare] Refreshing mic audio after screen share stop');
            } else {
                // No mic to refresh: still drop the screen senders, so a later share renegotiates fresh tracks
                await refreshMyStreamToPeers();
            }
        }
        screenReaderAccessibility.announceMessage('Screen sharing stopped');
    }
    if (init) {
        if (initStream) await stopTracks(initStream);
        const restartCamera = useVideo && myVideoStatus;
        if (restartCamera) {
            try {
                await changeInitCamera(initVideoSelect.value);
                initVideo.classList.toggle('mirror');
            } catch (err) {
                console.error('[ScreenShare] Error restarting camera after screen share stop:', err);
                initStream = null;
                elemDisplay(initVideo, false);
            }
        } else {
            initStream = null;
            elemDisplay(initVideo, false);
        }
        disable(initVideoSelect, false);
        disable(initVideoBtn, false);
        if (!restartCamera) initVideoOffShow();
    }
}

/**
 * Update Screen Sharing UI
 * @param {boolean} isScreenStreaming - Indicates if screen sharing is active
 * @param {boolean} init - Indicates if it's the initial screen share
 */
function updateScreenSharingUI(isScreenStreaming, init) {
    setScreenSharingStatus(isScreenStreaming);
    if (!init && myVideoAvatarImage && !useVideo) {
        elemDisplay(myVideo, false);
        elemDisplay(myVideoAvatarImage, true, 'block');
    }

    isScreenStreaming
        ? setColor(init ? initScreenShareBtn : screenShareBtn, 'orange')
        : setColor(init ? initScreenShareBtn : screenShareBtn, 'white');

    screenReaderAccessibility.announceMessage(isScreenStreaming ? 'Screen sharing started' : 'Screen sharing stopped');
}

/**
 *  Get local screen extras for deterministic routing
 */
function getLocalScreenExtras() {
    try {
        const track = getVideoTrack(localScreenMediaStream);
        return track ? { screen_track_id: track.id, screen_stream_id: localScreenMediaStream.id } : undefined;
    } catch (e) {
        return undefined;
    }
}

/**
 * Handle exception and actions when toggling screen sharing
 * @param {string} reason - The reason message
 * @param {boolean} init - Indicates whether it's an initial state
 */
async function handleToggleScreenException(reason, init) {
    try {
        console.warn('handleToggleScreenException', reason);

        // Update video privacy status
        isVideoPrivacyActive = false;
        setVideoPrivacyStatus('myVideo', isVideoPrivacyActive);
        emitPeerStatus('privacy', isVideoPrivacyActive);

        // Inform peers about screen sharing stop
        emitPeersAction('screenStop');

        // Turn off your video
        setMyVideoOff(myPeerName);

        // Toggle screen streaming status
        isScreenStreaming = !isScreenStreaming;
        myScreenStatus = isScreenStreaming;
        syncWakeLockDebounced();

        // Update screen sharing status
        setScreenSharingStatus(isScreenStreaming);

        // Emit screen status to peers
        peerInfo.extras = {};
        await emitPeerStatus('screen', false, {});

        // Stop the local video track
        await stopLocalVideoTrack();

        // Toggle the 'mirror' class on myVideo (guard if not yet created)
        if (typeof myVideo !== 'undefined' && myVideo) {
            myVideo.classList.toggle('mirror');
        }

        // Handle video avatar image and privacy button visibility
        if (myVideoAvatarImage && !useVideo) {
            isScreenStreaming ? elemDisplay(myVideoAvatarImage, false) : elemDisplay(myVideoAvatarImage, true, 'block');
        }

        // Automatically pin the video if screen sharing or video is pinned
        if ((isScreenStreaming || isVideoPinned) && typeof myScreenPinBtn !== 'undefined' && myScreenPinBtn) {
            myScreenPinBtn.click();
        }
    } catch (error) {
        console.error('[Error] An unexpected error occurred', error);
    }
}

/**
 * Set Screen Sharing Status
 * @param {boolean} status of screen sharing
 */
function setScreenSharingStatus(status) {
    setMediaButtonsClass([
        { element: initScreenShareBtn, status, mediaType: 'screen' },
        { element: screenShareBtn, status, mediaType: 'screen' },
    ]);
    setTippy(screenShareBtn, status ? 'Stop screen sharing (S)' : 'Start screen sharing (S)', placement);
    if (screenShareBtn && screenShareBtn.setAttribute) screenShareBtn.setAttribute('aria-pressed', String(!!status));
}

/**
 * Set myVideoStatus true
 */
async function setMyVideoStatusTrue() {
    if (myVideoStatus || !useVideo) return;

    // Enable video track
    const videoTrack = getVideoTrack(localVideoMediaStream);
    if (videoTrack) {
        videoTrack.enabled = true;
    }

    myVideoStatus = true;
    syncWakeLockDebounced();

    // Update multiple buttons
    setMediaButtonsClass([
        { element: initVideoBtn, status: true, mediaType: 'video' },
        { element: videoBtn, status: true, mediaType: 'video' },
        { element: myVideoStatusIcon, status: true, mediaType: 'video' },
    ]);

    // Update display elements
    displayElements([
        { element: myVideoAvatarImage, display: false },
        { element: myVideo, display: true, mode: 'block' },
    ]);

    // Update tooltips
    setTippy(videoBtn, 'Stop the video', placement);
    setTippy(initVideoBtn, 'Stop the video', 'top');

    emitPeerStatus('video', myVideoStatus);
}

/**
 * Enter - esc on full screen mode
 * https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API
 */
function toggleFullScreen() {
    const fullScreenIcon = fullScreenBtn.querySelector('i');
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
        fullScreenIcon.className = className.fsOn;
        isDocumentOnFullScreen = true;
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
            fullScreenIcon.className = className.fsOff;
            isDocumentOnFullScreen = false;
        }
    }
    const fullScreenLabel = isDocumentOnFullScreen ? 'Exit full screen' : 'View full screen';
    screenReaderAccessibility.announceMessage(fullScreenLabel);
}

/**
 * Refresh my stream changes to connected peers in the room
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCRtpSender/replaceTrack
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/getSenders
 * https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection/addTrack
 *
 * @param {MediaStream} stream - Media stream (audio/video) to refresh to peers.
 * @param {boolean} localAudioTrackChange - Indicates whether there's a change in the local audio track (default false).
 */
async function refreshMyStreamToPeers(stream, localAudioTrackChange = false, isCurrent = null) {
    if (!thereArePeerConnections()) return;

    // Enable/disable local audio as requested by caller
    if (useAudio && localAudioTrackChange && localAudioMediaStream) {
        const audioTrack = getAudioTrack(localAudioMediaStream);
        if (audioTrack) {
            audioTrack.enabled = myAudioStatus;
        }
    }

    // Current local tracks
    const cameraTrack = getVideoTrack(localVideoMediaStream);
    const screenTrack = getVideoTrack(localScreenMediaStream);

    // The mic and the shared screen audio are sent as separate tracks, so peers can set their volume apart
    const audioTrack = getAudioTrack(localAudioMediaStream);
    const audioStream = localAudioMediaStream;
    const screenAudioTrack =
        isScreenStreaming && hasAudioTrack(localScreenMediaStream) ? getAudioTrack(localScreenMediaStream) : null;

    // Push tracks to every peer
    for (const peer_id in peerConnections) {
        const pc = peerConnections[peer_id];
        const peer_name = allPeers[peer_id]['peer_name'];

        const senders = pc.getSenders();
        const videoSenders = senders.filter((s) => s.track && s.track.kind === 'video');
        const audioSender = senders.find((s) => s.track && s.track.kind === 'audio' && s !== pc._screenAudioSender);

        // Camera track management (sender index 0)
        if (cameraTrack) {
            if (videoSenders.length >= 1) {
                await videoSenders[0].replaceTrack(cameraTrack);
                console.log('REPLACE CAMERA TRACK TO', { peer_id, peer_name, cameraTrack });
            } else {
                pc.addTrack(cameraTrack, localVideoMediaStream);
                await handleRtcOffer(peer_id);
                console.log('ADD CAMERA TRACK TO', { peer_id, peer_name, cameraTrack });
            }
        } else {
            if (videoSenders.length >= 1 && !screenTrack) {
                try {
                    await videoSenders[0].replaceTrack(null);
                    console.log('REMOVE CAMERA TRACK FROM', { peer_id, peer_name });
                } catch (e) {
                    console.warn('REMOVE CAMERA TRACK FAILED', e);
                }
            }
        }

        // Screen track management (sender index 1)
        if (screenTrack) {
            if (videoSenders.length >= 2) {
                await videoSenders[1].replaceTrack(screenTrack);
                console.log('REPLACE SCREEN TRACK TO', { peer_id, peer_name, screenTrack });
            } else {
                pc.addTrack(screenTrack, localScreenMediaStream);
                await handleRtcOffer(peer_id);
                console.log('ADD SCREEN TRACK TO', { peer_id, peer_name, screenTrack });
            }
        } else {
            if (videoSenders.length >= 2) {
                try {
                    pc.removeTrack(videoSenders[1]);
                    await handleRtcOffer(peer_id);
                    console.log('REMOVE SCREEN SENDER FROM', { peer_id, peer_name });
                } catch (e) {
                    console.warn('REMOVE SCREEN SENDER FAILED', e);
                }
            }
        }

        // Screen audio track management (its own sender, never the mic one)
        if (screenAudioTrack) {
            if (pc._screenAudioSender?.track) {
                await pc._screenAudioSender.replaceTrack(screenAudioTrack);
                console.log('REPLACE SCREEN AUDIO TRACK TO', { peer_id, peer_name, screenAudioTrack });
            } else {
                pc._screenAudioSender = pc.addTrack(screenAudioTrack, localScreenMediaStream);
                await handleRtcOffer(peer_id);
                console.log('ADD SCREEN AUDIO TRACK TO', { peer_id, peer_name, screenAudioTrack });
            }
        } else if (pc._screenAudioSender) {
            try {
                pc.removeTrack(pc._screenAudioSender);
                await handleRtcOffer(peer_id);
                console.log('REMOVE SCREEN AUDIO SENDER FROM', { peer_id, peer_name });
            } catch (e) {
                console.warn('REMOVE SCREEN AUDIO SENDER FAILED', e);
            }
            pc._screenAudioSender = null;
        }

        // Audio track management
        if (isCurrent && !isCurrent()) return;
        if (audioTrack) {
            if (audioSender) {
                await audioSender.replaceTrack(audioTrack);
                console.log('REPLACE AUDIO TRACK TO', { peer_id, peer_name, audioTrack });
            } else {
                pc.addTrack(audioTrack, audioStream || new MediaStream([audioTrack]));
                await handleRtcOffer(peer_id);
                console.log('ADD AUDIO TRACK TO', { peer_id, peer_name, audioTrack });
            }
        }
    }
    // The camera/screen track may have a new resolution: rescale what each viewer receives.
    // A finished screen share forgets the old views, the next share starts at full quality.
    if (!screenTrack) Object.values(peerVideoViews).forEach((views) => delete views.screen);
    applyAllPeerVideoViews();
}

/**
 * Refresh my local stream
 * @param {object} stream media stream audio - video
 * @param {boolean} localAudioTrackChange default false
 */
async function refreshMyLocalStream(stream, localAudioTrackChange = false) {
    // enable video
    if (stream && (useVideo || isScreenStreaming)) {
        const videoTrack = getVideoTrack(stream);
        if (videoTrack) {
            videoTrack.enabled = true;
        }
    }

    const tracksToInclude = [];

    const videoTrack = stream && hasVideoTrack(stream) ? getVideoTrack(stream) : getVideoTrack(localVideoMediaStream);

    const audioTrack =
        hasAudioTrack(stream) && localAudioTrackChange ? getAudioTrack(stream) : getAudioTrack(localAudioMediaStream);

    // https://developer.mozilla.org/en-US/docs/Web/API/MediaStream
    if (useVideo || isScreenStreaming) {
        console.log('Refresh my local media stream VIDEO - AUDIO', { isScreenStreaming: isScreenStreaming });
        if (videoTrack) {
            tracksToInclude.push(videoTrack);
            // Avoid overwriting camera when screen sharing uses a separate tile
            if (!isScreenStreaming) {
                localVideoMediaStream = new MediaStream([videoTrack]);
                attachMediaStream(myVideo, localVideoMediaStream);
                logStreamSettingsInfo('refreshMyLocalStream-localVideoMediaStream', localVideoMediaStream);
            }
        }
        if (audioTrack) {
            tracksToInclude.push(audioTrack);
            localAudioMediaStream = new MediaStream([audioTrack]);
            attachMediaStream(myAudio, localAudioMediaStream);
            getMicrophoneVolumeIndicator(localAudioMediaStream);
            logStreamSettingsInfo('refreshMyLocalStream-localAudioMediaStream', localAudioMediaStream);
        }
    } else {
        console.log('Refresh my local media stream AUDIO');
        if (useAudio && audioTrack) {
            tracksToInclude.push(audioTrack);
            localAudioMediaStream = new MediaStream([audioTrack]);
            getMicrophoneVolumeIndicator(localAudioMediaStream);
            logStreamSettingsInfo('refreshMyLocalStream-localAudioMediaStream', localAudioMediaStream);
        }
    }

    // Keep camera tile object-fit consistent with the selected theme setting
    myVideo.style.objectFit = 'var(--video-object-fit)';
}

/**
 * Check if MediaStream has audio track
 * @param {MediaStream} mediaStream
 * @returns boolean
 */
function hasAudioTrack(mediaStream) {
    if (!mediaStream) return false;
    const audioTracks = mediaStream.getAudioTracks();
    return audioTracks.length > 0;
}

/**
 * Check if MediaStream has video track
 * @param {MediaStream} mediaStream
 * @returns boolean
 */
function hasVideoTrack(mediaStream) {
    if (!mediaStream) return false;
    const videoTracks = mediaStream.getVideoTracks();
    return videoTracks.length > 0;
}

/**
 * Safely get first video track from MediaStream
 * @param {MediaStream} mediaStream
 * @returns {MediaStreamTrack|null}
 */
function getVideoTrack(mediaStream) {
    if (!mediaStream) return null;
    const tracks = mediaStream.getVideoTracks();
    return tracks.length > 0 ? tracks[0] : null;
}

/**
 * Safely get first audio track from MediaStream
 * @param {MediaStream} mediaStream
 * @returns {MediaStreamTrack|null}
 */
function getAudioTrack(mediaStream) {
    if (!mediaStream) return null;
    const tracks = mediaStream.getAudioTracks();
    return tracks.length > 0 ? tracks[0] : null;
}

/**
 * Check if recording is active, if yes,
 * on disconnect, remove peer, kick out or leave room, we going to save it
 */
function checkRecording() {
    if (isStreamRecording || myVideoPeerName.innerText.includes('REC')) {
        console.log('Going to save recording');
        stopStreamRecording();
    }
    return recordingSavePromise;
}

/**
 * Handle recording errors
 * @param {string} error
 */
function handleRecordingError(error, popupLog = true) {
    console.error('Recording error', error);
    if (popupLog) userLog('error', error);
}

/**
 * Get time to string HH:MM:SS
 * @param {number} time in milliseconds
 * @return {string} format HH:MM:SS
 */
function getTimeToString(time) {
    let diffInHrs = time / 3600000;
    let hh = Math.floor(diffInHrs);
    let diffInMin = (diffInHrs - hh) * 60;
    let mm = Math.floor(diffInMin);
    let diffInSec = (diffInMin - mm) * 60;
    let ss = Math.floor(diffInSec);
    let formattedHH = hh.toString().padStart(2, '0');
    let formattedMM = mm.toString().padStart(2, '0');
    let formattedSS = ss.toString().padStart(2, '0');
    return `${formattedHH}:${formattedMM}:${formattedSS}`;
}

/**
 * Seconds to HMS
 * @param {number} d
 * @return {string} format HH:MM:SS
 */
function secondsToHms(d) {
    d = Number(d);
    const h = Math.floor(d / 3600);
    const m = Math.floor((d % 3600) / 60);
    const s = Math.floor((d % 3600) % 60);
    const hDisplay = h > 0 ? h + 'h' : '';
    const mDisplay = m > 0 ? m + 'm' : '';
    const sDisplay = s > 0 ? s + 's' : '';
    return hDisplay + ' ' + mDisplay + ' ' + sDisplay;
}

/**
 * Start/Stop recording timer
 */
function startRecordingTimer() {
    resumeRecButtons();
    recElapsedTime = 0;
    recTimer = setInterval(function printTime() {
        if (!isStreamRecordingPaused) {
            recElapsedTime++;
            let recTimeElapsed = secondsToHms(recElapsedTime);
            myVideoPeerName.innerText = myPeerName + ' 🔴 REC ' + recTimeElapsed;
            recordingTime.innerText = '🔴 REC ' + recTimeElapsed;
        }
    }, 1000);
}
function stopRecordingTimer() {
    clearInterval(recTimer);
    resetRecButtons();
}

/**
 * Get MediaRecorder MimeTypes
 * @returns {boolean} is mimeType supported by media recorder
 */
function getSupportedMimeTypes() {
    const possibleTypes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/mp4'];
    console.log('POSSIBLE CODECS', possibleTypes);
    return possibleTypes.filter((mimeType) => {
        return MediaRecorder.isTypeSupported(mimeType);
    });
}

/**
 * Start Recording
 * https://github.com/webrtc/samples/tree/gh-pages/src/content/getusermedia/record
 * https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
 * https://developer.mozilla.org/en-US/docs/Web/API/MediaStream
 */
function startStreamRecording() {
    if (recordingSavePending || pendingRecordingDownload) {
        userLog('warning', 'Please wait while your recording is prepared for download.');
        return;
    }
    recordedBlobs = [];

    // Get supported MIME types and set options
    const supportedMimeTypes = getSupportedMimeTypes();
    console.log('MediaRecorder supported options', supportedMimeTypes);
    const options = { mimeType: supportedMimeTypes[0] };

    recCodecs = supportedMimeTypes[0];

    try {
        audioRecorder = new MixedAudioRecorder();
        const audioStreams = getAudioStreamFromAudioElements();
        console.log('Audio streams tracks --->', audioStreams.getTracks());

        const audioMixerStreams = audioRecorder.getMixedAudioStream(
            audioStreams
                .getTracks()
                .filter((track) => track.kind === 'audio')
                .map((track) => new MediaStream([track]))
        );

        const audioMixerTracks = audioMixerStreams.getTracks();
        console.log('Audio mixer tracks --->', audioMixerTracks);

        const recordingType = isMobileDevice ? 'camera' : recordingTypeSelect.value;
        recordingType === 'screen'
            ? startDesktopRecording(options, audioMixerTracks)
            : startMobileRecording(options, audioMixerTracks);
    } catch (err) {
        releaseRecordingAudioMixer();
        handleRecordingError('Exception while creating MediaRecorder: ' + err);
    }
}

/**
 * Starts mobile recording with the specified options and audio mixer tracks.
 * @param {MediaRecorderOptions} options - MediaRecorder options.
 * @param {array} audioMixerTracks - Array of audio tracks from the audio mixer.
 */
function startMobileRecording(options, audioMixerTracks) {
    try {
        // Combine audioMixerTracks and videoTracks into a single array
        const combinedTracks = [];

        // Add audio mixer tracks to the combinedTracks array if available
        if (Array.isArray(audioMixerTracks)) {
            combinedTracks.push(...audioMixerTracks);
        }

        // Check if there's a local media stream (presumably for the camera)
        if (useVideo && localVideoMediaStream !== null) {
            const videoTracks = localVideoMediaStream.getVideoTracks();
            console.log('Cam video tracks --->', videoTracks);

            // Add video tracks from the local media stream to combinedTracks if available
            if (Array.isArray(videoTracks)) {
                combinedTracks.push(...videoTracks);
            }
        }

        // Create a new MediaStream using the combinedTracks
        const recCamStream = new MediaStream(combinedTracks);
        console.log('New Cam Media Stream tracks  --->', recCamStream.getTracks());

        // Create a MediaRecorder instance with the combined stream and specified options
        mediaRecorder = new MediaRecorder(recCamStream, options);
        console.log('Created MediaRecorder', mediaRecorder, 'with options', options);

        // Call a function to handle the MediaRecorder
        handleMediaRecorder(mediaRecorder);
    } catch (err) {
        // Handle any errors that occur during the recording setup
        releaseRecordingAudioMixer();
        handleRecordingError('Unable to record the camera + audio: ' + err, false);
    }
}

/**
 * Starts desktop recording with the specified options and audio mixer tracks.
 * On desktop devices, it records the screen or window along with all audio tracks.
 * @param {MediaRecorderOptions} options - MediaRecorder options.
 * @param {array} audioMixerTracks - Array of audio tracks from the audio mixer.
 */
function startDesktopRecording(options, audioMixerTracks) {
    // Get the desired frame rate for screen recording
    // screenMaxFrameRate = parseInt(screenFpsSelect.value, 10);

    // Define constraints for capturing the screen
    const constraints = {
        video: { frameRate: { max: 30 } }, // Recording max 30fps
        audio: true, // Allow capturing system/tab audio when the user shares it
    };

    // Request access to screen capture using the specified constraints
    navigator.mediaDevices
        .getDisplayMedia(constraints)
        .then((screenStream) => {
            // Get video tracks from the screen capture stream
            const screenTracks = screenStream.getVideoTracks();
            console.log('Screen video tracks --->', screenTracks);

            // Get system/tab audio tracks the user chose to share (if any)
            const screenAudioTracks = screenStream.getAudioTracks();
            console.log('Screen audio tracks --->', screenAudioTracks);

            // Create an array to combine screen tracks and audio mixer tracks
            const combinedTracks = [];

            // Add screen video tracks to combinedTracks if available
            if (Array.isArray(screenTracks)) {
                combinedTracks.push(...screenTracks);
            }

            // Determine the audio to record: participant mix, plus system/tab audio if shared
            let recordAudioTracks = [];
            if (useAudio && Array.isArray(audioMixerTracks)) {
                recordAudioTracks = [...audioMixerTracks];
            }
            if (screenAudioTracks.length > 0) {
                // MediaRecorder encodes only one audio track, so mix participant + system/tab audio into one
                screenAudioRecorder = new MixedAudioRecorder();
                const streamsToMix = [
                    ...recordAudioTracks.map((track) => new MediaStream([track])),
                    ...screenAudioTracks.map((track) => new MediaStream([track])),
                ];
                recordAudioTracks = screenAudioRecorder.getMixedAudioStream(streamsToMix).getTracks();
                recScreenAudioTracks = screenAudioTracks; // keep raw tracks to stop them on recording end
            }
            combinedTracks.push(...recordAudioTracks);

            // Create a new MediaStream using the combinedTracks
            recScreenStream = new MediaStream(combinedTracks);
            console.log('New Screen/Window Media Stream tracks  --->', recScreenStream.getTracks());

            // Create a MediaRecorder instance with the combined stream and specified options
            mediaRecorder = new MediaRecorder(recScreenStream, options);
            console.log('Created MediaRecorder', mediaRecorder, 'with options', options);

            // Set a flag to indicate that screen recording is active
            isRecScreenStream = true;

            // Call a function to handle the MediaRecorder
            handleMediaRecorder(mediaRecorder);
        })
        .catch((err) => {
            // Handle any errors that occur during screen recording setup
            releaseRecordingAudioMixer();
            handleRecordingError('Unable to record the screen + audio: ' + err, false);
        });
}

/**
 * Get a MediaStream containing audio tracks from audio elements on the page.
 * @returns {MediaStream} A MediaStream containing audio tracks.
 */
function getAudioStreamFromAudioElements() {
    const audioElements = getSlALL('audio');
    const audioStream = new MediaStream();
    audioElements.forEach((audio) => {
        if (audio.srcObject) {
            const audioTrack = getAudioTrack(audio.srcObject);
            if (audioTrack) {
                audioStream.addTrack(audioTrack);
            }
        }
    });
    return audioStream;
}

/**
 * Notify me if someone start to recording they camera/screen/window + audio
 * @param {string} fromId peer_id
 * @param {string} from peer_name
 * @param {string} fromAvatar peer_avatar
 * @param {string} action recording action
 */
function notifyRecording(fromId, from, fromAvatar, action) {
    const msg = '🔴 ' + action + ' conference recording';
    const chatMessage = {
        from: from,
        fromAvatar: fromAvatar,
        fromId: fromId,
        to: myPeerName,
        msg: msg,
        privateMsg: false,
    };
    handleDataChannelChat(chatMessage);
    if (!showChatOnMessage) {
        const recAgree = action != 'Stop' ? 'Your presence implies you agree to being recorded' : '';
        toastMessage(
            null,
            null,
            `${from}
            <br /><br />
            <span>${msg}</span>
            <br /><br />
            ${recAgree}`,
            'top-end',
            6000
        );
    }
}

/**
 * Toggle Video and Audio tabs
 * @param {boolean} disabled - If true, disable the tabs; otherwise, enable them
 */
function toggleVideoAudioTabs(disabled = false) {
    tabVideoBtn.disabled = disabled;
    tabAudioBtn.disabled = disabled;
}

/**
 * Handle Media Recorder
 * @param {object} mediaRecorder
 */
function handleMediaRecorder(mediaRecorder) {
    // Always pass a timeslice so the browser flushes encoded chunks into
    // recordedBlobs periodically instead of buffering the entire recording
    // in renderer memory. This makes long (>1h) recordings stable and
    // avoids MediaRecorder auto-stops caused by memory pressure.
    mediaRecorder.start(1000);
    recordingSavePending = true;
    recordingSavePromise = new Promise((resolve, reject) => {
        resolveRecordingSave = resolve;
        rejectRecordingSave = reject;
    });
    recordingSavePromise.catch((err) => {
        console.error('Recording save failed:', err);
        if (!isLeavingRoom) userLog('error', 'Recording save failed: ' + err);
    });
    mediaRecorder.addEventListener('start', handleMediaRecorderStart);
    mediaRecorder.addEventListener('dataavailable', handleMediaRecorderData);
    mediaRecorder.addEventListener('stop', handleMediaRecorderStop);
}

/**
 * Handle Media Recorder onstart event
 * @param {object} event of media recorder
 */
function handleMediaRecorderStart(event) {
    toggleVideoAudioTabs(true);
    startRecordingTimer();
    emitPeersAction('recStart');
    emitPeerStatus('rec', true);
    console.log('MediaRecorder started: ', event);
    isStreamRecording = true;
    const recordStreamIcon = recordStreamBtn.querySelector('i');
    recordStreamIcon.style.setProperty('color', '#ff4500');
    setRecordStreamBtnLabel('Stop Recording');
    if (isMobileDevice) elemDisplay(swapCameraBtn, false);
    recStartTs = performance.now();
    playSound('recStart');
    screenReaderAccessibility.announceMessage('Recording started');
}

/**
 * Handle Media Recorder ondata event
 * @param {object} event of media recorder
 */
function handleMediaRecorderData(event) {
    console.log('MediaRecorder data: ', event);
    if (event.data && event.data.size > 0) recordedBlobs.push(event.data);
}

/**
 * Handle Media Recorder onstop event
 * @param {object} event of media recorder
 */
async function handleMediaRecorderStop(event) {
    try {
        toggleVideoAudioTabs(false);
        console.log('MediaRecorder stopped: ', event);
        console.log('MediaRecorder Blobs: ', recordedBlobs);
        stopRecordingTimer();
        emitPeersAction('recStop');
        emitPeerStatus('rec', false);
        isStreamRecording = false;
        myVideoPeerName.innerText = myPeerName + ' (me)';
        if (isRecScreenStream) {
            recScreenStream.getTracks().forEach((track) => {
                if (track.kind === 'video') track.stop();
            });
            isRecScreenStream = false;
        }
        // Stop system/tab audio capture and its mixer, if used
        if (recScreenAudioTracks.length) {
            recScreenAudioTracks.forEach((track) => track.stop());
            recScreenAudioTracks = [];
        }
        if (screenAudioRecorder) {
            screenAudioRecorder.stopMixedAudioStream();
            screenAudioRecorder = null;
        }

        const recordStreamIcon = recordStreamBtn.querySelector('i');
        recordStreamIcon.style.setProperty('color', '#ffffff');
        setRecordStreamBtnLabel('Start Recording');

        if (isMobileDevice && useVideo) elemDisplay(swapCameraBtn, true, 'block');

        playSound('recStop');
        screenReaderAccessibility.announceMessage('Recording stopped');

        await downloadRecordedStream();
        resolveRecordingSave();
    } catch (err) {
        rejectRecordingSave(err);
    } finally {
        recordingSavePending = false;
    }
}

/**
 * Stop recording
 */
function stopStreamRecording() {
    if (mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        releaseRecordingAudioMixer();
    }
    return recordingSavePromise;
}

/**
 * The recording mix is built at start: keep it in sync with participants who join/leave later
 * and with local microphone replacements.
 */
function syncRecordingAudio() {
    if (!audioRecorder?.audioDestination) return;
    try {
        audioRecorder.syncTracks(getAudioStreamFromAudioElements().getAudioTracks());
    } catch (err) {
        console.warn('Recording audio sync failed', err);
    }
}

/**
 * Release the participants audio mixer used for recording
 */
function releaseRecordingAudioMixer() {
    if (!audioRecorder) return;
    try {
        audioRecorder.stopMixedAudioStream();
    } catch (err) {
        console.warn('Recording audio mixer release failed', err);
    }
    audioRecorder = null;
}

/**
 * Pause recording display buttons
 */
function pauseRecButtons() {
    displayElements([
        { element: pauseRecBtn, display: false },
        { element: resumeRecBtn, display: true, mode: 'inline-flex' },
    ]);
}
/**
 * Resume recording display buttons
 */
function resumeRecButtons() {
    displayElements([
        { element: resumeRecBtn, display: false },
        { element: pauseRecBtn, display: true, mode: 'inline-flex' },
    ]);
}
/**
 * Reset recording display buttons
 */
function resetRecButtons() {
    displayElements([
        { element: pauseRecBtn, display: false },
        { element: resumeRecBtn, display: false },
    ]);
}

/**
 * Pause recording
 */
function pauseRecording() {
    if (mediaRecorder) {
        isStreamRecordingPaused = true;
        mediaRecorder.pause();
        pauseRecButtons();
        console.log('Pause recording');
    }
}

/**
 * Resume recording
 */
function resumeRecording() {
    if (mediaRecorder) {
        mediaRecorder.resume();
        isStreamRecordingPaused = false;
        resumeRecButtons();
        console.log('Resume recording');
    }
}

/**
 * Get WebM duration fixer function
 * @returns {Function|null}
 */
function getWebmFixerFn() {
    const fn = window.FixWebmDuration;
    return typeof fn === 'function' ? fn : null;
}

/**
 * Download recorded stream
 */
async function downloadRecordedStream() {
    // Check if we have recorded data
    if (!recordedBlobs || recordedBlobs.length === 0) {
        throw new Error('Recording failed: No data was recorded');
    }

    const type = recordedBlobs[0].type.includes('mp4') ? 'mp4' : 'webm';
    const rawBlob = new Blob(recordedBlobs, { type: 'video/' + type });
    const recFileName = getDataTimeString() + '-REC.' + type;
    const currentDevice = isMobileDevice ? 'MOBILE' : 'PC';
    const blobFileSize = bytesToSize(rawBlob.size);

    const recordingInfo = `
        <br/>
        <br/>
            <ul>
                <li>Time: ${recordingTime.innerText}</li>
                <li>File: ${recFileName}</li>
                <li>Codecs: ${recCodecs}</li>
                <li>Size: ${blobFileSize}</li>
            </ul>
        <br/>
        `;
    lastRecordingInfo.innerHTML = renderRoomTemplate('tpl-last-recording-info', {
        html: {
            recordingInfo,
        },
    });
    recordingTime.innerText = '';

    if (!isLeavingRoom)
        msgHTML(
            null,
            null,
            'Recording',
            `<div style="text-align: left;">
                🔴 &nbsp; Recording Info:
                ${recordingInfo}
                Please wait to be processed, then will be downloaded to your ${currentDevice} device.
            </div>`,
            'top'
        );

    // Fix WebM duration to make it seekable
    const fixWebmDuration = async (blob) => {
        if (type !== 'webm') return blob;
        try {
            const fix = getWebmFixerFn();
            const durationMs = recStartTs ? performance.now() - recStartTs : undefined;
            const fixed = await fix(blob, durationMs);
            return fixed || blob;
        } catch (e) {
            console.warn('WEBM duration fix failed, saving original blob:', e);
            return blob;
        } finally {
            recStartTs = null;
        }
    };

    const finalBlob = await fixWebmDuration(rawBlob);
    if (isLeavingRoom && (isMobileDevice || isTabletDevice)) {
        pendingRecordingDownload = { blob: finalBlob, file: recFileName };
    } else {
        await saveBlobToFile(finalBlob, recFileName);
    }
}

/**
 * Create Chat Room Data Channel
 * @param {string} peer_id socket.id
 */
function createChatDataChannel(peer_id) {
    chatDataChannels[peer_id] = peerConnections[peer_id].createDataChannel('mirotalk_chat_channel');
    chatDataChannels[peer_id].onopen = (event) => {
        console.log('chatDataChannels created', event);
        roomEditor?.onPeerChannelOpen(peer_id);
        // Video views that couldn't be sent before the channel was open
        videoVisibility?.refresh();
    };
}

/**
 * Set the chat room & caption on full screen mode for mobile
 */
function setChatRoomAndCaptionForMobile() {
    if (isMobileDevice) {
        // chat full screen
        setSP('--msger-height', '99%');
        setSP('--msger-width', '99%');
        // caption full screen
        setSP('--caption-height', '99%');
        setSP('--caption-width', '99%');
    } else {
        // make chat room draggable for desktop
        dragElement(msgerDraggable, msgerHeader);
        // make chat room participants draggable for desktop
        dragElement(msgerDraggable, msgerCPHeader);
        // make caption draggable for desktop
        dragElement(captionDraggable, captionHeader);
    }
}

/**
 * Show msger draggable on center screen position
 */
function showChatRoomDraggable() {
    cancelChatSlideOut();
    playSound('newMessage');

    if (isMobileDevice) {
        elemDisplay(bottomButtons, false);
        isButtonsVisible = false;
        if (isChatPinned) {
            chatUnpin();
        }
        setSP('--msger-width', '99%');
        setSP('--msger-height', '99%');
    }
    //chatLeftCenter();
    chatCenter();

    isChatRoomVisible = true;

    if (!isMobileDevice && canBePinned() && pinChatByDefault && !isChatPinned && !isCaptionPinned) {
        chatPin();
    }

    syncParticipantsPanelVisibility();
    syncChatToolbarButtons();

    setTippy(chatRoomBtn, 'Close the chat (C)', bottomButtonsPlacement);
    screenReaderAccessibility.announceMessage('Chat opened');
}

/**
 * Sync the active visual state of the chat / participants toolbar buttons
 * with the current chat & participants panel visibility.
 */
function syncChatToolbarButtons() {
    const participantsActive = isOpeningParticipants || !!(msgerCPBtn && msgerCPBtn.classList.contains('active'));
    const chatActive = !!isChatRoomVisible && !participantsActive;
    if (chatRoomBtn) {
        chatRoomBtn.classList.toggle('is-active', chatActive);
        chatRoomBtn.setAttribute('aria-pressed', chatActive ? 'true' : 'false');
    }
    if (participantsBtn) {
        participantsBtn.classList.toggle('is-active', participantsActive);
        participantsBtn.setAttribute('aria-pressed', participantsActive ? 'true' : 'false');
        participantsBtn.setAttribute('aria-expanded', participantsActive ? 'true' : 'false');
    }
}

function shouldDockParticipantsPanel() {
    return !isMobileDevice && window.innerWidth > 1200;
}

function syncParticipantsListContainer(showParticipantsPanel = false) {
    if (!msgerCPList || !msgerCPChat || !msgerPrivateChatsEmpty?.parentElement) {
        return;
    }

    const sidebarContainer = msgerPrivateChatsEmpty.parentElement;
    const useMobilePanel = isChatRoomVisible && (isMobileDevice || window.innerWidth <= 820) && showParticipantsPanel;

    if (useMobilePanel) {
        if (msgerCPList.parentElement !== msgerCPChat) {
            msgerCPChat.appendChild(msgerCPList);
        }
        return;
    }

    if (msgerCPList.parentElement !== sidebarContainer) {
        msgerPrivateChatsEmpty.insertAdjacentElement('afterend', msgerCPList);
    }
}

function syncParticipantsPanelVisibility(forceVisible = null) {
    if (!msgerCP || !msgerMain) {
        return;
    }

    const canShowParticipantsPanel = isChatRoomVisible && (isMobileDevice || window.innerWidth <= 820);
    const shouldShow = forceVisible === null ? isParticipantsVisible : forceVisible;

    if (!canShowParticipantsPanel) {
        syncParticipantsListContainer(false);
        elemDisplay(msgerMain, true, 'flex');
        elemDisplay(msgerCP, false);
        msgerCP.setAttribute('aria-hidden', 'true');
        msgerDraggable.classList.remove('msger-mobile-participants-open');
        msgerCPBtn.classList.remove('active');
        closeAllMsgerParticipantDropdownMenus();
        isParticipantsVisible = false;
        syncChatToolbarButtons();
        return;
    }

    syncParticipantsListContainer(shouldShow);
    elemDisplay(msgerMain, !shouldShow, 'flex');
    elemDisplay(msgerCP, shouldShow, 'flex');
    msgerCP.setAttribute('aria-hidden', shouldShow ? 'false' : 'true');
    msgerDraggable.classList.toggle('msger-mobile-participants-open', shouldShow);
    msgerCPBtn.classList.toggle('active', shouldShow);

    if (shouldShow) {
        if (isMobileDevice || window.innerWidth <= 820) {
            msgerCPCloseBtn?.focus();
        } else {
            searchPeerBarName?.focus();
        }
    } else {
        closeAllMsgerParticipantDropdownMenus();
    }

    isParticipantsVisible = shouldShow;
    syncChatToolbarButtons();
    toggleMsgerParticipantsEmptyNotice();
}

/**
 * Show caption box draggable on center screen position
 */
function showCaptionDraggable() {
    cancelCaptionSlideOut();
    playSound('newMessage');
    if (isMobileDevice) {
        elemDisplay(bottomButtons, false);
        isButtonsVisible = false;
    }

    captionCenter();

    const captionIcon = captionBtn.querySelector('i');
    captionIcon.className = 'far fa-closed-captioning';

    isCaptionBoxVisible = true;

    if (isDesktopDevice && canBePinned() && !isChatPinned && !isCaptionPinned) {
        captionPin();
    }

    screenReaderAccessibility.announceMessage('Caption opened');
}

/**
 * Toggle Chat dropdown menu
 */
function toggleChatDropDownMenu() {
    msgerDropDownContent.style.display === 'block'
        ? (msgerDropDownContent.style.display = 'none')
        : (msgerDropDownContent.style.display = 'block');
}

function toggleCaptionDropDownMenu() {
    captionDropDownContent.style.display === 'block'
        ? (captionDropDownContent.style.display = 'none')
        : (captionDropDownContent.style.display = 'block');
}

function closeMsgerDropdownMenus() {
    [msgerDropDownContent, msgerCPDropDownContent, msgerSidebarDropDownContent, captionDropDownContent].forEach(
        (menuEl) => {
            if (menuEl) {
                elemDisplay(menuEl, false);
            }
        }
    );
}

function isEventInsideElements(target, ...elements) {
    return elements.some((element) => element && (element === target || element.contains(target)));
}

function handleMsgerDropdownOutsidePress(event) {
    if (
        isEventInsideElements(
            event.target,
            msgerDropDownMenuBtn,
            msgerDropDownContent,
            msgerCPDropDownMenuBtn,
            msgerCPDropDownContent,
            msgerSidebarDropDownMenuBtn,
            msgerSidebarDropDownContent,
            captionDropDownMenuBtn,
            captionDropDownContent
        )
    ) {
        return;
    }

    closeMsgerDropdownMenus();
}

function toggleParticipantsDropDownMenu(activeMenu, siblingMenu = null) {
    if (!activeMenu) {
        return;
    }

    if (siblingMenu) {
        siblingMenu.style.display = 'none';
    }

    activeMenu.style.display === 'block' ? (activeMenu.style.display = 'none') : (activeMenu.style.display = 'block');
}

function syncCaptionEveryoneButtons(isActive) {
    elemDisplay(captionEveryoneBtn, !isActive, 'grid');
    elemDisplay(captionEveryoneStopBtn, isActive, 'grid');
    elemDisplay(captionEveryoneBtnDesktop, !isActive, 'grid');
    elemDisplay(captionEveryoneStopBtnDesktop, isActive, 'grid');

    elemDisplay(captionEveryoneBtn?.closest('li'), !isActive);
    elemDisplay(captionEveryoneStopBtn?.closest('li'), isActive);
    elemDisplay(captionEveryoneBtnDesktop?.closest('li'), !isActive);
    elemDisplay(captionEveryoneStopBtnDesktop?.closest('li'), isActive);
}

/**
 * Chat maximize
 */
function chatMaximize() {
    elemDisplay(msgerMaxBtn, false);
    elemDisplay(msgerMinBtn, true);
    chatCenter();
    setSP('--msger-width', '100%');
    setSP('--msger-height', '100%');
}

/**
 * Chat minimize
 */
function chatMinimize() {
    elemDisplay(msgerMinBtn, false);
    elemDisplay(msgerMaxBtn, true);
    chatCenter();
    if (!isChatPinned) {
        if (isMobileDevice) {
            setSP('--msger-width', '99%');
            setSP('--msger-height', '99%');
        } else {
            setSP('--msger-width', 'min(1120px, 92vw)');
            setSP('--msger-height', 'min(760px, 92vh)');
        }
    } else {
        setSP('--msger-width', '25%');
        setSP('--msger-height', '100%');
    }
}

function setChatPinnedLayout(isPinned) {
    msgerDraggable.classList.toggle('msger-pinned', isPinned);
    if (!isPinned) {
        msgerDraggable.classList.remove('msger-pinned-sidebar-open');
    }
    msgerCPBtn.classList.toggle('active', false);
    msgerTogglePin.classList.toggle('active', isPinned);
    syncChatToolbarButtons();
}

/**
 * Set chat position
 */
function chatCenter() {
    if (!isChatPinned) {
        msgerDraggable.style.position = 'fixed';
        msgerDraggable.style.display = 'flex';
        msgerDraggable.style.top = '50%';
        msgerDraggable.style.left = '50%';
        msgerDraggable.style.transform = 'translate(-50%, -50%)';
        msgerDraggable.style.webkitTransform = 'translate(-50%, -50%)';
        msgerDraggable.style.mozTransform = 'translate(-50%, -50%)';
    }
}

/**
 * Check if the element can be pinned based on viewport width
 * (pinned panels are full height and 25% wide, so only the width limits them)
 * @returns boolean
 */
function canBePinned() {
    return window.innerWidth >= 1024;
}

/**
 * Toggle Chat Pin
 */
function toggleChatPin() {
    if (isCaptionPinned) {
        return userLog('toast', 'Please unpin the Caption that appears to be currently pinned');
    }
    isChatPinned ? chatUnpin() : chatPin();
    playSound('click');
}

/**
 * Handle chat pin
 */
function chatPin() {
    animateVideoLayout();
    videoMediaContainerPin();
    chatPinned();
    isChatPinned = true;
    refreshPinnedVideoLayout();
    setChatPinnedLayout(true);
    setColor(msgerTogglePin, 'lime');
    resizeVideoMedia();
    if (!isMobileDevice) {
        undragElement(msgerDraggable, msgerHeader);
    }
    msgerDraggable.classList.remove('panel-slide-in');
    void msgerDraggable.offsetWidth; // force reflow so the animation always restarts
    msgerDraggable.classList.add('panel-slide-in');
}

/**
 * Handle chat unpin
 */
function chatUnpin(slideOut = false) {
    animateVideoLayout();
    videoMediaContainerUnpin();
    isChatPinned = false;
    refreshPinnedVideoLayout();
    resizeVideoMedia();
    if (slideOut) {
        // keep the pinned look while the panel slides away, then finish (and hide it)
        msgerDraggable.classList.remove('panel-slide-in');
        msgerDraggable.classList.add('panel-slide-out');
        chatSlideOutTimer = setTimeout(() => {
            chatSlideOutTimer = null;
            finishChatUnpin();
            if (!isChatRoomVisible) {
                elemDisplay(msgerDraggable, false);
                elemDisplay(msgerCP, false);
            }
        }, PANEL_SLIDE_OUT_MS);
        return;
    }
    finishChatUnpin();
}

/**
 * Cancel a pending chat slide-out (e.g. chat re-opened while it is closing)
 */
function cancelChatSlideOut() {
    if (!chatSlideOutTimer) return;
    clearTimeout(chatSlideOutTimer);
    chatSlideOutTimer = null;
    finishChatUnpin();
}

/**
 * Restore the floating (unpinned) chat panel
 */
function finishChatUnpin() {
    msgerDraggable.classList.remove('panel-slide-in', 'panel-slide-out');
    setSP('--msger-width', 'min(1120px, 92vw)');
    setSP('--msger-height', 'min(760px, 92vh)');
    elemDisplay(msgerMinBtn, false);
    buttons.chat.showMaxBtn && elemDisplay(msgerMaxBtn, true);
    setChatPinnedLayout(false);
    //chatLeftCenter();
    chatCenter();
    setColor(msgerTogglePin, 'white');
    if (!isMobileDevice) {
        dragElement(msgerDraggable, msgerHeader);
    }
}

/**
 * Move Chat center left
 */
function chatLeftCenter() {
    msgerDraggable.style.position = 'fixed';
    msgerDraggable.style.display = 'flex';
    msgerDraggable.style.top = '50%';
    msgerDraggable.style.left = isMobileDevice ? '50%' : '25%';
    msgerDraggable.style.transform = 'translate(-50%, -50%)';
}

/**
 * Chat is pinned
 */
function chatPinned() {
    msgerDraggable.style.position = 'absolute';
    msgerDraggable.style.top = 0;
    msgerDraggable.style.right = 0;
    msgerDraggable.style.left = null;
    msgerDraggable.style.transform = null;
    setSP('--msger-width', '25%');
    setSP('--msger-height', '100%');
}

/**
 * Caption maximize
 */
function captionMaximize() {
    elemDisplay(captionMaxBtn, false);
    elemDisplay(captionMinBtn, true);
    captionCenter();
    setSP('--caption-width', '100%');
    setSP('--caption-height', '100%');
}

/**
 * Caption minimize
 */
function captionMinimize() {
    elemDisplay(captionMinBtn, false);
    elemDisplay(captionMaxBtn, true);
    captionCenter();
    if (!isCaptionPinned) {
        if (isMobileDevice) {
            setSP('--caption-width', '99%');
            setSP('--caption-height', '99%');
        } else {
            setSP('--caption-width', '420px');
            setSP('--caption-height', '680px');
        }
    } else {
        setSP('--caption-width', '25%');
        setSP('--caption-height', '100%');
    }
}

/**
 * Set chat position
 */
function captionCenter() {
    if (!isCaptionPinned) {
        captionDraggable.style.position = 'fixed';
        captionDraggable.style.display = 'flex';
        captionDraggable.style.top = '50%';
        captionDraggable.style.left = '50%';
        captionDraggable.style.transform = 'translate(-50%, -50%)';
        captionDraggable.style.webkitTransform = 'translate(-50%, -50%)';
        captionDraggable.style.mozTransform = 'translate(-50%, -50%)';
    }
}

/**
 * Toggle Caption Pin
 */
function toggleCaptionPin() {
    if (isChatPinned) {
        return userLog('toast', 'Please unpin the Chat that appears to be currently pinned');
    }
    isCaptionPinned ? captionUnpin() : captionPin();
    playSound('click');
}

/**
 * Handle caption pin
 */
function captionPin() {
    animateVideoLayout();
    videoMediaContainerPin();
    captionPinned();
    isCaptionPinned = true;
    refreshPinnedVideoLayout();
    captionDraggable.classList.add('caption-pinned');
    setColor(captionTogglePin, 'lime');
    resizeVideoMedia();
    if (!isMobileDevice) undragElement(captionDraggable, captionHeader);
    captionDraggable.classList.remove('panel-slide-in');
    void captionDraggable.offsetWidth; // force reflow so the animation always restarts
    captionDraggable.classList.add('panel-slide-in');
}

/**
 * Handle caption unpin
 */
function captionUnpin(slideOut = false) {
    animateVideoLayout();
    videoMediaContainerUnpin();
    isCaptionPinned = false;
    refreshPinnedVideoLayout();
    resizeVideoMedia();
    if (slideOut) {
        // keep the pinned look while the panel slides away, then finish (and hide it)
        captionDraggable.classList.remove('panel-slide-in');
        captionDraggable.classList.add('panel-slide-out');
        captionSlideOutTimer = setTimeout(() => {
            captionSlideOutTimer = null;
            finishCaptionUnpin();
            if (!isCaptionBoxVisible) elemDisplay(captionDraggable, false);
        }, PANEL_SLIDE_OUT_MS);
        return;
    }
    finishCaptionUnpin();
}

/**
 * Cancel a pending caption slide-out (e.g. caption re-opened while it is closing)
 */
function cancelCaptionSlideOut() {
    if (!captionSlideOutTimer) return;
    clearTimeout(captionSlideOutTimer);
    captionSlideOutTimer = null;
    finishCaptionUnpin();
}

/**
 * Restore the floating (unpinned) caption panel
 */
function finishCaptionUnpin() {
    captionDraggable.classList.remove('panel-slide-in', 'panel-slide-out');
    setSP('--caption-width', '420px');
    setSP('--caption-height', '680px');
    elemDisplay(captionMinBtn, false);
    buttons.caption.showMaxBtn && elemDisplay(captionMaxBtn, true);
    captionDraggable.classList.remove('caption-pinned');
    //captionRightCenter();
    captionCenter();
    setColor(captionTogglePin, 'white');
    if (!isMobileDevice) dragElement(captionDraggable, captionHeader);
}

/**
 * Move Caption center right
 */
function captionRightCenter() {
    captionDraggable.style.position = 'fixed';
    captionDraggable.style.display = 'flex';
    captionDraggable.style.top = '50%';
    captionDraggable.style.left = isMobileDevice ? '50%' : '75%';
    captionDraggable.style.transform = 'translate(-50%, -50%)';
}

/**
 * Caption is pinned
 */
function captionPinned() {
    captionDraggable.style.position = 'absolute';
    captionDraggable.style.top = 0;
    captionDraggable.style.right = 0;
    captionDraggable.style.left = null;
    captionDraggable.style.transform = null;
    setSP('--caption-width', '25%');
    setSP('--caption-height', '100%');
}

/**
 * Clean chat messages
 */
function cleanMessages() {
    playSound('newMessage');
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Clear chat',
        text: 'Clear chat messages?',
        imageUrl: images.delete,
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Clear chat',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        // clean chat messages
        if (result.isConfirmed) {
            // Remove only elements with class 'msg' inside msgerChat
            const messages = msgerChat.querySelectorAll('.msg');
            messages.forEach((msg) => msgerChat.removeChild(msg));
            // clean chat messages
            chatMessages = [];
            chatMessageRaw.clear();
            // clean chatGPT context
            chatGPTcontext = [];
            // show empty messages
            toggleMsgerEmptyNotice();
            playSound('delete');
        }
    });
}

/**
 * Clean captions
 */
function cleanCaptions() {
    playSound('newMessage');
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Clear all caption transcripts?',
        imageUrl: images.delete,
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Clear captions',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        // clean chat messages
        if (result.isConfirmed) {
            // Remove only elements with class 'msg' inside captionChat
            const captions = Array.from(captionChat.querySelectorAll('.msg'));
            captions.forEach((caption) => captionChat.removeChild(caption));
            // clean object
            transcripts = [];
            // show empty caption
            showCaptionEmptyNoticeIfNoCaptions();
            playSound('delete');
        }
    });
}

/**
 * Hide chat room and emoji picker
 */
function hideChatRoomAndEmojiPicker() {
    // pinned panel slides out while the video grid glides back; it is hidden when done
    const slideOut = isChatPinned && !isMobileDevice && !prefersReducedMotion();
    if (isChatPinned) {
        chatUnpin(slideOut);
    }
    if (!slideOut) {
        elemDisplay(msgerDraggable, false);
        elemDisplay(msgerCP, false);
    }
    elemDisplay(msgerEmojiPicker, false);
    setColor(msgerEmojiBtn, '#FFFFFF');
    if (isChatGifVisible) setChatGifOpen(false);
    if (isChatTranslateVisible) setChatTranslateOpen(false);
    isChatRoomVisible = false;
    isParticipantsVisible = false;
    isChatOpenedByParticipantsBtn = false;
    isChatEmojiVisible = false;
    isChatEmojiLocked = false;
    isOpeningParticipants = false;
    msgerDraggable.classList.remove('msger-pinned-sidebar-open');
    msgerCPBtn.classList.remove('active');
    setTippy(chatRoomBtn, 'Open the chat (C)', bottomButtonsPlacement);
    syncChatToolbarButtons();
    screenReaderAccessibility.announceMessage('Chat closed');
}

/**
 * Hide chat room and emoji picker
 */
function hideCaptionBox() {
    const slideOut = isCaptionPinned && !isMobileDevice && !prefersReducedMotion();
    if (isCaptionPinned) {
        captionUnpin(slideOut);
    }
    if (!slideOut) elemDisplay(captionDraggable, false);

    const captionIcon = captionBtn.querySelector('i');
    captionIcon.className = 'fas fa-closed-captioning';

    isCaptionBoxVisible = false;
}

/**
 * Send Chat messages to peers in the room
 * @param {string} [text] message to send as-is (e.g. a GIF url), leaving the input draft untouched;
 * when omitted, the input content is sent (translated if enabled) and cleared
 */
async function sendChatMessage(text) {
    const fromInput = typeof text !== 'string';

    if (!thereArePeerConnections() && !isChatGPTConversationActive()) {
        if (fromInput) {
            cleanMessageInput();
            isChatPasteTxt = false;
        }
        return userLog('info', "Can't send message, no participants in the room");
    }

    if (isChatTranslating) return;

    // Translate my outgoing message (not for the ChatGPT conversation)
    if (fromInput && !isChatGPTConversationActive() && !(await translateChatInput())) return;

    const rawMsg = filterXSS((fromInput ? msgerInput.value : text).trim());
    if (fromInput) msgerInput.value = rawMsg;
    const msg = checkMsg(rawMsg);

    // empty msg or
    if (!msg) {
        if (!fromInput) return;
        isChatPasteTxt = false;
        return cleanMessageInput();
    }

    const msgId = createChatMessageId();

    if (activeConversation.type === 'private' && activeConversation.peerId === CHAT_GPT_PEER_ID) {
        appendMessage(myPeerName, rightChatAvatar, 'right', msg, true, msgId, CHAT_GPT_NAME);
        await getChatGPTmessage(msg);
    } else if (activeConversation.type === 'private' && activeConversation.peerName) {
        emitMsg(myPeerName, myPeerAvatar, activeConversation.peerName, msg, true, myPeerId, msgId);
        appendMessage(myPeerName, rightChatAvatar, 'right', msg, true, msgId, activeConversation.peerName, myPeerId);
        chatMessageRaw.set(msgId, rawMsg);
    } else {
        emitMsg(myPeerName, myPeerAvatar, 'toAll', msg, false, myPeerId, msgId);
        appendMessage(myPeerName, rightChatAvatar, 'right', msg, false, msgId, '', myPeerId);
        chatMessageRaw.set(msgId, rawMsg);
    }
    if (fromInput) cleanMessageInput();
}

/**
 * handle Incoming Data Channel Chat Messages
 * @param {object} dataMessage chat messages
 * @param {string} peer_id sender peer id (data channel owner)
 */
function handleDataChannelChat(dataMessage, peer_id = '') {
    if (!dataMessage) return;

    // The sender identity is the data channel owner, never the one declared in the message body
    const realPeer = allPeers[peer_id];
    if (!peer_id || !realPeer?.peer_name) return;

    // sanitize all params
    const msgFrom = filterXSS(realPeer.peer_name);
    const msgFromAvatar = filterXSS(realPeer.peer_avatar || dataMessage.fromAvatar);
    const msgFromId = peer_id;
    const msgTo = filterXSS(dataMessage.to);
    const msg = filterXSS(dataMessage.msg);
    const msgPrivate = filterXSS(dataMessage.privateMsg);
    const msgId = filterXSS(dataMessage.msg_id || '');

    // private message but not for me return
    if (msgPrivate && msgTo != myPeerName) return;

    console.log('handleDataChannelChat', dataMessage);

    // chat message for me also
    if (!isChatRoomVisible && showChatOnMessage) {
        showChatRoomDraggable();
        chatRoomBtn.className = className.chatOff;
    }
    // show message from
    if (!showChatOnMessage) {
        userLog('toast', `New message from: ${msgFrom}`);
    }

    if (msgPrivate) {
        if (!isConversationCurrentlyVisible('private', msgFrom, msgFromId)) {
            addUnreadMessage('private', msgFromId);

            if (isChatRoomVisible && isChatPinned) {
                openPinnedParticipantsSidebar();
            }
        }
    } else if (!isConversationCurrentlyVisible('public')) {
        addUnreadMessage('public');
    }

    setPeerChatAvatarImgName('left', msgFrom, msgFromAvatar);
    appendMessage(msgFrom, leftChatAvatar, 'left', msg, msgPrivate, msgId, msgFrom, peer_id || msgFromId);
    speechInMessages ? speechMessage(true, msgFrom, msg) : playSound('chatMessage');

    // Screen reader announcement for incoming chat message
    if (!speechInMessages) {
        screenReaderAccessibility.announceMessage(`New message from ${msgFrom}`);
    }
}

/**
 * Clean input txt message
 */
function cleanMessageInput() {
    msgerInput.value = '';
    checkLineBreaks();
}

/**
 * Create a unique message id used by chat reactions.
 * @returns {string}
 */
function createChatMessageId() {
    return `m-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Ensure a safe, non-empty message id.
 * @param {string|null} msgId
 * @returns {string}
 */
function normalizeChatMessageId(msgId) {
    const raw = String(msgId || '').trim();
    const safe = raw.replace(/[^a-zA-Z0-9:_-]/g, '');
    return safe || createChatMessageId();
}

/**
 * Find rendered chat message element by message id.
 * @param {string} msgId
 * @returns {HTMLElement|null}
 */
function getChatMessageElement(msgId) {
    const normalizedId = normalizeChatMessageId(msgId);
    return msgerChat?.querySelector(`.msg[data-msg-id="${normalizedId}"]`) || null;
}

/**
 * Toggle emoji reaction picker for a message bubble.
 * @param {string} msgId
 * @param {HTMLElement|null} triggerElement
 */
function toggleReactionPicker(msgId, triggerElement = null) {
    const messageElement = getChatMessageElement(msgId);
    if (!messageElement) return;

    const footer = messageElement.querySelector('.msg-footer');
    if (!footer) return;

    const existingPicker = footer.querySelector('.reaction-picker');
    if (existingPicker) {
        existingPicker.remove();
        triggerElement?.blur();
        return;
    }

    // Close any other open pickers
    msgerChat.querySelectorAll('.reaction-picker').forEach((picker) => picker.remove());

    const picker = document.createElement('div');
    picker.className = 'reaction-picker';
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', 'Reaction emoji picker');

    const buttons = [];

    CHAT_REACTION_EMOJIS.forEach((emoji, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'reaction-emoji-btn';
        button.textContent = emoji;
        button.setAttribute('data-emoji', emoji);
        button.setAttribute('aria-label', `React with ${emoji}`);
        button.onclick = (e) => sendChatReaction(msgId, emoji, e);

        button.onkeydown = (e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                buttons[(index + 1) % buttons.length]?.focus();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                picker.remove();
                triggerElement?.focus();
            }
        };

        buttons.push(button);
        picker.appendChild(button);
    });

    footer.appendChild(picker);

    // Focus first button
    setTimeout(() => picker.querySelector('.reaction-emoji-btn')?.focus(), 0);
}

/**
 * Send reaction to peers and update local bubble.
 * @param {string} msgId
 * @param {string} emoji
 * @param {Event} event
 */
function sendChatReaction(msgId, emoji, event) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    const normalizedMsgId = normalizeChatMessageId(msgId);
    if (!normalizedMsgId || !emoji) return;

    const messageElement = getChatMessageElement(normalizedMsgId);
    if (!messageElement) return;

    const currentBadge = messageElement.querySelector(`.reaction-badge[data-emoji="${emoji}"]`);
    const currentPeers = currentBadge?.dataset.peers
        ? currentBadge.dataset.peers
              .split(',')
              .map((peer) => peer.trim())
              .filter(Boolean)
        : [];
    const action = currentPeers.includes(myPeerName) ? 'remove' : 'add';

    applyReactionToElement(messageElement, emoji, myPeerName, action);

    sendToDataChannel({
        type: 'chatReaction',
        msg_id: normalizedMsgId,
        emoji: emoji,
        peer_name: myPeerName,
        fromId: myPeerId,
        action: action,
    });

    msgerChat.querySelectorAll('.reaction-picker').forEach((picker) => picker.remove());
}

/**
 * Handle incoming data channel chat reactions.
 * @param {object} dataMessage
 */
function handleDataChannelChatReaction(dataMessage, peer_id = '') {
    if (!dataMessage) return;

    // The reactor identity is the data channel owner, never the one declared in the message body
    const realName = allPeers[peer_id]?.peer_name;
    if (!realName) return;

    handleChatReaction({ ...dataMessage, peer_name: realName, fromId: peer_id });
}

/**
 * Apply reaction updates to a message element with smart badge display.
 * @param {HTMLElement} messageElement
 * @param {string} emoji
 * @param {string} peerName
 * @param {string} action
 */
function applyReactionToElement(messageElement, emoji, peerName, action = 'add') {
    if (!messageElement || !emoji || !peerName) return;

    const footer = messageElement.querySelector('.msg-footer');
    if (!footer) return;

    let reactionsContainer = footer.querySelector('.message-reactions');
    if (!reactionsContainer && action === 'add') {
        reactionsContainer = document.createElement('div');
        reactionsContainer.className = 'message-reactions';
        footer.appendChild(reactionsContainer);
    }

    if (!reactionsContainer) return;

    let badge = reactionsContainer.querySelector(`.reaction-badge[data-emoji="${emoji}"]`);
    let peers = badge?.dataset.peers
        ? badge.dataset.peers
              .split(',')
              .map((peer) => peer.trim())
              .filter(Boolean)
        : [];

    if (action === 'remove') {
        peers = peers.filter((peer) => peer !== peerName);
    } else if (!peers.includes(peerName)) {
        peers.push(peerName);
    }

    if (peers.length === 0) {
        if (badge) badge.remove();
        if (!reactionsContainer.querySelector('.reaction-badge')) reactionsContainer.remove();
        return;
    }

    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'reaction-badge';
        badge.dataset.emoji = emoji;
        const msgId = messageElement.dataset.msgId || '';
        badge.dataset.msgId = msgId;
        badge.onclick = (event) => sendChatReaction(msgId, emoji, event);
        reactionsContainer.appendChild(badge);
    }

    badge.dataset.peers = peers.join(', ');
    badge.textContent = `${emoji} ${peers.length}`;
    badge.classList.toggle('my-reaction', peers.includes(myPeerName));
}

/**
 * Paste from clipboard to input txt message
 */
function pasteToMessageInput() {
    navigator.clipboard
        .readText()
        .then((text) => {
            msgerInput.value += text;
            isChatPasteTxt = true;
            checkLineBreaks();
        })
        .catch((err) => {
            console.error('Failed to read clipboard contents: ', err);
        });
}

/**
 * Handle text transcript getting from peers
 * @param {object} config data
 */
function handleDataChannelSpeechTranscript(config, peer_id = '') {
    // The speaker identity is the data channel owner, never the one declared in the message body
    const realPeer = allPeers[peer_id];
    if (!config || !realPeer?.peer_name) return;

    handleSpeechTranscript({
        ...config,
        peer_id,
        peer_name: realPeer.peer_name,
        peer_avatar: realPeer.peer_avatar || config.peer_avatar,
    });
}

/**
 * Handle text transcript getting from peers
 * @param {object} config data
 */
function handleSpeechTranscript(config) {
    if (!config) return;
    console.log('Handle speech transcript', config);

    config.text_data = filterXSS(config.text_data);
    config.peer_name = filterXSS(config.peer_name);
    config.peer_avatar = filterXSS(config.peer_avatar);

    const { peer_name, peer_avatar, text_data } = config;

    // Optional detected/source language (present for Whisper transcripts).
    const language = config.language ? filterXSS(String(config.language)) : '';

    const time_stamp = getFormatDate(new Date());

    const avatar_image =
        peer_avatar && isValidAvatarURL(peer_avatar)
            ? peer_avatar
            : isValidEmail(peer_name)
              ? genGravatar(peer_name)
              : genAvatarSvg(peer_name, 32);

    if (!isCaptionBoxVisible && transcriptShowOnMsg) showCaptionDraggable();

    // avatar_image is a user-controlled URL; do NOT interpolate it into
    // insertAdjacentHTML — filterXSS encodes " to &quot; which the HTML
    // parser decodes back to " in attribute context (double-decode XSS).
    // Use a temporary id and setAttribute instead.
    const captionAvatarTmpId = `capt-av-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const msgHTML = renderRoomTemplate('tpl-caption-message', {
        text: {
            captionInfoText: language ? `${peer_name} (${language}) : ${time_stamp}` : `${peer_name} : ${time_stamp}`,
            captionText: text_data,
        },
        attrs: {
            captionAvatarTmpId,
        },
    });
    captionChat.insertAdjacentHTML('beforeend', msgHTML);
    const captionAvatarEl = document.getElementById(captionAvatarTmpId);
    if (captionAvatarEl) {
        captionAvatarEl.setAttribute('src', avatar_image);
        captionAvatarEl.removeAttribute('id');
    }
    captionChat.scrollTop += 500;
    transcripts.push({
        time: time_stamp,
        name: peer_name,
        caption: text_data,
    });

    showCaptionEmptyNoticeIfNoCaptions();
    playSound('speech');
}

/**
 * Hide empty caption notice
 */
function showCaptionEmptyNoticeIfNoCaptions() {
    const captions = captionChat.querySelectorAll('.msg');
    captions.length === 0 ? captionEmptyNotice.classList.remove('hidden') : captionEmptyNotice.classList.add('hidden');
}

/**
 * Escape Special Chars
 * @param {string} regex string to replace
 */
function escapeSpecialChars(regex) {
    return regex.replace(/([()[{*+.$^\\|?])/g, '\\$1');
}

/**
 * Append Message to msger chat room
 * @param {string} from peer name
 * @param {string} img images url
 * @param {string} side left/right
 * @param {string} msg message to append
 * @param {boolean} privateMsg if is private message
 * @param {string} msgId peer id
 * @param {string} to peer name
 * @param {string} fromId author peer id (set only for messages shared with peers)
 */
function appendMessage(from, img, side, msg, privateMsg, msgId = null, to = '', fromId = '') {
    const now = new Date();
    let time = getFormatDate(now);

    // sanitize all params
    const getFrom = filterXSS(from);
    const getTo = filterXSS(to);
    const getSide = filterXSS(side);
    // img is always internally computed (isValidAvatarURL / genAvatarSvg / genGravatar) and is
    // set via setAttribute — no XSS risk. filterXSS must NOT be applied here because it encodes
    // '<', '>' and '&' which breaks SVG data URIs produced by genAvatarSvg.
    const getImg =
        getFrom === CHAT_GPT_NAME && getSide === 'left'
            ? images.chatgpt
            : isValidAvatarURL(img) || (typeof img === 'string' && img.startsWith('data:image/'))
              ? img
              : '';
    const getMsg = filterXSS(msg);
    const getPrivateMsg = filterXSS(privateMsg);
    const normalizedMsgId = normalizeChatMessageId(msgId);
    const getFromId = filterXSS(fromId || '');

    // collect chat messages to save it later
    const conversationPeer = getPrivateMsg ? (getSide === 'left' ? getFrom : getTo) : '';
    chatMessages.push({
        time: time,
        from: getFrom,
        to: getTo,
        msg: getMsg,
        privateMsg: getPrivateMsg,
        conversationPeer: conversationPeer,
        msgId: normalizedMsgId,
    });

    // check if i receive a private message
    let msgBubble = getPrivateMsg ? 'private-msg-bubble' : 'msg-bubble';

    // getImg is a user-controlled URL; use a temporary id and setAttribute
    // after insertion to avoid double-decode XSS via insertAdjacentHTML.
    const msgAvatarTmpId = `msg-av-${chatMessagesId}`;
    let messageActionsHTML = `
                <button
                    id="msg-delete-${chatMessagesId}"
                    class="${className.trash}"
                    style="color:#fff; border:none; background:transparent;"
                    onclick="deleteMessage('msg-${chatMessagesId}')"
                ></button>`;
    // Image/GIF-only messages have no text to read or edit; Copy copies the image URL instead.
    const isImageOnly = !!getChatImageOnlyUrl(getMsg);
    if (!isImageOnly && isOwnSharedChatMessage(getFromId, normalizedMsgId)) {
        messageActionsHTML += `
                <button
                    id="msg-edit-${chatMessagesId}"
                    class="${className.edit}"
                    style="color:#fff; border:none; background:transparent;"
                    onclick="editMessage('msg-${chatMessagesId}')"
                ></button>`;
    }
    messageActionsHTML += `
                <button
                    id="msg-copy-${chatMessagesId}"
                    class="${className.copy}" 
                    style="color:#fff; border:none; background:transparent;"
                    onclick="copyToClipboard('message-${chatMessagesId}')"
                ></button>`;
    messageActionsHTML += `
                <button
                    id="msg-reaction-${chatMessagesId}"
                    class="reaction-toggle-btn"
                    style="color:#fff; border:none; background:transparent;"
                    onclick="toggleReactionPicker('${normalizedMsgId}', this)"
                >😊</button>`;
    if (isSpeechSynthesisSupported && !isImageOnly) {
        messageActionsHTML += `
                <button
                    id="msg-speech-${chatMessagesId}"
                    class="${className.speech}" 
                    style="color:#fff; border:none; background:transparent;"
                    onclick="speechElementText(false, '${escapeJsString(getFrom)}', 'message-${chatMessagesId}')"
                ></button>`;
    }

    const msgHTML = renderRoomTemplate('tpl-msger-chat-message', {
        text: {
            senderName: getFrom,
            messageTime: time,
        },
        html: {
            messageActions: messageActionsHTML,
        },
        attrs: {
            messageContainerId: `msg-${chatMessagesId}`,
            messageContainerClass: `msg ${getSide}-msg`,
            chatType: getPrivateMsg ? 'private' : 'public',
            chatPeer: conversationPeer,
            messageId: normalizedMsgId,
            messageFromId: getFromId || null,
            messageAvatarTmpId: msgAvatarTmpId,
            messageTs: now.getTime(),
            messageBubbleClass: msgBubble,
            messageTextId: `message-${chatMessagesId}`,
        },
    });

    msgerChat.insertAdjacentHTML('beforeend', msgHTML);
    const msgAvatarEl = document.getElementById(msgAvatarTmpId);
    if (msgAvatarEl) {
        msgAvatarEl.setAttribute('src', getImg);
        msgAvatarEl.removeAttribute('id');
    }

    const message = getId(`message-${chatMessagesId}`);
    if (message) {
        if (getFrom === 'ChatGPT') {
            // Stream the message for ChatGPT
            streamMessage(message, getMsg, 100);
        } else {
            // Process the message for other senders
            message.innerHTML = processMessage(getMsg);
            hljs.highlightAll();
        }
    }

    msgerChat.scrollTop += 500;
    filterMessagesByConversation();
    refreshMessageGrouping();
    if (!isMobileDevice) {
        setTippy(getId('msg-delete-' + chatMessagesId), 'Delete', 'top');
        setTippy(getId('msg-edit-' + chatMessagesId), 'Edit', 'top');
        setTippy(getId('msg-copy-' + chatMessagesId), 'Copy', 'top');
        setTippy(getId('msg-reaction-' + chatMessagesId), 'React', 'top');
        setTippy(getId('msg-speech-' + chatMessagesId), 'Speech', 'top');
    }
    chatMessagesId++;
    toggleMsgerEmptyNotice();
}

/**
 * Toggle empty chat notice
 */
function toggleMsgerEmptyNotice() {
    const messages = Array.from(msgerChat.querySelectorAll('.msg')).filter(
        (message) => message.style.display !== 'none'
    );
    messages.length === 0 ? msgerEmptyNotice.classList.remove('hidden') : msgerEmptyNotice.classList.add('hidden');
}

function refreshMessageGrouping() {
    const messages = Array.from(msgerChat.querySelectorAll('.msg')).filter(
        (message) => message.style.display !== 'none'
    );
    let previousKey = '';

    messages.forEach((message) => {
        const sender = message.dataset.sender || '';
        const chatType = message.dataset.chatType || 'public';
        const chatPeer = message.dataset.chatPeer || '';
        const side = message.classList.contains('right-msg') ? 'right' : 'left';
        const currentKey = `${side}:${sender}:${chatType}:${chatPeer}`;
        const isGrouped = currentKey === previousKey;

        message.classList.toggle('msg-grouped', isGrouped);
        previousKey = currentKey;
    });
}

function formatUnreadCount(count) {
    return count > 99 ? '99+' : String(count);
}

function updateUnreadBadge(element, count) {
    if (!element) return;
    element.textContent = formatUnreadCount(count);
    element.classList.toggle('hidden', count <= 0);
}

function refreshUnreadBadges() {
    updateUnreadBadge(msgerRoomChatBadge, unreadMessages.public);

    msgerCPList.querySelectorAll('.msger-chat-item').forEach((item) => {
        const peerId = item.dataset.peerId;
        if (!peerId) return;
        const badge = getId(peerId + '_pMsgBadge');
        updateUnreadBadge(badge, unreadMessages.private[peerId] || 0);
    });
}

function clearUnreadMessages(type = 'public', peerId = '') {
    if (type === 'private' && peerId) {
        unreadMessages.private[peerId] = 0;
    } else {
        unreadMessages.public = 0;
    }
    refreshUnreadBadges();
}

function addUnreadMessage(type = 'public', peerId = '') {
    if (type === 'private' && peerId) {
        unreadMessages.private[peerId] = (unreadMessages.private[peerId] || 0) + 1;
    } else {
        unreadMessages.public += 1;
    }
    refreshUnreadBadges();
}

function isConversationCurrentlyVisible(type = 'public', peerName = '', peerId = '') {
    if (!isChatRoomVisible) return false;
    if (type === 'private') {
        return (
            activeConversation.type === 'private' &&
            ((peerId && activeConversation.peerId === peerId) ||
                (peerName && activeConversation.peerName.toLowerCase() === peerName.toLowerCase()))
        );
    }
    return activeConversation.type === 'public';
}

function getConversationMeta() {
    if (activeConversation.type === 'private' && activeConversation.peerId === CHAT_GPT_PEER_ID) {
        return {
            label: 'AI assistant',
            title: CHAT_GPT_NAME,
            meta: `Direct messages with ${CHAT_GPT_NAME}.`,
            placeholder: `Ask ${CHAT_GPT_NAME}...`,
        };
    }

    if (activeConversation.type === 'private' && activeConversation.peerName) {
        return {
            label: 'Private chat',
            title: activeConversation.peerName,
            meta: `Direct messages with ${activeConversation.peerName}.`,
            placeholder: `Message ${activeConversation.peerName}...`,
        };
    }

    return {
        label: 'Current view',
        title: 'All messages',
        meta: 'Public messages appear here.',
        placeholder: 'Write a message...',
    };
}

function updateConversationUi() {
    const conversation = getConversationMeta();

    if (msgerConversationLabel) msgerConversationLabel.textContent = conversation.label;
    if (msgerConversationTitle) msgerConversationTitle.textContent = conversation.title;
    if (msgerConversationMeta) msgerConversationMeta.textContent = conversation.meta;
    if (msgerInput) msgerInput.placeholder = conversation.placeholder;

    if (msgerRoomChatItem) {
        msgerRoomChatItem.classList.toggle('active', activeConversation.type === 'public');
    }

    msgerCPList.querySelectorAll('.msger-chat-item').forEach((item) => {
        const isActive =
            activeConversation.type === 'private' &&
            item.value &&
            item.value.toLowerCase() === activeConversation.peerName.toLowerCase();
        item.classList.toggle('active', isActive);
    });
}

function filterMessagesByConversation() {
    const conversationPeer = activeConversation.peerName.toLowerCase();

    msgerChat.querySelectorAll('.msg').forEach((message) => {
        const chatType = message.dataset.chatType || 'public';
        const chatPeer = (message.dataset.chatPeer || '').toLowerCase();
        const shouldShow =
            activeConversation.type === 'private'
                ? chatType === 'private' && chatPeer === conversationPeer
                : chatType === 'public';

        elemDisplay(message, shouldShow, 'flex');
    });

    refreshMessageGrouping();
    toggleMsgerEmptyNotice();
    msgerChat.scrollTop = msgerChat.scrollHeight;
}

function setActiveConversation(type = 'public', peerName = '', peerId = '') {
    activeConversation = {
        type,
        peerName: filterXSS(peerName || ''),
        peerId: peerId || '',
    };

    if (type === 'private' && peerId) {
        clearUnreadMessages('private', peerId);
    } else {
        clearUnreadMessages('public');
    }

    updateConversationUi();
    filterMessagesByConversation();
}

function isChatGPTConversationActive() {
    return activeConversation.type === 'private' && activeConversation.peerId === CHAT_GPT_PEER_ID;
}

function resolvePeerNameById(peerId = '') {
    if (!peerId) return '';
    if (peerId === CHAT_GPT_PEER_ID) return CHAT_GPT_NAME;

    const privateChatButton = getId(peerId + '_pMsgBtn');
    const privatePeerName = privateChatButton?.dataset?.value || privateChatButton?.getAttribute('data-value');
    if (privatePeerName) {
        return privatePeerName;
    }

    return allPeers[peerId]?.peer_name || '';
}

function getConversationShareTarget(actionLabel = 'this item') {
    if (activeConversation.type !== 'private') {
        return {
            broadcast: true,
            peerId: myPeerId,
            videoPeerId: null,
            peerName: '',
        };
    }

    if (!activeConversation.peerId || activeConversation.peerId === CHAT_GPT_PEER_ID) {
        userLog('info', `Switch to a participant chat to share ${actionLabel}`);
        return null;
    }

    return {
        broadcast: false,
        peerId: activeConversation.peerId,
        videoPeerId: activeConversation.peerId,
        peerName: activeConversation.peerName || resolvePeerNameById(activeConversation.peerId),
    };
}

function ensureChatGPTConversationEntry() {
    if (!msgerCPList || !buttons.chat.showChatGPTBtn || getId(CHAT_GPT_PEER_ID + '_pMsgDiv')) {
        return;
    }

    const chatGPTEntry = renderRoomTemplate('tpl-chatgpt-participant-entry', {
        text: {
            participantName: CHAT_GPT_NAME,
            participantSubtitle: 'Ask anything',
        },
        attrs: {
            participantName: CHAT_GPT_NAME,
            entryId: `${CHAT_GPT_PEER_ID}_pMsgDiv`,
            entryPeerName: CHAT_GPT_NAME.toLowerCase(),
            buttonId: `${CHAT_GPT_PEER_ID}_pMsgBtn`,
            participantPeerId: CHAT_GPT_PEER_ID,
            avatarId: `${CHAT_GPT_PEER_ID}_pMsgAvatar`,
            avatarSrc: images.chatgpt,
            badgeId: `${CHAT_GPT_PEER_ID}_pMsgBadge`,
        },
    });

    msgerCPList.insertAdjacentHTML('afterbegin', chatGPTEntry);

    const msgerPrivateBtn = getId(CHAT_GPT_PEER_ID + '_pMsgBtn');

    addMsgerPrivateBtn(msgerPrivateBtn, null, null, null, null, null, null, null, null, myPeerId, CHAT_GPT_PEER_ID);

    toggleMsgerParticipantsEmptyNotice();
    refreshUnreadBadges();
    updateConversationUi();
}

/**
 * Toggle empty participants notice
 */
function toggleMsgerParticipantsEmptyNotice() {
    const privateChats = msgerCPList.querySelectorAll('.msger-private-chat-entry');
    const hasPrivateChats = privateChats.length !== 0;
    const isMobileParticipantsView = msgerCPList.parentElement === msgerCPChat;

    msgerEmptyParticipantsNotice?.classList.toggle('hidden', hasPrivateChats || !isMobileParticipantsView);
    msgerPrivateChatsEmpty?.classList.toggle('hidden', hasPrivateChats || isMobileParticipantsView);
    elemDisplay(msgerCPList, hasPrivateChats, 'flex');
    elemDisplay(msgerParticipantsList, false);
}

/**
 * Escape a value for safe embedding inside a single-quoted JavaScript string
 * literal that lives in an HTML attribute (e.g. an inline onclick handler).
 *
 * filterXSS() / DOMPurify do NOT encode characters that break out of a JS
 * string context (single-quote, backslash, newline). Embedding user-controlled
 * data such as a peer name directly in an inline handler without this escape
 * allows a stored XSS where a crafted name like `X', alert(1), '` would close
 * the string argument and inject an arbitrary JS expression as a new argument.
 *
 * Quotes are emitted as \x27 / \x22 (not \' / \"): the HTML parser ignores backslashes,
 * so a \" would still close a double-quoted attribute and allow attribute injection.
 *
 * @param {*} value
 * @returns {string}
 */
function escapeJsString(value) {
    return String(value == null ? '' : value)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, '\\x27')
        .replace(/"/g, '\\x22')
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029')
        .replace(/</g, '\\x3C')
        .replace(/>/g, '\\x3E')
        .replace(/&/g, '\\x26');
}

/**
 * Process Messages
 * @param {string} message
 * @returns string message processed
 */
function processMessage(message) {
    const codeBlockRegex = /```([a-zA-Z0-9]+)?\n([\s\S]*?)```/g;
    let parts = [];
    let lastIndex = 0;

    message.replace(codeBlockRegex, (match, lang, code, offset) => {
        if (offset > lastIndex) {
            parts.push({ type: 'text', value: message.slice(lastIndex, offset) });
        }
        parts.push({ type: 'code', lang, value: code });
        lastIndex = offset + match.length;
    });

    if (lastIndex < message.length) {
        parts.push({ type: 'text', value: message.slice(lastIndex) });
    }

    return parts
        .map((part) => {
            if (part.type === 'text') {
                return part.value;
            } else if (part.type === 'code') {
                return `<pre><code class="language-${part.lang || ''}">${part.value}</code></pre>`;
            }
        })
        .join('');
}

/**
 * Stream message
 * @param {string} element
 * @param {string} message
 * @param {integer} speed
 */
function streamMessage(element, message, speed = 100) {
    const parts = processMessage(message);
    const words = parts.split(' ');

    let textBuffer = '';
    let wordIndex = 0;

    const interval = setInterval(() => {
        if (wordIndex < words.length) {
            textBuffer += words[wordIndex] + ' ';
            element.innerHTML = textBuffer;
            wordIndex++;
        } else {
            clearInterval(interval);
            highlightCodeBlocks(element);
        }
    }, speed);

    function highlightCodeBlocks(element) {
        const codeBlocks = element.querySelectorAll('pre code');
        codeBlocks.forEach((block) => {
            hljs.highlightElement(block);
        });
    }
}

/**
 * Speech message
 * https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance
 *
 * @param {boolean} newMsg true/false
 * @param {string} from peer_name
 * @param {string} msg message
 */
function speechMessage(newMsg = true, from, msg) {
    speak((newMsg ? 'New' : '') + ' message from:' + from + '. The message is:' + msg);
}

/**
 * Speak text locally with the outgoing mic silenced, so speakers never leak it (e.g. private messages) into the call
 * @param {string} text
 */
function speak(text) {
    const speech = new SpeechSynthesisUtterance(text);
    speech.rate = 0.9;
    speech.onend = speech.onerror = () => onSpeechDone(speech);
    // Strong reference: Chrome may garbage-collect queued utterances and never fire onend
    speechUtterances.add(speech);
    setMicSilenced(true);
    window.speechSynthesis.speak(speech);
}

function onSpeechDone(speech) {
    speechUtterances.delete(speech);
    if (!speechUtterances.size) setMicSilenced(false);
}

/**
 * Local only: peers see no mute state change, the sent track just carries silence
 * @param {boolean} silenced
 */
function setMicSilenced(silenced) {
    clearInterval(speechWatchdog);
    if (silenced) {
        // onend is unreliable on some browsers; don't leave the mic silenced once the queue is empty
        speechWatchdog = setInterval(() => {
            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) return;
            speechUtterances.clear();
            setMicSilenced(false);
        }, 1000);
    }
    const audioTrack = getAudioTrack(localAudioMediaStream);
    if (audioTrack) audioTrack.enabled = !silenced && myAudioStatus;
}

/**
 * Speech element text
 * @param {boolean} newMsg true/false
 * @param {string} from peer_name
 * @param {string} elemId
 */
function speechElementText(newMsg = true, from, elemId) {
    const element = getId(elemId);
    const text = element ? element.innerText.trim() : '';
    if (!text) return;
    speechMessage(newMsg, from, text);
}

/**
 * Delete message
 * @param {string} id msg id
 */
function deleteMessage(id) {
    const msgEl = getId(id);
    if (!msgEl) return;

    const msgId = msgEl.dataset.msgId || '';
    const fromId = msgEl.dataset.fromId || '';

    // Only the author can delete for everyone, and only messages actually shared with peers (not AI)
    const canDeleteForEveryone = isOwnSharedChatMessage(fromId, msgId);

    playSound('newMessage');
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Delete',
        text: 'Delete this message?',
        imageUrl: images.delete,
        showCancelButton: true,
        showDenyButton: canDeleteForEveryone,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive', denyButton: 'mirotalk-swal-destructive' },
        confirmButtonText: canDeleteForEveryone ? 'Delete for me' : 'Delete',
        denyButtonText: 'Delete for everyone',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            removeChatMessageElement(msgEl);
            playSound('delete');
        } else if (result.isDenied && canDeleteForEveryone) {
            sendToDataChannel({
                type: 'chatDelete',
                msg_id: msgId,
                fromId: myPeerId,
            });
            removeChatMessageElement(msgEl);
            playSound('delete');
        }
    });
}

/**
 * Remove a chat message element and its collected entry
 * @param {HTMLElement} msgEl
 */
function removeChatMessageElement(msgEl) {
    if (!msgEl) return;
    const msgId = msgEl.dataset.msgId || '';
    msgEl.remove();
    if (msgId) {
        chatMessages = chatMessages.filter((m) => m.msgId !== msgId);
        chatMessageRaw.delete(msgId);
    }
    refreshMessageGrouping();
    toggleMsgerEmptyNotice();
}

/**
 * Handle incoming "delete for everyone" chat requests
 * @param {object} dataMessage
 * @param {string} peer_id sender peer id (data channel owner)
 */
function handleDataChannelChatDelete(dataMessage, peer_id) {
    if (!dataMessage || typeof dataMessage.msg_id !== 'string' || !peer_id) return;

    const msgId = dataMessage.msg_id.trim().replace(/[^a-zA-Z0-9:_-]/g, '');
    if (!msgId || msgId.length > 256) return;

    const msgEls = msgerChat?.querySelectorAll(`.msg[data-msg-id="${msgId}"]`) || [];
    msgEls.forEach((msgEl) => {
        // Only remove messages actually authored by the requesting peer
        if (msgEl.dataset.fromId !== peer_id) return;

        const isPrivate = msgEl.dataset.chatType === 'private';
        const chatPeer = msgEl.dataset.chatPeer || '';

        removeChatMessageElement(msgEl);

        if (isPrivate) {
            if (!isConversationCurrentlyVisible('private', chatPeer, peer_id) && unreadMessages.private[peer_id] > 0) {
                unreadMessages.private[peer_id]--;
                refreshUnreadBadges();
            }
        } else if (!isConversationCurrentlyVisible('public') && unreadMessages.public > 0) {
            unreadMessages.public--;
            refreshUnreadBadges();
        }
    });
}

/**
 * Own messages shared with peers (public or private, not AI) can be edited/deleted for everyone
 * @param {string} fromId author peer id
 * @param {string} msgId message id
 * @returns {boolean}
 */
function isOwnSharedChatMessage(fromId, msgId) {
    return !!msgId && !!myPeerId && fromId === myPeerId;
}

/**
 * Edit own message for everyone
 * @param {string} id msg element id
 */
function editMessage(id) {
    const msgEl = getId(id);
    if (!msgEl) return;

    const msgId = msgEl.dataset.msgId || '';
    const fromId = msgEl.dataset.fromId || '';

    if (!isOwnSharedChatMessage(fromId, msgId)) return;

    const textEl = msgEl.querySelector('.msg-text > span[id^="message-"]');
    const currentText = chatMessageRaw.get(msgId) ?? (textEl ? textEl.innerText : '');

    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Edit message',
        input: 'textarea',
        inputValue: currentText,
        showCancelButton: true,
        confirmButtonText: 'Save',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        preConfirm: (value) => {
            const text = (value || '').trim();
            if (!text) {
                Swal.showValidationMessage(
                    window.i18n?.t('The message cannot be empty', 'dialogs') || 'The message cannot be empty'
                );
                return false;
            }
            return text;
        },
    }).then((result) => {
        if (!result.isConfirmed || !msgEl.isConnected) return;

        const newText = filterXSS(result.value);
        if (newText === currentText) return;

        const msg = checkMsg(newText);
        if (!msg) return;

        sendToDataChannel({
            type: 'chatEdit',
            msg_id: msgId,
            fromId: myPeerId,
            msg: msg,
        });
        chatMessageRaw.set(msgId, newText);
        applyChatMessageEdit(msgEl, msg);
    });
}

/**
 * Replace the rendered text of a chat message and mark it as edited
 * @param {HTMLElement} msgEl
 * @param {string} msg new message
 */
function applyChatMessageEdit(msgEl, msg) {
    const textEl = msgEl.querySelector('.msg-text > span[id^="message-"]');
    if (!textEl) return;

    const getMsg = filterXSS(msg);
    textEl.innerHTML = processMessage(getMsg);
    hljs.highlightAll();

    // An edit can turn text into an image URL (or back): keep Speech in sync with the content.
    const speechBtn = msgEl.querySelector('button[id^="msg-speech-"]');
    if (speechBtn) speechBtn.style.display = getChatImageOnlyUrl(textEl) ? 'none' : '';

    const msgId = msgEl.dataset.msgId || '';
    const entry = msgId ? chatMessages.find((m) => m.msgId === msgId) : null;
    if (entry) {
        entry.msg = getMsg;
        entry.edited = true;
    }

    markChatMessageEdited(msgEl);
}

/**
 * Add (or refresh) the "edited" badge next to the message time
 * @param {HTMLElement} msgEl
 */
function markChatMessageEdited(msgEl) {
    const timeEl = msgEl.querySelector('.msg-info-time');
    if (!timeEl) return;
    const label = window.i18n?.t('edited', 'labels') || 'edited';
    let badge = timeEl.querySelector('.msg-edited-badge');
    if (!badge) {
        badge = document.createElement('span');
        badge.className = 'msg-edited-badge';
        badge.textContent = label;
        timeEl.appendChild(badge);
    }
    badge.title = `${label} ${getFormatDate(new Date())}`;
}

/**
 * Handle incoming "edit for everyone" chat requests
 * @param {object} dataMessage
 * @param {string} peer_id sender peer id (data channel owner)
 */
function handleDataChannelChatEdit(dataMessage, peer_id) {
    if (!dataMessage || typeof dataMessage.msg_id !== 'string' || typeof dataMessage.msg !== 'string' || !peer_id) {
        return;
    }

    const msgId = dataMessage.msg_id.trim().replace(/[^a-zA-Z0-9:_-]/g, '');
    if (!msgId || msgId.length > 256) return;
    if (!dataMessage.msg.trim() || dataMessage.msg.length > 100000) return;

    const msgEls = msgerChat?.querySelectorAll(`.msg[data-msg-id="${msgId}"]`) || [];
    msgEls.forEach((msgEl) => {
        // Only edit messages actually authored by the requesting peer
        if (msgEl.dataset.fromId !== peer_id) return;
        applyChatMessageEdit(msgEl, dataMessage.msg);
    });
}

/**
 * Copy the element innerText (or the image URL for image/GIF messages) on clipboard
 * @param {string} id
 */
function copyToClipboard(id) {
    const el = getId(id);
    if (!el) return;
    const text = getChatImageOnlyUrl(el) || el.innerText;
    copyTextToClipboard(text).then((copied) =>
        copied
            ? msgPopup('success', 'Message copied!', 'top-end', 1000)
            : msgPopup('error', 'Unable to copy to clipboard', 'top-end', 6000)
    );
}

/**
 * Get the image URL when a chat message is just an image/GIF
 * @param {string|Node} source message HTML string or rendered element
 * @returns {string} image URL, or '' if the message has text or no single image
 */
function getChatImageOnlyUrl(source) {
    let root = source;
    if (typeof source === 'string') {
        // <template> content is inert, so images are not fetched while inspecting.
        root = document.createElement('template');
        root.innerHTML = source;
        root = root.content;
    }
    if (!root || (root.textContent || '').trim()) return '';
    const images = root.querySelectorAll('img');
    if (images.length !== 1) return '';
    const src = images[0].getAttribute('src') || '';
    return isValidHttpURL(src) ? src : '';
}

function closeAllMsgerParticipantDropdownMenus() {
    document
        .querySelectorAll('.msger-private-chat-entry .dropdown-menu-custom-list, .dropdown-menu-custom-list.floating')
        .forEach((menu) => {
            const placeholder = menu._msgerDropdownPlaceholder;
            if (placeholder?.parentNode) {
                placeholder.parentNode.insertBefore(menu, placeholder);
                placeholder.remove();
                menu._msgerDropdownPlaceholder = null;
            }
            menu.classList.remove('show', 'floating');
            menu.style.left = '';
            menu.style.top = '';
            menu.style.visibility = '';
            const toggle = menu._msgerDropdownToggle || menu.parentElement?.querySelector('.dropdown-toggle');
            toggle?.setAttribute('aria-expanded', 'false');
        });
    activeMsgerParticipantDropdown = null;
}

function positionMsgerParticipantDropdownMenu(toggleEl, menuEl) {
    if (!toggleEl || !menuEl) return;

    const gap = 8;
    const viewportPadding = 12;

    if (!menuEl._msgerDropdownPlaceholder && menuEl.parentNode) {
        const placeholder = document.createElement('span');
        placeholder.style.display = 'none';
        menuEl.parentNode.insertBefore(placeholder, menuEl);
        menuEl._msgerDropdownPlaceholder = placeholder;
    }

    menuEl._msgerDropdownToggle = toggleEl;
    document.body.appendChild(menuEl);

    menuEl.classList.add('show', 'floating');
    menuEl.style.visibility = 'hidden';
    menuEl.style.left = '0px';
    menuEl.style.top = '0px';
    menuEl.style.maxHeight = `${Math.max(260, window.innerHeight - viewportPadding * 2)}px`;

    const toggleRect = toggleEl.getBoundingClientRect();
    const menuWidth = Math.max(menuEl.offsetWidth, 220);
    const menuHeight = menuEl.offsetHeight;

    const maxLeft = window.innerWidth - menuWidth - viewportPadding;
    const preferredLeft = toggleRect.right - menuWidth;
    const left = Math.max(viewportPadding, Math.min(preferredLeft, maxLeft));

    const fitsBelow = toggleRect.bottom + gap + menuHeight <= window.innerHeight - viewportPadding;
    const top = fitsBelow ? toggleRect.bottom + gap : Math.max(viewportPadding, toggleRect.top - menuHeight - gap);

    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
    menuEl.style.visibility = '';
}

function supportsHoverPointer() {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function openMsgerParticipantDropdownMenu(toggleEl, menuEl) {
    if (!toggleEl || !menuEl) return;

    if (activeMsgerParticipantDropdown?.menuEl === menuEl) {
        return;
    }

    closeAllMsgerParticipantDropdownMenus();
    positionMsgerParticipantDropdownMenu(toggleEl, menuEl);
    toggleEl.setAttribute('aria-expanded', 'true');
    activeMsgerParticipantDropdown = { toggleEl, menuEl };
}

function toggleMsgerParticipantDropdownMenu(toggleEl, menuEl) {
    if (!toggleEl || !menuEl) return;

    const isOpen = menuEl.classList.contains('show');
    closeAllMsgerParticipantDropdownMenus();

    if (isOpen) return;

    openMsgerParticipantDropdownMenu(toggleEl, menuEl);
}

function handleMsgerParticipantDropdownDocumentClick(event) {
    if (!activeMsgerParticipantDropdown) return;

    const { toggleEl, menuEl } = activeMsgerParticipantDropdown;
    if (toggleEl?.contains(event.target) || menuEl?.contains(event.target)) {
        return;
    }

    closeAllMsgerParticipantDropdownMenus();
}

function getMsgerParticipantDropdownActionMarkup(buttonId, iconClass, label, variant = 'default') {
    const actionClass =
        variant === 'danger'
            ? 'dropdown-item app-dropdown-action msger-participant-action msger-participant-action-danger'
            : 'dropdown-item app-dropdown-action msger-participant-action';

    return `
        <li>
            <button id="${buttonId}" class="${actionClass}">
                <span class="msger-participant-action-icon"><i class="${iconClass}"></i></span>
                <span class="msger-participant-action-label">${label}</span>
            </button>
        </li>
    `;
}

function getMsgerParticipantDropdownDividerMarkup() {
    return `<li class="msger-dropdown-divider" aria-hidden="true"></li>`;
}

function getMsgerRoomActionsDropdownMarkup(idSuffix = '') {
    return `
        ${getMsgerParticipantDropdownActionMarkup(`captionEveryoneBtn${idSuffix}`, 'fas fa-play', 'Start captions')}
        ${getMsgerParticipantDropdownActionMarkup(`captionEveryoneStopBtn${idSuffix}`, 'fas fa-stop', 'Stop captions')}
        ${getMsgerParticipantDropdownActionMarkup(`noiseSuppressionOnEveryoneBtn${idSuffix}`, 'fas fa-wave-square', 'Enable noise suppression')}
        ${getMsgerParticipantDropdownActionMarkup(`noiseSuppressionOffEveryoneBtn${idSuffix}`, 'fas fa-volume-xmark', 'Disable noise suppression')}
        ${getMsgerParticipantDropdownDividerMarkup()}
        ${getMsgerParticipantDropdownActionMarkup(`muteEveryoneBtn${idSuffix}`, 'fas fa-microphone', 'Mute everyone', 'danger')}
        ${getMsgerParticipantDropdownActionMarkup(`hideEveryoneBtn${idSuffix}`, 'fas fa-video', 'Hide everyone', 'danger')}
        ${getMsgerParticipantDropdownActionMarkup(`stopScreenEveryoneBtn${idSuffix}`, 'fas fa-desktop', 'Stop screen everyone', 'danger')}
        ${getMsgerParticipantDropdownActionMarkup(`ejectEveryoneBtn${idSuffix}`, 'fas fa-right-from-bracket', 'Eject everyone', 'danger')}
    `;
}

function renderMsgerRoomActionsDropdown(dropdownContent, idSuffix = '') {
    if (!dropdownContent) return;
    dropdownContent.innerHTML = getMsgerRoomActionsDropdownMarkup(idSuffix);
}

/**
 * Add participants in the chat room lists
 * @param {object} peers all peers info connected to the same room
 */
async function msgerAddPeers(peers) {
    // console.log("peers", peers);

    // Check if I am a presenter
    const peer_presenter = peers[myPeerId] && peers[myPeerId]['peer_presenter'];

    // add all current Participants
    for (const peer_id in peers) {
        const peer_name = peers[peer_id]['peer_name'];
        const peer_avatar = peers[peer_id]['peer_avatar'];
        // bypass insert to myself in the list :)
        if (peer_id != myPeerId && peer_name) {
            const exsistMsgerPrivateDiv = getId(peer_id + '_pMsgDiv');
            // if there isn't add it....
            if (!exsistMsgerPrivateDiv) {
                const chatAvatar =
                    peer_avatar && isValidAvatarURL(peer_avatar)
                        ? peer_avatar
                        : isValidEmail(peer_name)
                          ? genGravatar(peer_name)
                          : genAvatarSvg(peer_name, 24);

                // Dropdown menu options based on isPresenter
                let dropdownOptions = '';

                if (peer_presenter) {
                    dropdownOptions = `
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pKickOut`, 'fas fa-user-slash', 'Eject participant', 'danger')}
                        ${isBanEnabled ? getMsgerParticipantDropdownActionMarkup(`${peer_id}_pBan`, 'fas fa-ban', 'Ban participant', 'danger') : ''}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pToggleAudio`, 'fas fa-microphone', 'Mute microphone', 'danger')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pToggleVideo`, 'fas fa-video', 'Stop video', 'danger')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pToggleScreen`, 'fas fa-desktop', 'Stop screen', 'danger')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pSelectFile`, 'fas fa-upload', 'Send file')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pSendVideoUrl`, 'fab fa-youtube', 'Share video or audio')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pRequestGeo`, 'fas fa-location-dot', 'Request geolocation')}
                    `;
                } else {
                    elemDisplay(msgerCPDropDownMenuBtn, false);
                    elemDisplay(msgerSidebarDropDownMenuBtn, false);
                    dropdownOptions = `
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pSelectFile`, 'fas fa-upload', 'Send file')}
                        ${getMsgerParticipantDropdownActionMarkup(`${peer_id}_pSendVideoUrl`, 'fab fa-youtube', 'Share video or audio')}
                    `;
                }

                const msgerPrivateDiv = renderRoomTemplate('tpl-msger-private-entry', {
                    text: {
                        participantName: peer_name,
                        participantSubtitle: 'Open private conversation',
                    },
                    html: {
                        dropdownOptions,
                    },
                    attrs: {
                        participantName: peer_name,
                        entryId: `${peer_id}_pMsgDiv`,
                        entryPeerName: peer_name.toLowerCase(),
                        buttonId: `${peer_id}_pMsgBtn`,
                        participantPeerId: peer_id,
                        avatarTmpId: `${peer_id}_pMsgAvatar`,
                        badgeId: `${peer_id}_pMsgBadge`,
                        dropdownMenuId: `${peer_id}_pDropdownMenu`,
                        dropdownToggleId: `${peer_id}_pDropdownToggle`,
                        dropdownListId: `${peer_id}_pDropdownMenuList`,
                    },
                });

                msgerCPList.insertAdjacentHTML('beforeend', msgerPrivateDiv);
                const participantAvatar = getId(`${peer_id}_pMsgAvatar`);
                if (participantAvatar) {
                    participantAvatar.setAttribute('src', chatAvatar);
                }
                msgerCPList.scrollTop += 500;

                const msgerPrivateBtn = getId(peer_id + '_pMsgBtn');
                setPresenterBadge(msgerPrivateBtn, peers[peer_id]['peer_presenter']);
                const msgerPrivateKickOutBtn = getId(peer_id + '_pKickOut');
                getId(peer_id + '_pBan')?.addEventListener('click', (e) => {
                    e.preventDefault();
                    kickOut(peer_id, true);
                });
                const msgerPrivateToggleAudioBtn = getId(peer_id + '_pToggleAudio');
                const msgerPrivateToggleVideoBtn = getId(peer_id + '_pToggleVideo');
                const msgerPrivateToggleScreenBtn = getId(peer_id + '_pToggleScreen');
                const msgerPrivateSelectFileBtn = getId(peer_id + '_pSelectFile');
                const msgerPrivateSendVideoUrlBtn = getId(peer_id + '_pSendVideoUrl');
                const msgerPrivateRequestGeoBtn = getId(peer_id + '_pRequestGeo');

                addMsgerPrivateBtn(
                    msgerPrivateBtn,
                    null,
                    msgerPrivateKickOutBtn,
                    msgerPrivateToggleAudioBtn,
                    msgerPrivateToggleVideoBtn,
                    msgerPrivateToggleScreenBtn,
                    msgerPrivateSelectFileBtn,
                    msgerPrivateSendVideoUrlBtn,
                    msgerPrivateRequestGeoBtn,
                    myPeerId,
                    peer_id
                );

                updateConversationUi();

                // Dropdown toggle logic
                const dropdownDiv = getId(peer_id + '_pMsgDiv').querySelector('.dropdown-menu-custom');
                const dropdownToggle = dropdownDiv.querySelector('.dropdown-toggle');
                const dropdownContent = dropdownDiv.querySelector('.dropdown-menu-custom-list');
                if (dropdownToggle && dropdownContent) {
                    let hideTimeoutId;

                    const showDropdown = () => {
                        if (!supportsHoverPointer()) return;
                        clearTimeout(hideTimeoutId);
                        openMsgerParticipantDropdownMenu(dropdownToggle, dropdownContent);
                    };

                    const hideDropdown = () => {
                        if (!supportsHoverPointer()) return;
                        hideTimeoutId = setTimeout(() => {
                            if (activeMsgerParticipantDropdown?.menuEl === dropdownContent) {
                                closeAllMsgerParticipantDropdownMenus();
                            }
                        }, 180);
                    };

                    dropdownToggle.addEventListener('click', function (e) {
                        e.preventDefault();
                        e.stopPropagation();
                        if (supportsHoverPointer()) return;
                        toggleMsgerParticipantDropdownMenu(dropdownToggle, dropdownContent);
                    });
                    dropdownToggle.addEventListener('mouseenter', showDropdown);
                    dropdownToggle.addEventListener('mouseleave', hideDropdown);
                    dropdownContent.addEventListener('mouseenter', () => clearTimeout(hideTimeoutId));
                    dropdownContent.addEventListener('mouseleave', hideDropdown);
                }

                refreshUnreadBadges();
            }
        }
    }
    toggleMsgerParticipantsEmptyNotice();
}

/**
 * Search peer by name in chat room lists to send the private messages
 */
function searchPeer() {
    const peerSearchValue = getId('searchPeerBarName').value.toLowerCase().trim();
    const privateEntries = msgerCPList.querySelectorAll('.msger-private-chat-entry');

    privateEntries.forEach((entry) => {
        const peerName = entry.dataset.peerName || '';
        elemDisplay(entry, peerName.includes(peerSearchValue), 'flex');
    });
}

/**
 * Remove participant from chat room lists
 * @param {string} peer_id socket.id
 */
function msgerRemovePeer(peer_id) {
    const msgerPrivateDiv = getId(peer_id + '_pMsgDiv');
    const isActiveConversation = activeConversation.type === 'private' && activeConversation.peerId === peer_id;
    if (msgerPrivateDiv) {
        let peerToRemove = msgerPrivateDiv.firstChild;
        while (peerToRemove) {
            msgerPrivateDiv.removeChild(peerToRemove);
            peerToRemove = msgerPrivateDiv.firstChild;
        }
        msgerPrivateDiv.remove();
    }
    delete unreadMessages.private[peer_id];
    refreshUnreadBadges();
    if (isActiveConversation) setActiveConversation('public');
    toggleMsgerParticipantsEmptyNotice();
}

/**
 * Setup msger buttons to send private messages
 * @param {object} msgerPrivateBtn chat private message send button
 * @param {object} msgerPrivateMsgInput chat private message text input
 * @param {string} peerId chat peer_id
 */
function addMsgerPrivateBtn(
    msgerPrivateBtn,
    msgerPrivateMsgInput,
    msgerPrivateKickOutBtn,
    msgerPrivateToggleAudioBtn,
    msgerPrivateToggleVideoBtn,
    msgerPrivateToggleScreenBtn,
    msgerPrivateSelectFileBtn,
    msgerPrivateSendVideoUrlBtn,
    msgerPrivateRequestGeoBtn,
    myPeerId,
    peerId
) {
    // Send private message button
    msgerPrivateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (e.target.closest('.dropdown-menu-custom')) return;
        if (msgerPrivateMsgInput) {
            sendPrivateMessage();
            return;
        }
        const selectedPeerId = msgerPrivateBtn.dataset.peerId || peerId;
        setActiveConversation('private', msgerPrivateBtn.dataset.value, selectedPeerId);
        msgerDraggable.classList.remove('msger-pinned-sidebar-open');
        if (shouldDockParticipantsPanel()) {
            msgerCPBtn.classList.remove('active');
            isParticipantsVisible = false;
        } else {
            syncParticipantsPanelVisibility(false);
        }
        msgerInput.focus();
    });

    // Enter key to send private message
    if (msgerPrivateMsgInput) {
        msgerPrivateMsgInput.addEventListener('keyup', (e) => {
            if (e.keyCode === 13) {
                e.preventDefault();
                sendPrivateMessage();
            }
        });

        msgerPrivateMsgInput.onpaste = () => {
            isChatPasteTxt = true;
        };
    }

    function sendPrivateMessage() {
        msgerPrivateMsgInput.value = filterXSS(msgerPrivateMsgInput.value.trim());
        const pMsg = checkMsg(msgerPrivateMsgInput.value);
        if (!pMsg) {
            msgerPrivateMsgInput.value = '';
            isChatPasteTxt = false;
            return;
        }
        // sanitization to prevent XSS
        msgerPrivateBtn.dataset.value = filterXSS(msgerPrivateBtn.dataset.value);
        myPeerName = filterXSS(myPeerName);

        if (isHtml(myPeerName) && isHtml(msgerPrivateBtn.dataset.value)) {
            msgerPrivateMsgInput.value = '';
            isChatPasteTxt = false;
            return;
        }

        const toPeerName = msgerPrivateBtn.dataset.value;
        const msgId = createChatMessageId();
        emitMsg(myPeerName, myPeerAvatar, toPeerName, pMsg, true, myPeerId, msgId);
        appendMessage(myPeerName, rightChatAvatar, 'right', pMsg, true, msgId, toPeerName, myPeerId);
        chatMessageRaw.set(msgId, msgerPrivateMsgInput.value);
        msgerPrivateMsgInput.value = '';
        if (!shouldDockParticipantsPanel()) {
            syncParticipantsPanelVisibility(false);
        }
    }

    // Dropdown actions
    if (msgerPrivateKickOutBtn) {
        msgerPrivateKickOutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            kickOut(peerId);
        });
    }
    if (msgerPrivateToggleAudioBtn) {
        msgerPrivateToggleAudioBtn.addEventListener('click', (e) => {
            e.preventDefault();
            disablePeer(peerId, 'audio');
        });
    }
    if (msgerPrivateToggleVideoBtn) {
        msgerPrivateToggleVideoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            disablePeer(peerId, 'video');
        });
    }
    if (msgerPrivateToggleScreenBtn) {
        msgerPrivateToggleScreenBtn.addEventListener('click', (e) => {
            e.preventDefault();
            disablePeer(peerId, 'screen');
        });
    }
    if (msgerPrivateSelectFileBtn) {
        msgerPrivateSelectFileBtn.addEventListener('click', (e) => {
            e.preventDefault();
            selectFileToShare(peerId);
        });
    }
    if (msgerPrivateSendVideoUrlBtn) {
        msgerPrivateSendVideoUrlBtn.addEventListener('click', (e) => {
            e.preventDefault();
            sendVideoUrl(peerId);
        });
    }
    if (msgerPrivateRequestGeoBtn) {
        msgerPrivateRequestGeoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            geo.askPeerGeoLocation(peerId);
        });
    }
}

/**
 * Check Message
 * @param {string} txt passed text
 * @returns {string} html format
 */
function checkMsg(txt) {
    const text = filterXSS(txt);
    if (text.trim().length == 0) return;
    if (isHtml(text)) return sanitizeHtml(text);
    if (isValidHttpURL(text)) {
        if (isImageURL(text)) return getImage(text);
        //if (isVideoTypeSupported(text)) return getIframe(text);
        return getLink(text);
    }
    if (isChatMarkdownOn) return marked.parse(text);
    if (isChatPasteTxt && getLineBreaks(text) > 1) {
        isChatPasteTxt = false;
        return getPre(text);
    }
    if (getLineBreaks(text) > 1) return getPre(text);
    console.log('CheckMsg', text);
    return text;
}

/**
 * Sanitize Html
 * @param {string} input code
 * @returns Html as string
 */
function sanitizeHtml(input) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
        '/': '&#x2F;',
    };
    return input.replace(/[&<>"'/]/g, (m) => map[m]);
}

/**
 * Check if string contain html
 * @param {string} str
 * @returns
 */
function isHtml(str) {
    let a = document.createElement('div');
    a.innerHTML = str;
    for (let c = a.childNodes, i = c.length; i--;) {
        if (c[i].nodeType == 1) return true;
    }
    return false;
}

/**
 * Check if valid URL
 * @param {string} str to check
 * @returns boolean true/false
 */
function isValidHttpURL(input) {
    try {
        new URL(input);
        return true;
    } catch (_) {
        return false;
    }
}

/**
 * Check if url passed is a image
 * @param {string} url to check
 * @returns {boolean} true/false
 */
function isImageURL(input) {
    if (!input || typeof input !== 'string') return false;
    // Data URLs can still be valid images for generic content handling.
    if (input.startsWith('data:image/')) return true;
    try {
        const url = new URL(input);
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff', '.svg'].some((ext) =>
            url.pathname.toLowerCase().endsWith(ext)
        );
    } catch (e) {
        return false;
    }
}

/**
 * Check if a URL is a valid HTTP/HTTPS avatar URL.
 * Unlike isImageURL, this does NOT require a file extension,
 * so it accepts dynamic avatar endpoints (e.g. GitHub, Gravatar, DiceBear).
 * @param {string} input
 * @returns {boolean}
 */
function isValidAvatarURL(input) {
    if (!input || typeof input !== 'string') return false;
    if (input.startsWith('data:')) return false;
    try {
        const url = new URL(input);
        return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Check if Image File
 * @return boolean
 */
function isImageFile(filename) {
    return /(\.jpg|\.jpeg|\.png|\.gif|\.webp|\.bmp|\.tiff|\.svg)$/i.test(filename);
}

/**
 * Get image
 * @param {string} text
 * @returns img
 */
function getImage(text) {
    const url = filterXSS(text);
    const div = document.createElement('div');
    const img = document.createElement('img');
    img.setAttribute('src', url);
    img.setAttribute('width', '200px');
    img.setAttribute('height', 'auto');
    div.appendChild(img);
    console.log('GetImg', div.firstChild.outerHTML);
    return div.firstChild.outerHTML;
}

/**
 * Get Link
 * @param {string} text
 * @returns a href
 */
function getLink(text) {
    const url = filterXSS(text);
    const a = document.createElement('a');
    const div = document.createElement('div');
    const linkText = document.createTextNode(url);
    a.setAttribute('href', url);
    a.setAttribute('target', '_blank');
    a.appendChild(linkText);
    div.appendChild(a);
    console.log('GetLink', div.firstChild.outerHTML);
    return div.firstChild.outerHTML;
}

/**
 * Get pre
 * @param {string} txt
 * @returns pre
 */
function getPre(txt) {
    const text = filterXSS(txt);
    const pre = document.createElement('pre');
    const div = document.createElement('div');
    pre.textContent = text;
    div.appendChild(pre);
    console.log('GetPre', div.firstChild.outerHTML);
    return div.firstChild.outerHTML;
}

/**
 * Get IFrame from URL
 * @param {string} text
 * @returns html iframe
 */
function getIframe(text) {
    const url = filterXSS(text);
    const iframe = document.createElement('iframe');
    const div = document.createElement('div');
    const is_youtube = getVideoType(url) == 'na' ? true : false;
    const video_audio_url = is_youtube ? getYoutubeEmbed(url) : url;
    iframe.setAttribute('title', 'Chat-IFrame');
    iframe.setAttribute('src', video_audio_url);
    iframe.setAttribute('width', 'auto');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute(
        'allow',
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
    );
    iframe.setAttribute('allowfullscreen', 'allowfullscreen');
    div.appendChild(iframe);
    console.log('GetIFrame', div.firstChild.outerHTML);
    return div.firstChild.outerHTML;
}

/**
 * Get text Line breaks
 * @param {string} text
 * @returns integer lines
 */
function getLineBreaks(text) {
    return (text.match(/\n/g) || []).length;
}

/**
 * Check chat input line breaks and value length
 */
function checkLineBreaks() {
    if (!msgerInput) return;

    msgerInput.style.height = 'auto';

    const minHeight = 52;
    const maxHeight = 160;
    const nextHeight = Math.min(Math.max(msgerInput.scrollHeight, minHeight), maxHeight);

    msgerInput.style.height = `${nextHeight}px`;
}

/**
 * Format date
 * @param {object} date
 * @returns {string} time as HH:MM:SS, or h:MM:SS AM/PM when chatTime12h is enabled
 */
function getFormatDate(date) {
    if (chatTime12h) {
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        });
    }
    const time = date.toTimeString().split(' ')[0];
    return `${time}`;
}

/**
 * Set the chat time format and re-render the existing message times
 * @param {boolean} enabled true = 12-hour AM/PM, false = 24-hour
 */
function setChatTime12h(enabled) {
    chatTime12h = !!enabled;
    document.querySelectorAll('.msg-time[data-ts]').forEach((el) => {
        const ts = Number(el.dataset.ts);
        if (Number.isFinite(ts)) el.textContent = getFormatDate(new Date(ts));
    });
}

/**
 * Send message over Secure dataChannels
 * @param {string} from peer name
 * @param {string} fromAvatar peer avatar
 * @param {string} to peer name
 * @param {string} msg message to send
 * @param {boolean} privateMsg if is a private message
 * @param {string} id peer_id
 */
function emitMsg(from, fromAvatar, to, msg, privateMsg, id, msgId = '') {
    if (!msg) return;

    // sanitize all params
    const getFrom = filterXSS(from);
    const getFromAvatar = filterXSS(fromAvatar);
    const getFromId = filterXSS(myPeerId);
    const getTo = filterXSS(to);
    const getMsg = filterXSS(msg);
    const getPrivateMsg = filterXSS(privateMsg);
    const getId = filterXSS(id);
    const getMsgId = normalizeChatMessageId(filterXSS(msgId));

    const chatMessage = {
        type: 'chat',
        from: getFrom,
        fromAvatar: getFromAvatar,
        fromId: getFromId,
        id: getId,
        msg_id: getMsgId,
        to: getTo,
        msg: getMsg,
        privateMsg: getPrivateMsg,
    };
    console.log('Send msg', chatMessage);
    sendToDataChannel(chatMessage);
}

/**
 * Show AI typing indicator animation in the chat
 * @param {string} aiName
 */
function showAITypingIndicator(aiName) {
    const existing = getId(`ai-typing-${aiName}`);
    if (existing) return;
    const typingHTML = renderRoomTemplate('tpl-ai-typing-indicator', {
        attrs: {
            typingIndicatorId: `ai-typing-${aiName}`,
        },
    });
    msgerChat.insertAdjacentHTML('beforeend', typingHTML);
    msgerChat.scrollTop = msgerChat.scrollHeight;
}

/**
 * Hide AI typing indicator animation from the chat
 * @param {string} aiName
 */
function hideAITypingIndicator(aiName) {
    const indicator = getId(`ai-typing-${aiName}`);
    if (indicator) indicator.remove();
}

/**
 * Read ChatGPT incoming message
 * https://platform.openai.com/docs/introduction
 * @param {string} msg
 */
async function getChatGPTmessage(msg) {
    console.log('Send ChatGPT message:', msg);

    showAITypingIndicator('ChatGPT');

    signalingSocket
        .request('data', {
            room_id: roomId,
            peer_id: myPeerId,
            peer_name: myPeerName,
            method: 'getChatGPT',
            params: {
                time: getDataTimeString(),
                prompt: msg,
                context: chatGPTcontext,
            },
        })
        .then(
            function (completion) {
                hideAITypingIndicator('ChatGPT');
                if (!completion) return;
                const { message, context } = completion;
                chatGPTcontext = context ? context : [];
                ensureChatGPTConversationEntry();
                setPeerChatAvatarImgName('left', CHAT_GPT_NAME);
                appendMessage(CHAT_GPT_NAME, images.chatgpt, 'left', message, true, null, myPeerName);
                cleanMessageInput();
                speechInMessages ? speechMessage(true, CHAT_GPT_NAME, message) : playSound('message');
            }.bind(this)
        )
        .catch((err) => {
            hideAITypingIndicator('ChatGPT');
            console.log('ChatGPT error:', err);
        });
}

/**
 * Hide - Show emoji picker div
 */
function hideShowEmojiPicker() {
    if (!isChatEmojiVisible) {
        showChatEmojiPicker();
        return;
    }
    hideChatEmojiPicker();
}

function showChatEmojiPicker() {
    if (isChatGifVisible) setChatGifOpen(false);
    if (isChatTranslateVisible) setChatTranslateOpen(false);
    elemDisplay(msgerEmojiPicker, true, 'block');
    setColor(msgerEmojiBtn, isChatEmojiLocked ? 'lime' : '#FFFF00');
    isChatEmojiVisible = true;
}

function hideChatEmojiPicker() {
    elemDisplay(msgerEmojiPicker, false);
    setColor(msgerEmojiBtn, '#FFFFFF');
    isChatEmojiVisible = false;
    isChatEmojiLocked = false;
}

/**
 * Lock the open emoji picker (lime, like Markdown on) so it stays open when the mouse leaves
 * @param {boolean} isLocked
 */
function setChatEmojiLocked(isLocked) {
    isChatEmojiLocked = isLocked;
    if (isChatEmojiVisible) setColor(msgerEmojiBtn, isLocked ? 'lime' : '#FFFF00');
}

/**
 * Download chat messages grouped by conversation and participant in JSON format
 */
function downloadChatMsgs() {
    const groupedConversations = [];
    const groupedMessages = new Map();

    chatMessages.forEach((message) => {
        const isPrivate =
            message.privateMsg === true ||
            message.privateMsg === 'true' ||
            message.privateMsg === 1 ||
            message.privateMsg === '1';
        const conversationPeer = message.conversationPeer || '';
        const conversationKey = isPrivate && conversationPeer ? `private:${conversationPeer}` : 'public:room';

        if (!groupedMessages.has(conversationKey)) {
            groupedMessages.set(conversationKey, {
                type: isPrivate ? 'private' : 'public',
                title: isPrivate && conversationPeer ? `Private chat with ${conversationPeer}` : 'Room chat',
                peer: conversationPeer || null,
                participants: new Map(),
            });
        }

        const conversation = groupedMessages.get(conversationKey);
        if (!conversation.participants.has(message.from)) {
            conversation.participants.set(message.from, []);
        }

        conversation.participants.get(message.from).push({
            time: message.time,
            from: message.from,
            to: message.to || '',
            msg: message.msg,
            privateMsg: isPrivate,
            ...(message.edited ? { edited: true } : {}),
        });
    });

    groupedMessages.forEach((conversation) => {
        const participants = [];

        conversation.participants.forEach((messages, sender) => {
            participants.push({
                name: sender,
                messages,
            });
        });

        groupedConversations.push({
            type: conversation.type,
            title: conversation.title,
            peer: conversation.peer,
            participants,
        });
    });

    const exportContent = JSON.stringify(
        {
            exportedAt: new Date().toISOString(),
            roomId,
            conversations: groupedConversations,
        },
        null,
        2
    );
    let a = document.createElement('a');
    a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(exportContent);
    a.download = getDataTimeString() + '-CHAT.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    playSound('download');
}

/**
 * Download Captions in json format
 * https://developer.mozilla.org/it/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify
 */
function downloadCaptions() {
    let a = document.createElement('a');
    a.href = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(transcripts, null, 1));
    a.download = getDataTimeString() + roomId + '-CAPTIONS.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    playSound('download');
}

/**
 * Hide - show my settings
 */
function hideShowMySettings() {
    if (!isMySettingsVisible) {
        playSound('newMessage');
        closeMobileSettingsNav();
        // adapt it for mobile
        if (isMobileDevice) {
            mySettings.style.setProperty('width', '100%');
            mySettings.style.setProperty('height', '100%');
            setSP('--mySettings-select-w', '99%');
        }
        // my current peer name
        myPeerNameSet.placeholder = myPeerName;
        // center screen on show
        mySettings.style.top = '50%';
        mySettings.style.left = '50%';
        elemDisplay(mySettings, true, 'block');
        setTippy(mySettingsBtn, 'Close the settings', bottomButtonsPlacement);
        isMySettingsVisible = true;
        syncSettingsVideoPreview();
        videoMediaContainer.style.opacity = 0.3;
        screenReaderAccessibility.announceMessage('Settings opened');
        return;
    }
    elemDisplay(mySettings, false);
    closeMobileSettingsNav();
    setTippy(mySettingsBtn, 'Open the settings', bottomButtonsPlacement);
    isMySettingsVisible = false;
    syncSettingsVideoPreview();
    videoMediaContainer.style.opacity = 1;
    screenReaderAccessibility.announceMessage('Settings closed');
}

/**
 * Mirror my camera (with background effects) above the video source select while settings is open,
 * and my avatar while the camera is off (click to turn it on, like the pre-join)
 */
function syncSettingsVideoPreview() {
    const stream = myVideo?.srcObject;
    const videoTrack = stream?.getVideoTracks?.()[0];
    const show = isMySettingsVisible && useVideo && !!buttons.main.showVideoBtn;
    settingsVideoPreview.hidden = !show;
    const isOff =
        !videoTrack || !videoTrack.enabled || videoTrack.readyState === 'ended' || myVideo.style.display === 'none';
    if (!show || isOff) {
        if (settingsVideoPreviewVideo.srcObject) settingsVideoPreviewVideo.srcObject = null;
    } else if (settingsVideoPreviewVideo.srcObject !== stream) {
        settingsVideoPreviewVideo.srcObject = stream;
        settingsVideoPreviewVideo.play().catch(() => {});
    }
    if (!show) return;
    settingsVideoPreviewVideo.classList.toggle('mirror', !!myVideo?.classList.contains('mirror'));
    settingsVideoPreview.classList.toggle('is-off', isOff);
    if (isOff) updateSettingsVideoPreviewOff();
}

/**
 * Camera-off placeholder of the settings preview: my avatar and click to turn the camera on
 */
function updateSettingsVideoPreviewOff() {
    const off = getId('settingsVideoPreviewOff');
    const img = getId('settingsVideoPreviewAvatar');
    if (!off || !img) return;

    const src = getMyAvatarUrl(176);
    // Same URL: keep the loaded image (a Gravatar may have been swapped to its initials fallback)
    if (img.dataset.src !== src) {
        img.dataset.src = src;
        img.parentElement.classList.remove('loaded');
        img.onload = () => img.parentElement.classList.add('loaded');
        img.onerror = () => img.parentElement.classList.remove('loaded');
        img.setAttribute('src', src);
    }

    const canTurnOn = !myVideoStatus && useVideo;
    off.classList.toggle('clickable', canTurnOn);
    if (canTurnOn) {
        off.setAttribute('role', 'button');
        off.setAttribute('tabindex', '0');
    } else {
        off.removeAttribute('role');
        off.removeAttribute('tabindex');
    }
    if (off.onclick) return;
    const turnOn = () => {
        if (!off.classList.contains('clickable') || myVideoStatus || videoBtn.disabled) return;
        videoBtn.click();
    };
    off.onclick = turnOn;
    off.onkeydown = (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        turnOn();
    };
}

/**
 * My avatar, same priority as my camera-off tile: custom avatar, Gravatar for emails, initials
 * @param {number} size avatar size in px
 * @returns {string} image URL
 */
function getMyAvatarUrl(size = 256) {
    if (myPeerAvatar && isValidAvatarURL(myPeerAvatar)) return myPeerAvatar;
    if (!useAvatarSvg) return images.avatar;
    return isValidEmail(myPeerName) ? genGravatar(myPeerName, size) : genAvatarSvg(myPeerName, size);
}

/**
 * Keep the settings preview in sync with my video element
 * @param {HTMLVideoElement} video my local video element
 */
function watchSettingsVideoPreview(video) {
    // Assigning srcObject (camera change, background effect) fires loadstart; mirror and on/off change class/style
    video.addEventListener('loadstart', syncSettingsVideoPreview);
    new MutationObserver(syncSettingsVideoPreview).observe(video, {
        attributes: true,
        attributeFilter: ['class', 'style'],
    });
}

/**
 * Handle html tab settings
 * https://www.w3schools.com/howto/howto_js_tabs.asp
 * @param {object} evt event
 * @param {string} tabName name of the tab to open
 */
function openTab(evt, tabName) {
    const tabN = getId(tabName);
    const tabContent = getEcN('tabcontent');
    const tabLinks = getEcN('tablinks');
    let i;
    for (i = 0; i < tabContent.length; i++) {
        elemDisplay(tabContent[i], false);
    }
    for (i = 0; i < tabLinks.length; i++) {
        tabLinks[i].className = tabLinks[i].className.replace(' active', '');
    }
    elemDisplay(tabN, true, 'block');
    evt.currentTarget.className += ' active';
    closeMobileSettingsNav();
    // The selected ICE pair can change without a connection state change
    if (tabName === 'tabConnectivity') updateConnectivityStatus();
}

function setMobileSettingsNavState(open) {
    if (!mySettings) return;
    const compactSettingsLayout = window.matchMedia('(max-width: 830px)').matches;
    const shouldOpen = compactSettingsLayout && open;
    mySettings.classList.toggle('settings-nav-open', shouldOpen);
    if (mySettingsNavToggleBtn) {
        mySettingsNavToggleBtn.setAttribute('aria-expanded', String(shouldOpen));
        mySettingsNavToggleBtn.setAttribute(
            'aria-label',
            shouldOpen ? 'Close settings navigation' : 'Open settings navigation'
        );
    }
}

function toggleMobileSettingsNav() {
    if (!mySettingsNav || !window.matchMedia('(max-width: 830px)').matches) return;
    const isOpen = mySettings.classList.contains('settings-nav-open');
    setMobileSettingsNavState(!isOpen);
}

function closeMobileSettingsNav() {
    setMobileSettingsNavState(false);
}

/**
 * Update myPeerName to other peers in the room
 */
async function updateMyPeerName() {
    // myNewPeerName empty
    if (!myPeerNameSet.value) return;

    if (oidcIdentity.name) return userLog('warning', 'Your name is managed by your login');

    // check if peer name is already in use in the room
    if (await checkUserName(myPeerNameSet.value)) {
        myPeerNameSet.value = '';
        return userLog('warning', 'Username is already in use!');
    }

    // prevent xss execution itself
    myPeerNameSet.value = filterXSS(myPeerNameSet.value);

    // prevent XSS injection to remote peer
    if (isHtml(myPeerNameSet.value)) {
        myPeerNameSet.value = '';
        return userLog('warning', 'Invalid name!');
    }

    const myNewPeerName = myPeerNameSet.value;
    const myOldPeerName = myPeerName;

    myPeerName = myNewPeerName;
    myVideoPeerName.innerText = myPeerName + ' (me)';

    myScreenPeerName = getId('myScreenPeerName');
    if (myScreenPeerName) myScreenPeerName.innerText = myPeerName + ' (me)';

    sendToServer('peerName', {
        room_id: roomId,
        peer_name_old: myOldPeerName,
        peer_name_new: myPeerName,
        peer_avatar: myPeerAvatar,
    });

    myPeerNameSet.value = '';
    myPeerNameSet.placeholder = myPeerName;

    window.localStorage.peer_name = myPeerName;

    setPeerAvatarImgName('myVideoAvatarImage', myPeerName, myPeerAvatar);
    setPeerAvatarImgName('myProfileAvatar', myPeerName, myPeerAvatar);
    setPeerChatAvatarImgName('right', myPeerName, myPeerAvatar);
    userLog('toast', 'My name changed to ' + myPeerName);
}

/**
 * Update my avatar from URL in-memory only (cleared on page refresh)
 */
async function updateMyPeerAvatarByUrl() {
    const result = await Swal.fire({
        background: swBg,
        title: 'Set avatar URL',
        input: 'url',
        inputLabel: 'Public image URL',
        inputPlaceholder: 'https://example.com/avatar.jpg',
        confirmButtonText: 'Apply',
        showCancelButton: true,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        inputValidator: (value) => {
            if (!value) return 'Please enter an image URL';
            if (value.startsWith('data:')) return 'Base64 avatars are not supported';
            if (!isValidAvatarURL(value)) return 'Only http/https URLs are supported';
            return null;
        },
        preConfirm: (url) =>
            new Promise((resolve) => {
                const img = new Image();
                img.onload = () => resolve(url);
                img.onerror = () => {
                    Swal.showValidationMessage(
                        'Could not load the image, the URL may be invalid, restricted, or not an image'
                    );
                    resolve(false); // keep dialog open
                };
                img.src = url;
            }),
        didOpen: () => {
            const input = document.querySelector('.swal2-input');
            if (!input) return;

            const preview = document.createElement('img');
            preview.style.cssText =
                'display:none;width:72px;height:72px;border-radius:50%;object-fit:cover;border:2px solid #4caf50;margin:8px auto 4px;';
            input.parentNode.insertBefore(preview, input);

            function updatePreview(url) {
                if (!url) {
                    preview.style.display = 'none';
                    return;
                }
                preview.src = url;
                preview.style.display = 'block';
            }

            input.addEventListener('input', (e) => updatePreview(e.target.value.trim()));

            function makeAvatarImg(url) {
                const img = document.createElement('img');
                img.src = url;
                img.title = 'Click to use this avatar';
                img.style.cssText =
                    'width:48px;height:48px;border-radius:50%;cursor:pointer;border:2px solid transparent;transition:border-color 0.2s;object-fit:cover;background:#222;flex-shrink:0;';
                img.addEventListener('mouseover', () => (img.style.borderColor = '#4caf50'));
                img.addEventListener('mouseout', () => (img.style.borderColor = 'transparent'));
                img.addEventListener('click', () => {
                    input.value = url;
                    input.dispatchEvent(new Event('input'));
                    updatePreview(url);
                });
                return img;
            }

            // Self-hosted avatars
            const localLabel = document.createElement('p');
            localLabel.textContent = 'Pick an avatar:';
            localLabel.style.cssText = 'color:#aaa;font-size:12px;margin:10px 0 6px;text-align:center;';

            const localGrid = document.createElement('div');
            localGrid.style.cssText =
                'display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-height:120px;overflow-y:scroll;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:4px 2px;margin-bottom:4px;';
            localGrid.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: true });

            for (let i = 1; i <= 25; i++) {
                const url = `${window.location.origin}/images/avatars/avatar_${String(i).padStart(2, '0')}.png`;
                localGrid.appendChild(makeAvatarImg(url));
            }

            // DiceBear random avatars
            const randomAvatarLabel = document.createElement('p');
            randomAvatarLabel.textContent = 'Or pick a random avatar:';
            randomAvatarLabel.style.cssText = 'color:#aaa;font-size:12px;margin:10px 0 6px;text-align:center;';

            const randomAvatarGrid = document.createElement('div');
            randomAvatarGrid.style.cssText =
                'display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:4px;';
            const dicebearStyles = [
                'bottts-neutral',
                'adventurer-neutral',
                'thumbs',
                'initials',
                'identicon',
                'shapes',
            ];

            for (let i = 0; i < 6; i++) {
                const seed = Math.random().toString(36).substring(2, 10);
                const style = dicebearStyles[i % dicebearStyles.length];
                const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`;
                randomAvatarGrid.appendChild(makeAvatarImg(url));
            }

            let insertAfter = input;
            for (const el of [localLabel, localGrid, randomAvatarLabel, randomAvatarGrid]) {
                insertAfter.parentNode.insertBefore(el, insertAfter.nextSibling);
                insertAfter = el;
            }
        },
    });

    if (!result.isConfirmed || !result.value) return;

    try {
        myPeerAvatar = result.value;
        hasTemporaryAvatar = true;
        lsSettings.peer_avatar = myPeerAvatar;
        lS.setSettings(lsSettings);

        setPeerAvatarImgName('myVideoAvatarImage', myPeerName, myPeerAvatar);
        setPeerAvatarImgName('myProfileAvatar', myPeerName, myPeerAvatar);
        setPeerChatAvatarImgName('right', myPeerName, myPeerAvatar);
        updateMyAvatarResetButtonVisibility();

        emitMyPeerProfile();

        userLog('toast', 'Avatar saved and will persist across sessions');
    } catch (err) {
        console.error('Failed to set avatar URL', err);
        userLog('error', 'Unable to apply avatar URL');
    }
}

/**
 * Reset in-memory avatar to default generated/fallback avatar
 */
function resetMyPeerAvatarInMemory() {
    myPeerAvatar = false;
    hasTemporaryAvatar = false;
    lsSettings.peer_avatar = '';
    lS.setSettings(lsSettings);
    setPeerAvatarImgName('myVideoAvatarImage', myPeerName, myPeerAvatar);
    setPeerAvatarImgName('myProfileAvatar', myPeerName, myPeerAvatar);
    setPeerChatAvatarImgName('right', myPeerName, myPeerAvatar);
    updateMyAvatarResetButtonVisibility();

    emitMyPeerProfile();

    userLog('toast', 'Avatar reset and removed from storage');
}

/**
 * Show reset avatar button only for uploaded temporary avatars
 */
function updateMyAvatarResetButtonVisibility() {
    if (!myProfileAvatarResetBtn) return;
    myProfileAvatarResetBtn.classList.toggle('hidden', !hasTemporaryAvatar);
    if (myProfileAvatarUploadBtn) myProfileAvatarUploadBtn.classList.toggle('hidden', hasTemporaryAvatar);
}

/**
 * Append updated peer name to video player
 * @param {object} config data
 */
function handlePeerName(config) {
    const peer_id = config.peer_id;
    const peer_name = filterXSS(config.peer_name);
    const peer_avatar = filterXSS(config.peer_avatar);

    // Keep the latest profile in memory so late DOM creation still uses updated data.
    if (allPeers && allPeers[peer_id]) {
        allPeers[peer_id]['peer_name'] = peer_name;
        allPeers[peer_id]['peer_avatar'] = peer_avatar;
    }

    const videoName = getId(peer_id + '_name');
    const screenName = getId(peer_id + '_screen_name');
    if (videoName) videoName.innerText = peer_name;
    if (screenName) screenName.innerText = peer_name + ' (screen)';
    // change also avatar and btn value - name on chat lists....
    const msgerPeerName = getId(peer_id + '_pMsgBtn');
    const msgerPeerAvatar = getId(peer_id + '_pMsgAvatar');
    if (msgerPeerName) msgerPeerName.value = peer_name;

    if (msgerPeerAvatar) {
        msgerPeerAvatar.src =
            peer_avatar && isValidAvatarURL(peer_avatar)
                ? peer_avatar
                : isValidEmail(peer_name)
                  ? genGravatar(peer_name)
                  : genAvatarSvg(peer_name, 32);
    }

    // refresh also peer video avatar name
    setPeerAvatarImgName(peer_id + '_avatar', peer_name, peer_avatar);
}

/**
 * Send my Video-Audio-Hand... status
 * @param {string} element typo
 * @param {boolean} status true/false
 */
async function emitPeerStatus(element, status, extras = {}) {
    sendToServer('peerStatus', {
        room_id: roomId,
        peer_name: myPeerName,
        peer_id: myPeerId,
        element: element,
        status: status,
        extras: extras,
    });
}

/**
 * Sync the extra menu "Keep controls visible" button with the settings switch
 */
function syncKeepButtonsVisibleBtn() {
    const active = switchKeepButtonsVisible.checked;
    keepButtonsVisibleBtn.setAttribute('aria-pressed', String(active));
    const icon = keepButtonsVisibleBtn.querySelector('i');
    icon.className = 'fas fa-eye';
    setColor(icon, active ? 'red' : 'var(--btn-bar-bg-color)');
}

/**
 * Video header buttons: always shown or only on tile hover (videoGrid.css), like the SFU
 */
function syncKeepVideoButtonsVisible() {
    document.body.classList.toggle('video-buttons-on-hover', !switchKeepVideoButtonsVisible.checked);
}

/**
 * Handle hide myself from room view
 * @param {boolean} isHideMeActive
 */
function handleHideMe(isHideMeActive) {
    const hideMeIcon = hideMeBtn.querySelector('i');
    if (isHideMeActive) {
        if (isVideoPinned) myVideoPinBtn.click();
        elemDisplay(myVideoWrap, false);
        setColor(hideMeIcon, 'red');
        hideMeIcon.className = className.hideMeOn;
        playSound('off');
    } else {
        elemDisplay(myVideoWrap, true, 'inline-block');
        hideMeIcon.className = className.hideMeOff;
        setColor(hideMeIcon, 'var(--btn-bar-bg-color)');
        playSound('on');
    }
    syncScreenCameraLayout();
    resizeVideoMedia();
    screenReaderAccessibility.announceMessage(
        isHideMeActive ? 'You are hidden from the room' : 'You are visible in the room'
    );
}

/**
 * Set my Hand Status and Icon
 */
function setMyHandStatus() {
    myHandStatus = !myHandStatus;
    if (myHandStatus) {
        // Raise hand
        setColor(myHandBtn, '#FFD700');
        elemDisplay(myHandStatusIcon, true);
        setTippy(myHandBtn, 'Lower your hand (H)', bottomButtonsPlacement);
        playSound('raiseHand');
    } else {
        // Lower hand
        setColor(myHandBtn, 'var(--btn-bar-bg-color)');
        elemDisplay(myHandStatusIcon, false);
        setTippy(myHandBtn, 'Raise your hand (H)', bottomButtonsPlacement);
    }
    if (myHandBtn && myHandBtn.setAttribute) myHandBtn.setAttribute('aria-pressed', String(!!myHandStatus));
    emitPeerStatus('hand', myHandStatus);
}

/**
 * Set My Audio Status Icon and Title
 * @param {boolean} status of my audio
 * @param {boolean} playStatusSound play the standard microphone status sound
 */
function setMyAudioStatus(status, playStatusSound = true) {
    syncWakeLockDebounced();
    console.log('My audio status', status);
    const audioClassName = status ? className.audioOn : className.audioOff;
    audioBtn.className = audioClassName;
    myAudioStatusIcon.className = audioClassName;
    // send my audio status to all peers in the room
    emitPeerStatus('audio', status);
    const audioStatusLabel = status ? 'My audio is on' : 'My audio is off';
    setTippy(myAudioStatusIcon, audioStatusLabel, 'bottom');
    setTippy(
        audioBtn,
        !useAudio ? 'My audio is disabled' : status ? 'Stop the audio (A)' : 'Start the audio (A)',
        bottomButtonsPlacement
    );
    if (audioBtn && audioBtn.setAttribute) audioBtn.setAttribute('aria-pressed', String(!!status));
    if (playStatusSound) status ? playSound('on') : playSound('off');
    screenReaderAccessibility.announceMessage(audioStatusLabel);
}

/**
 * Set My Video Status Icon and Title
 * @param {boolean} status of my video
 */
function setMyVideoStatus(status) {
    syncWakeLockDebounced();
    if (typeof syncGestureHandRaise === 'function') {
        syncGestureHandRaise();
    }
    console.log('My video status', status);

    // Camera-on tiles come first in the mobile pinned strip (see .pinned-strip in videoGrid.css)
    const myWrap = getId('myVideoWrap');
    if (myWrap) myWrap.dataset.cameraOff = status ? 'false' : 'true';

    // On video OFF display my video avatar name
    if (myVideoAvatarImage) {
        elemDisplay(myVideoAvatarImage, status ? false : true, status ? undefined : 'block');
    }

    if (myVideoStatusIcon) {
        setMediaButtonsClass([{ element: myVideoStatusIcon, status, mediaType: 'video' }]);
    }

    // send my video status to all peers in the room
    emitPeerStatus('video', status);

    const videoStatusLabel = status ? 'My video is on' : 'My video is off';

    if (!isMobileDevice) {
        if (myVideoStatusIcon) setTippy(myVideoStatusIcon, videoStatusLabel, 'bottom');
        setTippy(
            videoBtn,
            !useVideo ? 'My video is disabled' : status ? 'Stop the video (V)' : 'Start the video (V)',
            bottomButtonsPlacement
        );
    }
    if (videoBtn && videoBtn.setAttribute) videoBtn.setAttribute('aria-pressed', String(!!status));

    if (status) {
        displayElements([
            { element: myVideo, display: true, mode: 'block' },
            { element: initVideo, display: true, mode: 'block' },
        ]);
        playSound('on');
    } else {
        displayElements([
            { element: myVideo, display: false },
            { element: initVideo, display: false },
        ]);
        const myVideoWrap = getId('myVideoWrap');
        const spinner = myVideoWrap ? myVideoWrap.querySelector('.video-loading-spinner') : null;
        if (spinner) elemDisplay(spinner, false);
        playSound('off');
    }

    screenReaderAccessibility.announceMessage(videoStatusLabel);
}

/**
 * Handle peer audio - video - hand - privacy status
 * @param {object} config data
 */
function handlePeerStatus(config) {
    //
    const { peer_id, peer_name, element, status, extras } = config;

    switch (element) {
        case 'video':
            setPeerVideoStatus(peer_id, status);
            break;
        case 'screen':
            setPeerScreenStatus(peer_id, status, extras);
            break;
        case 'audio':
            setPeerAudioStatus(peer_id, status);
            break;
        case 'hand':
            setPeerHandStatus(peer_id, peer_name, status);
            break;
        case 'privacy':
            setVideoPrivacyStatus(peer_id + '___video', status);
            break;
        default:
            break;
    }
}

/**
 * Set Participant Hand Status Icon and Title
 * @param {string} peer_id socket.id
 * @param {string} peer_name peer name
 * @param {boolean} status of the hand
 */
function setPeerHandStatus(peer_id, peer_name, status) {
    const peerHandStatus = getId(peer_id + '_handStatus');
    if (status) {
        elemDisplay(peerHandStatus, true);
        userLog('toast', `${icons.user} ${peer_name} \n has raised the hand!`, 'top', 6000);
        playSound('raiseHand');
    } else {
        elemDisplay(peerHandStatus, false);
    }
}

/**
 * Set Participant Audio Status and toggle Audio Volume
 * @param {string} peer_id socket.id
 * @param {boolean} status of peer audio
 */
function setPeerAudioStatus(peer_id, status) {
    const peerAudioStatus = getId(peer_id + '_audioStatus');
    const peerAudioVolume = getId(peer_id + '_audioVolume');

    if (peerAudioStatus) {
        setMediaButtonsClass([{ element: peerAudioStatus, status, mediaType: 'audio' }]);
        setTippy(peerAudioStatus, status ? 'Participant audio is on' : 'Participant audio is off', 'bottom');
        status ? playSound('on') : playSound('off');
    }
    if (peerAudioVolume) {
        elemDisplay(peerAudioVolume, status);
        if (peerAudioVolume._dropdownItem) peerAudioVolume._dropdownItem.style.display = status ? '' : 'none';
    }
    // Keep the cached status fresh: the audio element may be created after this event
    if (allPeers?.[peer_id]) allPeers[peer_id].peer_audio_status = status;
}

/**
 * Handle Peer audio volume 0/100
 * @param {string} audioVolumeId audio volume input id
 * @param {string} mediaId peer audio id
 */
function handleAudioVolume(audioVolumeId, mediaId) {
    const media = getId(mediaId);
    const audioVolume = getId(audioVolumeId);
    if (audioVolume && media) {
        audioVolume.style.maxWidth = '40px';
        audioVolume.style.display = 'inline';
        audioVolume.style.cursor = 'pointer';
        audioVolume.value = 100;
        audioVolume.addEventListener('input', () => {
            media.dataset.peerVolume = audioVolume.value / 100;
            applyOutputVolume(media);
        });
    } else {
        if (audioVolume) elemDisplay(audioVolume, false);
    }
}

// ####################################################
// MASTER OUTPUT (SPEAKER) VOLUME
// ####################################################

/**
 * Set the master output volume from the settings/device menu slider
 * @param {number|string} value volume 0-100
 */
function setSpeakerVolume(value) {
    const volume = Math.min(100, Math.max(0, Number(value) || 0));

    if (speakerVolume) speakerVolume.value = volume;
    if (speakerVolumeValue) speakerVolumeValue.textContent = `${volume}%`;

    const menuSlider = getId('audioMenuSpeakerVolume');
    if (menuSlider) menuSlider.value = volume;
    const menuValue = getId('audioMenuSpeakerVolumeValue');
    if (menuValue) menuValue.textContent = `${volume}%`;

    setMasterOutputVolume(volume / 100);
}

/**
 * Get all the remote peers audio elements
 * @returns {Array<HTMLAudioElement>}
 */
function getOutputAudioElements() {
    return Array.from(audioMediaContainer?.querySelectorAll('audio[data-peer-volume]') || []);
}

/**
 * Apply the master output volume to all the remote peers audio elements
 * @param {number} volume 0-1
 */
function setMasterOutputVolume(volume) {
    const value = Number(volume);
    masterOutputVolume = Math.min(1, Math.max(0, isNaN(value) ? 1 : value));
    getOutputAudioElements().forEach((elem) => applyOutputVolume(elem));
}

/**
 * Apply per-peer volume multiplied by the master output volume
 * @param {HTMLAudioElement} audioPlayer
 */
function applyOutputVolume(audioPlayer) {
    if (!audioPlayer) return;

    const peerVolume = Number(audioPlayer.dataset.peerVolume);
    const volume = Math.min(1, Math.max(0, (isNaN(peerVolume) ? 1 : peerVolume) * masterOutputVolume));

    const gainNode = getOutputGainNode(audioPlayer, volume);
    if (gainNode) {
        gainNode.gain.value = volume;
        return;
    }

    if (canSetElementVolume()) {
        audioPlayer.volume = volume;
    } else {
        audioPlayer.muted = volume === 0;
    }
}

/**
 * Check if HTMLMediaElement.volume is writable (it is read-only on iOS)
 * @returns {boolean}
 */
function canSetElementVolume() {
    if (elementVolumeWritable === undefined) {
        const probe = document.createElement('audio');
        try {
            probe.volume = 0.5;
        } catch {
            // ignore, handled by the read back below
        }
        elementVolumeWritable = probe.volume === 0.5;
    }
    return elementVolumeWritable;
}

/**
 * Get (lazily create) the shared AudioContext used for the output volume fallback
 * @returns {AudioContext|null}
 */
function getOutputAudioContext() {
    if (!outputAudioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        outputAudioContext = new AudioContextClass();
    }
    if (outputAudioContext.state === 'suspended') {
        outputAudioContext.resume().catch((err) => console.warn('Output AudioContext resume', err));
    }
    return outputAudioContext;
}

/**
 * Get (lazily create) the gain node of a given audio element
 * @param {HTMLAudioElement} elem
 * @param {number} volume 0-1
 * @returns {GainNode|null}
 */
function getOutputGainNode(elem, volume) {
    if (elem._outputGainNode) return elem._outputGainNode;

    // Web Audio routing is engaged lazily and only where HTMLMediaElement.volume is
    // read-only (iOS), so the default full-volume output path stays untouched elsewhere.
    if (volume >= 1 || elem._outputGainUnavailable || canSetElementVolume()) return null;

    const audioContext = getOutputAudioContext();
    if (!audioContext) {
        elem._outputGainUnavailable = true;
        return null;
    }

    try {
        const source = audioContext.createMediaElementSource(elem);
        const gainNode = audioContext.createGain();
        source.connect(gainNode);
        gainNode.connect(audioContext.destination);
        elem._outputGainNode = gainNode;
        return gainNode;
    } catch (err) {
        console.error('Create output gain node error', err);
        elem._outputGainUnavailable = true;
        return null;
    }
}

/**
 * Mute Audio to specific user in the room
 * @param {string} peer_id socket.id
 */
function handlePeerAudioBtn(peer_id) {
    if (!buttons.remote.audioBtnClickAllowed) return;
    const peerAudioBtn = getId(peer_id + '_audioStatus');
    peerAudioBtn.onclick = () => {
        if (peerAudioBtn.className === className.audioOn) {
            isPresenter
                ? disablePeer(peer_id, 'audio')
                : msgPopup('warning', 'Only the presenter can mute participants', 'top-end', 4000);
        }
    };
}

/**
 * Hide Video to specified peer in the room
 * @param {string} peer_id socket.id
 */
function handlePeerVideoBtn(peer_id) {
    if (!useVideo || !buttons.remote.videoBtnClickAllowed) return;
    const peerVideoBtn = getId(peer_id + '_videoStatus');
    peerVideoBtn.onclick = () => {
        if (peerVideoBtn.className === className.videoOn) {
            isPresenter
                ? disablePeer(peer_id, 'video')
                : msgPopup('warning', 'Only the presenter can hide participants', 'top-end', 4000);
        }
    };
}

function handlePeerGeoLocation(peer_id) {
    const remoteGeoLocationBtn = getId(peer_id + '_geoLocation');
    remoteGeoLocationBtn.onclick = () => {
        isPresenter
            ? geo.askPeerGeoLocation(peer_id)
            : msgPopup('warning', 'Only the presenter can ask geolocation to the participants', 'top-end', 4000);
    };
}

/**
 * Send Private Message to specific peer
 * @param {string} peer_id socket.id
 * @param {string} toPeerName peer name to send message
 * @param {string} privateMsgBtnId private message button id
 */
function handlePeerPrivateMsg(peer_id, toPeerName, privateMsgBtnId) {
    const peerPrivateMsg = getId(privateMsgBtnId);
    peerPrivateMsg.onclick = (e) => {
        e.preventDefault();
        sendPrivateMsgToPeer(peer_id, toPeerName);
    };
}

/**
 * Send Private messages to peers
 * @param {string} toPeerId
 * @param {string} toPeerName
 */
function sendPrivateMsgToPeer(toPeerId, toPeerName) {
    if (!isChatRoomVisible) {
        showChatRoomDraggable();
    }

    setActiveConversation('private', toPeerName, toPeerId);
    if (!isMobileDevice && canBePinned() && !isCaptionPinned) {
        if (!isChatPinned) {
            chatPin();
        }

        msgerDraggable.classList.remove('msger-pinned-sidebar-open');
        msgerCPBtn.classList.remove('active');
        isParticipantsVisible = false;
    } else {
        syncParticipantsPanelVisibility(false);
    }

    msgerInput.focus();
}

/**
 * Handle peer send file
 * @param {string} peer_id
 * @param {string} fileShareBtnId
 */
function handlePeerSendFile(peer_id, fileShareBtnId) {
    const peerFileSendBtn = getId(fileShareBtnId);
    peerFileSendBtn.onclick = () => {
        selectFileToShare(peer_id);
    };
}

/**
 * Send video - audio URL to specific peer
 * @param {string} peer_id socket.id
 * @param {string} peerYoutubeBtnId youtube button id
 */
function handlePeerVideoAudioUrl(peer_id, peerYoutubeBtnId) {
    const peerYoutubeBtn = getId(peerYoutubeBtnId);
    peerYoutubeBtn.onclick = () => {
        sendVideoUrl(peer_id);
    };
}

/**
 * Set Participant Video Status Icon and Title
 * @param {string} peer_id socket.id
 * @param {boolean} status of peer video
 */
function setPeerVideoStatus(peer_id, status) {
    const peerVideoPlayer = getId(peer_id + '___video');
    const peerVideoAvatarImage = getId(peer_id + '_avatar');
    const peerVideoStatus = getId(peer_id + '_videoStatus');
    const peerVideoWrap = getId(peer_id + '_videoWrap');

    // Camera-on tiles come first in the mobile pinned strip (see .pinned-strip in videoGrid.css)
    if (peerVideoWrap) peerVideoWrap.dataset.cameraOff = status ? 'false' : 'true';
    // ...and keep their place when the server limits how many tiles are shown
    refreshTilesLimit();

    if (status) {
        displayElements([
            { element: peerVideoPlayer, display: true, mode: 'block' },
            { element: peerVideoAvatarImage, display: false },
        ]);
        // Safari requires explicit play() when a video element becomes visible again
        if (peerVideoPlayer) peerVideoPlayer.play().catch(() => {});
        if (peerVideoStatus) {
            setMediaButtonsClass([{ element: peerVideoStatus, status: true, mediaType: 'video' }]);
            setTippy(peerVideoStatus, 'Participant video is on', 'bottom');
            playSound('on');
        }
    } else {
        displayElements([
            { element: peerVideoPlayer, display: false },
            { element: peerVideoAvatarImage, display: true, mode: 'block' },
        ]);
        const spinner = peerVideoWrap ? peerVideoWrap.querySelector('.video-loading-spinner') : null;
        if (spinner) elemDisplay(spinner, false);
        if (peerVideoStatus) {
            setMediaButtonsClass([{ element: peerVideoStatus, status: false, mediaType: 'video' }]);
            setTippy(peerVideoStatus, 'Participant video is off', 'bottom');
            playSound('off');
        }
    }
}

function setPeerScreenStatus(peer_id, status, extras) {
    // Track screen status on the peer model
    if (!allPeers[peer_id]) allPeers[peer_id] = {};
    allPeers[peer_id]['peer_screen_status'] = !!status;

    // Initialize extras object if not already present
    if (!allPeers[peer_id]['extras']) {
        allPeers[peer_id]['extras'] = {};
    }
    // Merge provided extras if any
    if (extras && (extras.screen_track_id || extras.screen_stream_id)) {
        allPeers[peer_id]['extras'].screen_track_id = extras.screen_track_id;
        allPeers[peer_id]['extras'].screen_stream_id = extras.screen_stream_id;
    }
}

/**
 * Emit actions to all peers in the same room except yourself
 * @param {object} peerAction to all peers
 * @param {object} extras additional data
 */
async function emitPeersAction(peerAction, extras = {}) {
    if (!thereArePeerConnections()) return;

    sendToServer('peerAction', {
        room_id: roomId,
        peer_name: myPeerName,
        peer_avatar: myPeerAvatar,
        peer_id: myPeerId,
        peer_uuid: myPeerUUID,
        peer_use_video: useVideo,
        peer_action: peerAction,
        extras: extras,
        send_to_all: true,
    });
}

/**
 * Emit actions to specified peer in the same room
 * @param {string} peer_id socket.id
 * @param {object} peerAction to specified peer
 * @param {object} extras additional data
 */
async function emitPeerAction(peer_id, peerAction, extras = {}) {
    if (!thereArePeerConnections()) return;

    sendToServer('peerAction', {
        room_id: roomId,
        peer_id: peer_id,
        peer_avatar: myPeerAvatar,
        peer_use_video: useVideo,
        peer_name: myPeerName,
        peer_action: peerAction,
        extras: extras,
        send_to_all: false,
    });
}

/**
 * Handle received peer actions
 * @param {object} config data
 */
function handlePeerAction(config) {
    console.log('Handle peer action: ', config);
    const { peer_id, peer_name, peer_avatar, peer_use_video, peer_action, extras } = config;

    switch (peer_action) {
        case 'muteAudio':
            setMyAudioOff(peer_name);
            break;
        case 'hideVideo':
            setMyVideoOff(peer_name);
            break;
        case 'noiseSuppressionOn':
        case 'noiseSuppressionOff':
            handleNoiseSuppressionRequest(peer_action === 'noiseSuppressionOn');
            break;
        case 'stopScreen':
            setMyScreenOff(peer_name);
            break;
        case 'recStart':
            notifyRecording(peer_id, peer_name, peer_avatar, 'Start');
            break;
        case 'recStop':
            notifyRecording(peer_id, peer_name, peer_avatar, 'Stop');
            break;
        case 'screenStart':
            handleScreenStart(peer_id, extras);
            break;
        case 'screenStop':
            handleScreenStop(peer_id, peer_use_video);
            break;
        case 'ejectAll':
            handleKickedOut(config);
            break;
        default:
            break;
    }
}

/**
 * Handle commands from the server
 * @param {object} config data
 */
function handleCmd(config) {
    console.log('Handle cmd: ', config);

    const { action, data } = config;

    switch (action) {
        case 'geoLocation':
            // Peer is requesting your location
            geo.confirmPeerGeoLocation(data);
            break;
        case 'geoLocationOK':
        case 'geoLocationKO':
            // Peer responded with their location or an error/denial
            geo.handleGeoPeerLocation(config);
            break;
        //....
        default:
            break;
    }
}

/**
 * Handle incoming message
 * @param {object} message
 */
function handleMessage(message) {
    console.log('Got message', message);

    switch (message.type) {
        case 'roomEmoji':
            handleEmoji(message);
            break;
        case 'roomGif':
            handleRoomGif(message);
            break;
        //....
        default:
            break;
    }
}

/**
 * Handle incoming chat reactions.
 * @param {object} data
 */
function handleChatReaction(data) {
    if (!data) return;

    const rawMsgId = String(data.msg_id || '').trim();
    const msgId = rawMsgId.replace(/[^a-zA-Z0-9:_-]/g, '');
    const emoji = filterXSS(data.emoji || '');
    const peerName = filterXSS(data.peer_name || '');
    const action = data.action === 'remove' ? 'remove' : 'add';

    if (!msgId || !emoji || !peerName) return;
    if (!CHAT_REACTION_EMOJIS.includes(emoji)) return;

    const messageElement = getChatMessageElement(msgId);
    if (!messageElement) return;

    applyReactionToElement(messageElement, emoji, peerName, action);
}

document.addEventListener('click', (event) => {
    const target = event.target;
    if (target?.closest('.reaction-picker') || target?.closest('.reaction-toggle-btn')) return;
    msgerChat?.querySelectorAll('.reaction-picker').forEach((picker) => picker.remove());
});

function getRoomEmojiPlacement() {
    const viewportWidth = Math.max(window.innerWidth || 0, 320);
    const viewportHeight = Math.max(window.innerHeight || 0, 320);
    const isCompactViewport = viewportWidth < 640;
    const now = Date.now();
    const burstWindow = 900;
    const maxBurstSize = isCompactViewport ? 4 : 6;
    const marginX = isCompactViewport ? 18 : 34;
    const marginY = isCompactViewport ? 96 : 124;
    const minAnchorX = viewportWidth * 0.2;
    const maxAnchorX = viewportWidth * 0.8;
    const minAnchorY = viewportHeight * 0.42;
    const maxAnchorY = viewportHeight * 0.76;

    if (now - roomEmojiBurstState.startedAt > burstWindow || roomEmojiBurstState.count >= maxBurstSize) {
        roomEmojiBurstState.startedAt = now;
        roomEmojiBurstState.count = 0;
        roomEmojiBurstState.anchorX = minAnchorX + Math.random() * Math.max(1, maxAnchorX - minAnchorX);
        roomEmojiBurstState.anchorY = minAnchorY + Math.random() * Math.max(1, maxAnchorY - minAnchorY);
    }

    const burstIndex = roomEmojiBurstState.count;
    roomEmojiBurstState.count += 1;

    const baseAngle = -90 + (burstIndex - (maxBurstSize - 1) / 2) * (isCompactViewport ? 24 : 18);
    const jitterAngle = Math.random() * 12 - 6;
    const angle = ((baseAngle + jitterAngle) * Math.PI) / 180;
    const radius = (isCompactViewport ? 18 : 24) + burstIndex * (isCompactViewport ? 14 : 18) + Math.random() * 14;
    const left = Math.min(
        viewportWidth - marginX,
        Math.max(marginX, roomEmojiBurstState.anchorX + Math.cos(angle) * radius)
    );
    const top = Math.min(
        viewportHeight - marginY,
        Math.max(marginY, roomEmojiBurstState.anchorY + Math.sin(angle) * radius * 0.6)
    );
    const drift = `${(Math.cos(angle) * (radius * 0.95) + (Math.random() * 18 - 9)).toFixed(0)}px`;
    const rise = `-${(Math.abs(Math.sin(angle)) * 70 + Math.random() * 70 + (isCompactViewport ? 120 : 165)).toFixed(0)}px`;
    const rotation = `${(Math.random() * 16 - 8).toFixed(1)}deg`;

    return {
        left,
        top,
        drift,
        rise,
        rotation,
    };
}

/**
 * Handle room emoji reaction
 * @param {object} message
 * @param {integer} duration time in ms
 */
function handleEmoji(message, duration = 5000) {
    if (userEmoji) {
        const emojiDisplay = document.createElement('div');
        const placement = getRoomEmojiPlacement();
        const label = message.peer_name || 'Guest';
        const emojiIcon = document.createElement('span');
        const emojiName = document.createElement('span');

        emojiDisplay.className = 'user-emoji-burst';
        emojiDisplay.style.left = `${placement.left}px`;
        emojiDisplay.style.top = `${placement.top}px`;
        emojiDisplay.style.setProperty('--emoji-drift', placement.drift);
        emojiDisplay.style.setProperty('--emoji-rise', placement.rise);
        emojiDisplay.style.setProperty('--emoji-rotation', placement.rotation);
        emojiIcon.className = 'user-emoji-burst__icon';
        emojiIcon.textContent = message.emoji;
        emojiName.className = 'user-emoji-burst__name';
        emojiName.textContent = label;
        emojiDisplay.appendChild(emojiIcon);
        emojiDisplay.appendChild(emojiName);
        userEmoji.appendChild(emojiDisplay);

        setTimeout(() => {
            emojiDisplay.remove();
        }, duration);

        handleEmojiSound(message);
    }
}

/**
 * Check a Room Reactions GIF URL: bounded https only
 * @param {string} url
 * @returns {boolean}
 */
function isValidRoomGifUrl(url) {
    if (typeof url !== 'string' || !url || url.length > 2048 || /[\s"'<>`]/.test(url)) return false;
    try {
        return new URL(url).protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Get the visible tile of a peer to overlay a GIF reaction on: camera first, then screen share
 * @param {string} peerId
 * @returns {HTMLElement|null}
 */
function getRoomGifTile(peerId) {
    if (!peerId) return null;
    const ids = peerId === myPeerId ? ['myVideoWrap', 'myScreenWrap'] : [`${peerId}_videoWrap`, `${peerId}_screenWrap`];
    for (const id of ids) {
        const tile = getId(id);
        if (tile && tile.style.display !== 'none' && !tile.classList.contains('hidden')) return tile;
    }
    return null;
}

/**
 * Handle room GIF reaction: overlay it on the sender tile, or float it when the tile is not visible
 * @param {object} message
 * @param {integer} duration time in ms
 */
function handleRoomGif(message, duration = 5000) {
    const url = message?.gif;
    if (!isValidRoomGifUrl(url)) return;

    const overlay = document.createElement('div');
    const img = document.createElement('img');

    img.className = 'room-gif-reaction__img';
    img.alt = 'GIF';
    img.decoding = 'async';
    img.draggable = false;
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => overlay.remove());
    img.src = url;

    overlay.appendChild(img);

    const tile = getRoomGifTile(message.peer_id);
    if (tile) {
        // One GIF per tile: a new reaction replaces the previous one
        tile.querySelectorAll('.room-gif-reaction').forEach((el) => el.remove());
        overlay.className = 'room-gif-reaction room-gif-reaction--tile';
        tile.appendChild(overlay);
    } else {
        if (!userEmoji) return;
        const placement = getRoomEmojiPlacement();
        const name = document.createElement('span');
        name.className = 'room-gif-reaction__name';
        name.textContent = message.peer_name || 'Guest';
        overlay.appendChild(name);
        overlay.className = 'room-gif-reaction room-gif-reaction--floating';
        overlay.style.left = `${placement.left}px`;
        overlay.style.top = `${placement.top}px`;
        overlay.style.setProperty('--emoji-drift', placement.drift);
        overlay.style.setProperty('--emoji-rise', placement.rise);
        overlay.style.setProperty('--emoji-rotation', placement.rotation);
        userEmoji.appendChild(overlay);
    }

    setTimeout(() => overlay.remove(), duration);
}

/**
 * Play emoji sound
 * https://freesound.org/
 * https://cloudconvert.com
 * @param {object} message
 */
function handleEmojiSound(message) {
    const path = '../sounds/emoji/';
    const force = true; // play even if sound effects are off
    switch (message.shortcodes) {
        case ':+1:':
        case ':ok_hand:':
            playSound('ok', force, path);
            break;
        case ':-1:':
            playSound('boo', force, path);
            break;
        case ':clap:':
            playSound('applause', force, path);
            break;
        case ':smiley:':
        case ':grinning:':
            playSound('smile', force, path);
            break;
        case ':joy:':
            playSound('laughs', force, path);
            break;
        case ':tada:':
            playSound('congrats', force, path);
            break;
        case ':open_mouth:':
            playSound('woah', force, path);
            break;
        case ':trumpet:':
            playSound('trombone', force, path);
            break;
        case ':kissing_heart:':
            playSound('kiss', force, path);
            break;
        case ':heart:':
        case ':hearts:':
            playSound('heart', force, path);
            break;
        case ':rocket:':
            playSound('rocket', force, path);
            break;
        case ':sparkles:':
        case ':star:':
        case ':star2:':
        case ':dizzy:':
            playSound('tinkerbell', force, path);
            break;
        // ...
        default:
            break;
    }
}

/**
 * Handle Screen Start
 * @param {string} peer_id
 * @param {object} extras
 */
function handleScreenStart(peer_id, extras) {
    const remoteScreenAvatarImage = getId(peer_id + '_screen_avatar');
    const remoteScreenStatusBtn = getId(peer_id + '_screenStatus');

    if (extras) {
        // Initialize extras object if not already present
        if (!allPeers[peer_id]) allPeers[peer_id] = {};
        if (!allPeers[peer_id]['extras']) {
            allPeers[peer_id]['extras'] = {};
        }

        allPeers[peer_id]['extras']['screen_track_id'] = extras.screen_track_id;
        allPeers[peer_id]['extras']['screen_stream_id'] = extras.screen_stream_id;

        // Also update peer screen status flag for fallback classification
        allPeers[peer_id]['peer_screen_status'] = true;

        console.log('[HANDLE SCREEN START] Stored screen IDs for', peer_id, extras);
    }

    if (remoteScreenStatusBtn) {
        remoteScreenStatusBtn.className = className.videoOn;
        setTippy(remoteScreenStatusBtn, 'Participant screen share is on', 'bottom');
    }
    if (remoteScreenAvatarImage) elemDisplay(remoteScreenAvatarImage, false);
}

/**
 * Handle Screen Stop
 * @param {string} peer_id
 * @param {boolean} peer_use_video
 */
function handleScreenStop(peer_id, peer_use_video) {
    const remoteScreenStream = getId(peer_id + '___screen');
    const remoteScreenWrap = getId(peer_id + '_screenWrap');
    const remoteScreenAvatarImage = getId(peer_id + '_screen_avatar');
    const remoteScreenStatusBtn = getId(peer_id + '_screenStatus');
    const remoteScreenPinUnpin = getId(peer_id + '_screen_pinUnpin');

    if (remoteScreenStatusBtn) {
        remoteScreenStatusBtn.className = className.videoOff;
        setTippy(remoteScreenStatusBtn, 'Participant screen share is off', 'bottom');
    }

    // If the screen is pinned, unpin it first to restore grid layout
    if (
        remoteScreenWrap &&
        isVideoPinned &&
        pinnedVideoPlayerId === (remoteScreenStream ? remoteScreenStream.id : null)
    ) {
        console.log('[STOP SCREEN] Unpinning remote screen before removal', peer_id);
        if (remoteScreenPinUnpin) remoteScreenPinUnpin.click();
    }

    // Remove dedicated remote screen tile if present
    if (remoteScreenWrap) {
        unobserveVideoVisibility(peer_id, 'screen');
        VideoDrawingOverlay.destroyById(peer_id);
        ScreenCameraLayout.release(remoteScreenWrap, videoMediaContainer);
        remoteScreenWrap.remove();
        adaptAspectRatio();
    }
    removeRemoteScreenAudio(peer_id);
    if (remoteScreenAvatarImage && remoteScreenStream && !peer_use_video) {
        elemDisplay(remoteScreenAvatarImage, true, 'block');
        remoteScreenStream.srcObject.getVideoTracks().forEach((track) => {
            track.stop();
            // track.enabled = false;
        });
        elemDisplay(remoteScreenStream, false);
    } else {
        if (remoteScreenAvatarImage) elemDisplay(remoteScreenAvatarImage, false);
    }
    // Clean up screen extras from allPeers
    if (allPeers[peer_id]) {
        if (allPeers[peer_id]['extras']) {
            delete allPeers[peer_id]['extras']['screen_track_id'];
            delete allPeers[peer_id]['extras']['screen_stream_id'];
        }
        // Update screen status flag
        allPeers[peer_id]['peer_screen_status'] = false;

        console.log('[HANDLE SCREEN STOP] Cleared screen IDs for', peer_id);
    }
}

function confirmAudioOn(config) {
    const { peer_name } = config;
}

function confirmVideoOn(config) {
    const { peer_name } = config;
}

function confirmScreenOn(config) {
    const { peer_name } = config;
}

/**
 * Set my Audio off and Popup the peer name that performed this action
 * @param {string} peer_name peer name
 */
function setMyAudioOff(peer_name) {
    if (myAudioStatus === false || !useAudio) return;
    myAudioStatus = false;
    setMicrophoneEnabled(false);
    audioBtn.className = className.audioOff;
    setMyAudioStatus(myAudioStatus);
    userLog('toast', `${icons.user} ${peer_name} \n has disabled your audio`, 'top', 6000);
    playSound('off');
}

/**
 * Set my Audio on and Popup the peer name that performed this action
 * @param {string} peer_name peer name
 */
function setMyAudioOn(peer_name) {
    if (myAudioStatus === true || !useAudio) return;
    myAudioStatus = true;
    if (!setMicrophoneEnabled(true)) myAudioStatus = false;
    audioBtn.className = className.audioOn;
    setMyAudioStatus(myAudioStatus);
    userLog('toast', `${icons.user} ${peer_name} \n has enabled your audio`, 'top', 6000);
    playSound('on');
}

/**
 * Set my Video off and Popup the peer name that performed this action
 * @param {string} peer_name peer name
 */
function setMyVideoOff(peer_name) {
    if (!useVideo) return;
    //if (myVideoStatus === false || !useVideo) return;
    const videoTrack = getVideoTrack(localVideoMediaStream);
    if (videoTrack) {
        videoTrack.enabled = false;
        myVideoStatus = videoTrack.enabled;
    } else {
        myVideoStatus = false;
    }
    videoBtn.className = className.videoOff;
    setMyVideoStatus(myVideoStatus);
    userLog('toast', `${icons.user} ${peer_name} \n has disabled your video`, 'top', 6000);
    playSound('off');
}

/**
 * Set my Screen off and Popup the peer name that performed this action
 * @param {string} peer_name peer name
 */
function setMyScreenOff(peer_name) {
    if (isScreenStreaming) {
        toggleScreenSharing();
        userLog('toast', `${icons.user} ${peer_name} \n has stopped your screen sharing`, 'top', 6000);
        playSound('off');
    }
}

/**
 * Mute, Hide or Stop screen sharing of everyone except yourself
 * @param {string} element type audio/video/screen
 */
function disableAllPeers(element) {
    if (!thereArePeerConnections()) {
        return toastMessage('info', 'No participants detected');
    }
    const dialogs = {
        audio: {
            imageUrl: images.audioOff,
            title: 'Mute everyone except yourself?',
            text: "Once muted, you won't be able to unmute them, but they can unmute themselves at any time.",
            confirmButtonText: 'Mute',
        },
        video: {
            imageUrl: images.videoOff,
            title: 'Hide everyone except yourself?',
            text: "Once hided, you won't be able to unhide them, but they can unhide themselves at any time.",
            confirmButtonText: 'Hide',
        },
        screen: {
            imageUrl: images.screenOff,
            title: 'Stop screen sharing for everyone except yourself?',
            text: "Once stopped, you won't be able to start them, but they can start screen sharing themselves at any time.",
            confirmButtonText: 'Stop',
        },
    };
    const dialog = dialogs[element];
    if (!dialog) return;
    Swal.fire({
        background: swBg,
        position: 'center',
        imageUrl: dialog.imageUrl,
        title: dialog.title,
        text: dialog.text,
        showCancelButton: true,
        confirmButtonText: dialog.confirmButtonText,
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            switch (element) {
                case 'audio':
                    userLog('toast', 'Mute everyone');
                    emitPeersAction('muteAudio');
                    break;
                case 'video':
                    userLog('toast', 'Hide everyone');
                    emitPeersAction('hideVideo');
                    break;
                case 'screen':
                    userLog('toast', 'Stop screen');
                    emitPeersAction('stopScreen');
                    break;
                default:
                    break;
            }
        }
    });
}

/**
 * Eject all participants in the room expect yourself
 */
function ejectEveryone() {
    if (!thereArePeerConnections()) {
        return toastMessage('info', 'No participants detected');
    }
    Swal.fire({
        background: swBg,
        imageUrl: images.leave,
        position: 'center',
        title: 'Eject everyone except yourself?',
        text: 'Are you sure to want eject all participants from the room?',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Eject everyone',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            emitPeersAction('ejectAll');
        }
    });
}

/**
 * In-room list of the active rooms: switching happens in this tab, like breakout rooms
 */
async function getActiveRooms() {
    let rooms;
    try {
        const { data } = await axios.get('/api/v1/activeRooms', { timeout: 5000 });
        rooms = (data?.activeRooms || []).filter((room) => room?.id && room.id !== roomId);
    } catch (error) {
        console.warn('Active rooms', error?.response?.data?.error || error.message);
        if (error?.response?.status === 403) {
            return toastMessage(
                'warning',
                'Active rooms have been disabled. Please contact the administrator for further information.'
            );
        }
        return toastMessage('warning', 'Unable to load the active rooms');
    }

    const list = document.createElement('div');
    list.className = 'active-rooms-list';
    if (!rooms.length) {
        const empty = document.createElement('p');
        empty.className = 'active-rooms-empty';
        empty.textContent = window.i18n?.t('No other active rooms', 'labels') || 'No other active rooms';
        list.appendChild(empty);
    }
    rooms.forEach((room) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'active-rooms-item';
        const name = document.createElement('span');
        name.className = 'active-rooms-name';
        name.textContent = room.name || room.id;
        const peers = document.createElement('span');
        peers.className = 'active-rooms-peers';
        peers.innerHTML = '<i class="fas fa-users"></i>';
        peers.append(` ${Number(room.peers) || 0}`);
        item.append(name, peers);
        item.onclick = () => switchToRoom(room.id);
        list.appendChild(item);
    });

    playSound('newMessage');
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Active rooms',
        html: list,
        showConfirmButton: false,
        showCloseButton: true,
        customClass: { popup: 'active-rooms-swal' },
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
}

/**
 * Leave this room and join another one in the same tab, keeping name and audio/video state
 * @param {string} targetRoom room id
 */
async function switchToRoom(targetRoom) {
    if (!targetRoom || targetRoom === roomId || isLeavingRoom) return;
    const result = await Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Leave this room and join the selected one?',
        showDenyButton: true,
        confirmButtonText: 'Join',
        denyButtonText: 'Stay',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
    if (!result.isConfirmed) return;
    exitRoom(getBreakoutRoomURL(targetRoom));
}

/**
 * Mute or Hide specific peer
 * @param {string} peer_id socket.id
 * @param {string} element type audio/video/screen
 */
function disablePeer(peer_id, element) {
    if (!thereArePeerConnections()) {
        return toastMessage('info', 'No participants detected');
    }
    let text, imageUrl, title, confirmButtonText;

    switch (element) {
        case 'audio':
            imageUrl = images.audioOff;
            title = 'Mute this participant?';
            text = "Once muted, you won't be able to unmute them, but they can unmute themselves at any time.";
            confirmButtonText = 'Mute';
            break;
        case 'video':
            title = 'Hide this participant?';
            imageUrl = images.videoOff;
            text = "Once hided, you won't be able to unhide them, but they can unhide themselves at any time.";
            confirmButtonText = 'Hide';
            break;
        case 'screen':
            title = 'Stop screen sharing?';
            imageUrl = images.screenOff;
            text = "Once stopped, you wan't be able to start then, but they can start screen themselves at any time.";
            confirmButtonText = 'Stop';
            break;
        default:
            break;
    }

    Swal.fire({
        background: swBg,
        position: 'center',
        imageUrl: imageUrl,
        title: title,
        text: text,
        showCancelButton: true,
        confirmButtonText: confirmButtonText,
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            switch (element) {
                case 'audio':
                    userLog('toast', 'Mute audio');
                    emitPeerAction(peer_id, 'muteAudio');
                    break;
                case 'video':
                    userLog('toast', 'Hide video');
                    emitPeerAction(peer_id, 'hideVideo');
                    break;
                case 'screen':
                    userLog('toast', 'Stop screen');
                    emitPeerAction(peer_id, 'stopScreen');
                    break;
                default:
                    break;
            }
        }
    });
}

/**
 * Handle Room action
 * @param {object} config data
 * @param {boolean} emit data to signaling server
 */
function handleRoomAction(config, emit = false) {
    const { action } = config;
    if (emit) {
        const thisConfig = {
            room_id: roomId,
            peer_id: myPeerId,
            peer_name: myPeerName,
            peer_uuid: myPeerUUID,
            action: action,
            password: null,
        };
        switch (action) {
            case 'lock':
                playSound('newMessage');

                Swal.fire({
                    allowOutsideClick: false,
                    allowEscapeKey: false,
                    showCancelButton: true,
                    background: swBg,
                    imageUrl: images.locked,
                    title: 'Lock room',
                    input: 'text',
                    inputPlaceholder: 'Set Room password',
                    confirmButtonText: 'Lock room',
                    cancelButtonText: 'Cancel',
                    showClass: { popup: 'animate__animated animate__fadeInDown' },
                    hideClass: { popup: 'animate__animated animate__fadeOutUp' },
                    inputValidator: (pwd) => {
                        if (!pwd) return 'Please enter the Room password';
                        thisRoomPassword = pwd;
                    },
                }).then((result) => {
                    if (result.isConfirmed) {
                        thisConfig.password = thisRoomPassword;
                        sendToServer('roomAction', thisConfig);
                        handleRoomStatus(thisConfig);
                    }
                });
                break;
            case 'unlock':
                sendToServer('roomAction', thisConfig);
                handleRoomStatus(thisConfig);
                break;
            case 'joinLockOn':
            case 'joinLockOff':
            case 'lobbyOn':
            case 'lobbyOff':
                sendToServer('roomAction', thisConfig);
                handleRoomStatus(thisConfig);
                break;
            default:
                break;
        }
    } else {
        // data coming from signaling server
        handleRoomStatus(config);
    }
}

/**
 * Handle room status
 * @param {object} config data
 */
function handleRoomStatus(config) {
    const { action, peer_name, password } = config;

    switch (action) {
        case 'lock':
            playSound('locked');
            userLog('toast', `${icons.user} ${peer_name} \n has 🔒 LOCKED the room by password`, 'top', 6000);
            elemDisplay(lockRoomBtn, false);
            elemDisplay(unlockRoomBtn, true);
            isRoomLocked = true;
            screenReaderAccessibility.announceMessage(`${peer_name} locked the room`);
            break;
        case 'unlock':
            userLog('toast', `${icons.user} ${peer_name} \n has 🔓 UNLOCKED the room`, 'top', 6000);
            elemDisplay(unlockRoomBtn, false);
            elemDisplay(lockRoomBtn, true);
            isRoomLocked = false;
            screenReaderAccessibility.announceMessage(`${peer_name} unlocked the room`);
            break;
        case 'checkPassword':
            isRoomLocked = true;
            password == 'OK' ? joinToChannel() : handleRoomLocked();
            break;
        case 'joinLockOn':
            playSound('locked');
            userLog(
                'toast',
                `${icons.user} ${peer_name} \n has 🔒 LOCKED the room, no new participants can join`,
                'top',
                6000
            );
            isJoinLocked = true;
            updateJoinLockButtons();
            screenReaderAccessibility.announceMessage(`${peer_name} locked the room for new participants`);
            break;
        case 'joinLockOff':
            userLog(
                'toast',
                `${icons.user} ${peer_name} \n has 🔓 UNLOCKED the room, new participants can join`,
                'top',
                6000
            );
            isJoinLocked = false;
            updateJoinLockButtons();
            screenReaderAccessibility.announceMessage(`${peer_name} unlocked the room for new participants`);
            break;
        case 'lobbyOn':
            playSound('locked');
            userLog(
                'toast',
                `${icons.user} ${peer_name} \n has enabled the lobby, new guests wait to be admitted`,
                'top',
                6000
            );
            isLobbyEnabled = true;
            updateLobbyButtons();
            screenReaderAccessibility.announceMessage(`${peer_name} enabled the lobby`);
            break;
        case 'lobbyOff':
            userLog(
                'toast',
                `${icons.user} ${peer_name} \n has disabled the lobby, new guests join directly`,
                'top',
                6000
            );
            isLobbyEnabled = false;
            updateLobbyButtons();
            screenReaderAccessibility.announceMessage(`${peer_name} disabled the lobby`);
            break;
        default:
            break;
    }
}

/**
 * Show the lobby on or lobby off button according to the current room state (presenters only)
 */
function updateLobbyButtons() {
    const canManage = buttons.settings.showLobbyBtn && isPresenter;
    elemDisplay(lobbyOnBtn, canManage && !isLobbyEnabled);
    elemDisplay(lobbyOffBtn, canManage && isLobbyEnabled);
}

/**
 * Ask the presenter to confirm turning the lobby off, everyone waiting is let in
 */
function confirmLobbyOff() {
    if (!roomLobby?.size) return handleRoomAction({ action: 'lobbyOff' }, true);

    playSound('newMessage');
    Swal.fire({
        background: swBg,
        imageUrl: images.locked,
        title: 'Disable lobby?',
        text: translateDialogText('Everyone waiting in the lobby ({count}) will join the room.').replace(
            '{count}',
            roomLobby.size
        ),
        showCancelButton: true,
        confirmButtonText: 'Disable lobby',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) handleRoomAction({ action: 'lobbyOff' }, true);
    });
}

/**
 * Presenters: panel with the guests waiting in the lobby
 */
function setupRoomLobby() {
    roomLobby = new RoomLobby({
        elements: {
            panel: getId('lobbyPanel'),
            count: getId('lobbyCount'),
            toggleBtn: getId('lobbyToggleBtn'),
            list: getId('lobbyList'),
            acceptAllBtn: getId('lobbyAcceptAllBtn'),
            rejectAllBtn: getId('lobbyRejectAllBtn'),
        },
        send: (action, peer_id) =>
            sendToServer('lobby', {
                room_id: roomId,
                peer_name: myPeerName,
                peer_uuid: myPeerUUID,
                action,
                peer_id,
            }),
        getAvatar: (peer) => {
            const name = peer.peer_name || 'Guest';
            if (isValidAvatarURL(peer.peer_avatar)) return peer.peer_avatar;
            return isValidEmail(name) ? genGravatar(name) : genAvatarSvg(name, 32);
        },
        onNewPeers: (peers) => {
            playSound('notify');
            const message =
                peers.length === 1
                    ? roomLobby.t('{name} is waiting in the lobby').replace('{name}', peers[0].peer_name || 'Guest')
                    : roomLobby.t('{count} guests are waiting in the lobby').replace('{count}', peers.length);
            userLog('toast', `${icons.user} ${message}`, 'top', 6000);
            screenReaderAccessibility.announceMessage(message);
        },
    });
}

/**
 * Lobby message from the signaling server
 * @param {object} data { action, peers? }
 */
function handleLobby(data) {
    switch (data?.action) {
        case 'list':
            if (isPresenter) roomLobby?.update(data.peers);
            break;
        case 'waiting':
            showLobbyWaiting();
            break;
        case 'admitted':
            closeLobbyWaiting();
            userLog('toast', 'The host let you in', 'top', 4000);
            break;
        case 'rejected':
            handleLobbyRejected();
            break;
        default:
            break;
    }
}

/**
 * Guest: waiting for a presenter to let it in
 */
function showLobbyWaiting() {
    isWaitingInLobby = true;
    playSound('notify');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: 'center',
        icon: 'info',
        iconHtml: '<i class="fas fa-user-clock"></i>',
        title: 'Waiting in the lobby',
        text: 'The host will let you in soon. Please wait...',
        showConfirmButton: false,
        showCancelButton: true,
        cancelButtonText: 'Leave',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (isWaitingInLobby && result.dismiss === Swal.DismissReason.cancel) {
            isWaitingInLobby = false;
            openURL('/newcall');
        }
    });
}

function closeLobbyWaiting() {
    if (!isWaitingInLobby) return;
    isWaitingInLobby = false;
    Swal.close();
}

/**
 * Guest: a presenter rejected the request to join
 */
function handleLobbyRejected() {
    isWaitingInLobby = false;
    playSound('alert');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: 'center',
        imageUrl: images.forbidden,
        title: 'Request denied',
        text: 'The host did not let you join this room.',
        confirmButtonText: 'Ok',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        openURL('/newcall');
    });
}

/**
 * Show the join lock or join unlock button according to the current room state
 */
function updateJoinLockButtons() {
    const canLock = buttons.settings.showJoinLockBtn && (isPresenter || !isRulesActive);
    elemDisplay(joinLockBtn, canLock && !isJoinLocked);
    elemDisplay(joinUnlockBtn, canLock && isJoinLocked);
}

/**
 * Ask the presenter to confirm the room lock/unlock for new participants
 * @param {boolean} lock true to lock the room, false to unlock it
 */
function confirmJoinLock(lock) {
    playSound('newMessage');

    Swal.fire({
        background: swBg,
        imageUrl: images.locked,
        title: lock ? 'Lock room?' : 'Unlock room?',
        text: lock
            ? 'Are you sure you want to lock the room? No new participants will be able to join from now on.'
            : 'Are you sure you want to unlock the room? New participants will be able to join again.',
        showCancelButton: true,
        confirmButtonText: lock ? 'Lock room' : 'Unlock room',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) handleRoomAction({ action: lock ? 'joinLockOn' : 'joinLockOff' }, true);
    });
}

/**
 * The room is locked by the host, new participants are not allowed to join
 */
function handleRoomJoinLocked() {
    playSound('alert');

    console.log('Room is Locked for new participants');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: 'center',
        imageUrl: images.locked,
        title: 'Oops, Room is Locked',
        text: 'The host has locked the room, new participants are not allowed to join.',
        confirmButtonText: `Ok`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        openURL('/newcall');
    });
}

/**
 * A presenter banned you from this room, can't join it again
 */
function handleRoomBanned() {
    playSound('eject');

    console.log('Banned from this room');
    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: 'center',
        imageUrl: images.banned,
        imageWidth: 128,
        imageHeight: 128,
        title: 'Oops, You are banned',
        text: 'A presenter banned you from this room, you are not allowed to join it again.',
        confirmButtonText: `Ok`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        openURL('/newcall');
    });
}

/**
 * Room is locked you provide a wrong password, can't access!
 */
function handleRoomLocked() {
    playSound('eject');

    console.log('Room is Locked, try with another one');
    Swal.fire({
        allowOutsideClick: false,
        background: swBg,
        position: 'center',
        imageUrl: images.locked,
        title: 'Oops, Wrong Room Password',
        text: 'The room is locked, try with another one.',
        showDenyButton: false,
        confirmButtonText: `Ok`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) openURL('/newcall');
    });
}

/**
 * Try to unlock the room by providing a valid password
 */
function handleUnlockTheRoom() {
    playSound('alert');

    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        imageUrl: images.locked,
        title: 'Oops, Room is Locked',
        input: 'text',
        inputPlaceholder: 'Enter the Room password',
        confirmButtonText: `OK`,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        inputValidator: (pwd) => {
            if (!pwd) return 'Please enter the Room password';
            thisRoomPassword = pwd;
        },
    }).then(() => {
        const config = {
            room_id: roomId,
            peer_name: myPeerName,
            action: 'checkPassword',
            password: thisRoomPassword,
        };
        sendToServer('roomAction', config);
        elemDisplay(lockRoomBtn, false);
        elemDisplay(unlockRoomBtn, true);
    });
}

/**
 * Handle whiteboard toggle
 */
function handleWhiteboardToggle() {
    const action = wbIsOpen ? 'close' : 'open';
    thereArePeerConnections() ? whiteboardAction(getWhiteboardAction(action)) : toggleWhiteboard();
}

/**
 * Toggle Lock/Unlock whiteboard
 */
function toggleLockUnlockWhiteboard() {
    wbIsLock = !wbIsLock;

    const btnToShow = wbIsLock ? whiteboardUnlockBtn : whiteboardLockBtn;
    const btnToHide = wbIsLock ? whiteboardLockBtn : whiteboardUnlockBtn;
    const btnColor = wbIsLock ? 'red' : 'white';
    const action = wbIsLock ? 'lock' : 'unlock';

    elemDisplay(btnToShow, true, 'flex');
    elemDisplay(btnToHide, false);
    setColor(whiteboardUnlockBtn, btnColor);

    whiteboardAction(getWhiteboardAction(action));

    userLog(
        'switch',
        wbIsLock
            ? 'The whiteboard is locked. \n The participants cannot interact with it.'
            : 'The whiteboard is unlocked. \n The participants can interact with it.',
        undefined,
        undefined,
        wbIsLock
    );
    if (wbIsLock) {
        playSound('locked');
    }
}

/**
 * Whiteboard: Show-Hide
 */
function toggleWhiteboard() {
    if (!wbIsOpen) {
        playSound('newMessage');
        // Hide the extra settings dropdown when opening the whiteboard (mobile only)
        if (isMobileDevice && settingsExtraMenu) {
            settingsExtraMenu.classList.remove('show');
            settingsExtraMenu.classList.add('hidden');
        }
    }

    if (wbIsBgTransparent) setTheme();

    // A pinned board leaves the video layout before closing
    if (wbIsOpen && wbIsPinned) unpinWhiteboard();

    whiteboard.classList.toggle('show');

    centerWhiteboard();

    wbIsOpen = !wbIsOpen;
    // Window resizes are ignored while the board is closed: fit it to the current viewport on open
    if (wbIsOpen) setupWhiteboardCanvasSize();
    // Desktop opens the board pinned (videos stay visible beside it); phones keep the floating popup
    if (wbIsOpen && !isMobileDevice && !wbIsPinned) pinWhiteboard(true);
    screenReaderAccessibility.announceMessage(wbIsOpen ? 'Whiteboard opened' : 'Whiteboard closed');
}

/**
 * Whiteboard: setup
 */
function setupWhiteboard() {
    setupWhiteboardCanvas();
    setupWhiteboardCanvasSize();
    setupWhiteboardLocalListeners();
    setupWhiteboardShortcuts();
    setupWhiteboardViewport();
    setupWhiteboardDragAndDrop();
    setupWhiteboardResizeListener();
    setupWhiteboardResponsiveActions();
    setupWhiteboardPin();
}

/**
 * Move secondary actions into the dropdown when toolbar space is limited.
 */
function setupWhiteboardResponsiveActions() {
    const compactToolbar = window.matchMedia('(max-width: 768px)');
    const responsiveActions = Array.from(whiteboardOptions.querySelectorAll('.whiteboard-responsive-action'));
    const actionAnchors = responsiveActions.map((button) => {
        const anchor = document.createComment(`${button.id}-anchor`);
        button.before(anchor);
        return [button, anchor];
    });

    const updateResponsiveActions = (event) => {
        actionAnchors.forEach(([button, anchor]) => {
            event.matches ? whiteboardResponsiveActionsMenu.appendChild(button) : anchor.after(button);
        });
    };

    updateResponsiveActions(compactToolbar);
    compactToolbar.addEventListener('change', updateResponsiveActions);
}

/**
 * Keep the dropdown inside both the rendered whiteboard and the viewport.
 */
function updateWhiteboardDropdownMaxHeight() {
    const menuTop = whiteboardDropdownMenu.getBoundingClientRect().top;
    const boundary = Math.min(whiteboard.getBoundingClientRect().bottom, window.innerHeight);
    const availableHeight = Math.max(0, Math.floor(boundary - menuTop - 8));
    whiteboardDropdownMenu.style.setProperty('--whiteboard-dropdown-max-height', `${availableHeight}px`);
}

/**
 * Whiteboard: setup resize listener for responsive behavior
 */
function setupWhiteboardResizeListener() {
    let resizeFrame;
    let lastWidth = window.innerWidth;
    let isResizePending = false;
    window.addEventListener('resize', () => {
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => {
            const isWidthChanged = window.innerWidth !== lastWidth;
            lastWidth = window.innerWidth;
            if (wbCanvas && wbIsOpen) {
                // The on-screen keyboard only changes the height: keep the board steady while typing on it
                if (!isWidthChanged && wbCanvas.getActiveObject()?.isEditing) {
                    isResizePending = true;
                } else {
                    isResizePending = false;
                    setupWhiteboardCanvasSize();
                }
            }
            if (whiteboardDropdownMenu.style.display === 'block') {
                updateWhiteboardDropdownMaxHeight();
            }
        });
    });
    wbCanvas?.on('text:editing:exited', () => {
        if (!isResizePending) return;
        isResizePending = false;
        if (wbIsOpen) setupWhiteboardCanvasSize();
    });
    // Also handle orientation change for mobile devices
    window.addEventListener('orientationchange', () => {
        setTimeout(() => {
            if (wbCanvas && wbIsOpen) {
                setupWhiteboardCanvasSize();
            }
        }, 300);
    });
}

/**
 * Whiteboard: draw the grid, every wbGridSize scene units (coarser when zoomed out), 1px on screen whatever the zoom
 * @param {CanvasRenderingContext2D} ctx lower canvas context
 */
function wbDrawGrid(ctx) {
    const vpt = wbCanvas.viewportTransform;
    let step = wbGridSize;
    while (step * vpt[0] < 10) step *= 5;
    const size = step * vpt[0];
    const width = wbCanvas.getWidth();
    const height = wbCanvas.getHeight();
    const startX = ((vpt[4] % size) + size) % size;
    const startY = ((vpt[5] % size) + size) % size;

    ctx.save();
    ctx.strokeStyle = wbStroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= width; x += size) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, height);
    }
    for (let y = startY; y <= height; y += size) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(width, Math.round(y) + 0.5);
    }
    ctx.stroke();
    ctx.restore();
}

/**
 * Whiteboard: toggle grid (local view preference, like zoom: not synced and not part of the board)
 */
function toggleCanvasGrid() {
    wbGridVisible = !wbGridVisible;
    setWhiteboardControlState(whiteboardGridBtn, wbGridVisible);
    wbCanvas.requestRenderAll();
}

/**
 * Whiteboard: setup canvas
 */
function setupWhiteboardCanvas() {
    // Sync sends toObject(), which rounds numbers to NUM_FRACTION_DIGITS (2 by default):
    // a scale like 0.6667 would arrive as 0.67 and objects would drift in size between peers
    fabric.Object.NUM_FRACTION_DIGITS = 4;
    wbCanvas = new fabric.Canvas('wbCanvas');
    wbCanvas.freeDrawingBrush.color = '#FFFFFF';
    wbCanvas.freeDrawingBrush.width = 3;
    // The grid is a screen-space background: drawn after the background color, never a board object
    const renderBackground = wbCanvas._renderBackground.bind(wbCanvas);
    wbCanvas._renderBackground = (ctx) => {
        renderBackground(ctx);
        if (wbGridVisible && !wbIsExporting) wbDrawGrid(ctx);
    };
    whiteboardIsPencilMode(true);
}

/**
 * Whiteboard: the popup fills the viewport (or the pinned area) and the canvas fills the popup;
 * the view (zoom/pan) is per user
 */
function setupWhiteboardCanvasSize() {
    // Space around the canvas (padding, border, header), measured so it follows the CSS breakpoints
    const chrome = getWhiteboardChromeSize();
    const margin = 20;
    const host = wbGetPinnedHostSize();
    const popupWidth = Math.max(chrome.width + 1, host ? host.width : window.innerWidth - margin);
    const popupHeight = Math.max(chrome.height + 1, host ? host.height : window.innerHeight - margin);
    const canvasWidth = Math.floor(popupWidth - chrome.width);
    const canvasHeight = Math.floor(popupHeight - chrome.height);
    const prevWidth = wbCanvas.getWidth();
    const prevHeight = wbCanvas.getHeight();

    wbCanvas.setDimensions({ width: canvasWidth, height: canvasHeight });
    setWhiteboardSize(canvasWidth + chrome.width, canvasHeight + chrome.height);
    centerWhiteboard();
    wbCanvas.calcOffset();

    if (wbIsViewportCustom) {
        // Keep what is at the center of the view where it is, at the same zoom
        const vpt = wbCanvas.viewportTransform.slice();
        vpt[4] += (canvasWidth - prevWidth) / 2;
        vpt[5] += (canvasHeight - prevHeight) / 2;
        wbSetViewport(vpt);
    } else {
        wbFitBoard();
    }
}

/**
 * Whiteboard: space the popup needs around the canvas (padding, border, header)
 * @returns {{width: number, height: number}}
 */
function getWhiteboardChromeSize() {
    const px = (value) => parseFloat(value) || 0;
    const style = getComputedStyle(whiteboard);
    const width =
        px(style.paddingLeft) + px(style.paddingRight) + px(style.borderLeftWidth) + px(style.borderRightWidth);
    let height =
        px(style.paddingTop) + px(style.paddingBottom) + px(style.borderTopWidth) + px(style.borderBottomWidth);
    const canvasArea = wbCanvas.wrapperEl?.parentElement;
    if (wbIsOpen && canvasArea?.offsetTop > 0) {
        height += canvasArea.offsetTop - px(style.paddingTop);
    } else {
        // Hidden: nothing to measure yet, it is measured again when the board opens
        height += isMobileDevice ? 40 : 60;
    }
    return { width, height };
}

/**
 * Whiteboard: center on screen
 */
function centerWhiteboard() {
    if (whiteboard) {
        // Force reflow to ensure centering is applied
        whiteboard.style.top = '50%';
        whiteboard.style.left = '50%';
        whiteboard.style.transform = 'translate(-50%, -50%)';
    }
}

/**
 * Whiteboard: setup size
 * @param {string} w width
 * @param {string} h height
 */
function setWhiteboardSize(w, h) {
    setSP('--wb-width', w);
    setSP('--wb-height', h);
}

/**
 * Whiteboard pin: content size of the pinned area
 * @returns {{width: number, height: number}|null} null when the board floats
 */
function wbGetPinnedHostSize() {
    const host = wbIsPinned ? whiteboard.parentElement : null;
    if (!host) return null;
    const style = getComputedStyle(host);
    const px = (value) => parseFloat(value) || 0;
    return {
        width: host.clientWidth - px(style.paddingLeft) - px(style.paddingRight),
        height: host.clientHeight - px(style.paddingTop) - px(style.paddingBottom),
    };
}

/**
 * Whiteboard pin: the board pins like a video tile (pinnedVideoPlayerId 'whiteboard', pin button
 * 'whiteboard__pin'), so the room's pin logic (switching pins, view modes) moves it in and out of the layout
 */
function setupWhiteboardPin() {
    const pinButton = getId('whiteboard__pin');
    setTippy(pinButton, 'Toggle pin', 'bottom');
    pinButton.addEventListener('click', () => (wbIsPinned ? unpinWhiteboard() : pinWhiteboard()));

    let resizeFrame;
    new ResizeObserver(() => {
        if (!wbIsPinned) return;
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(() => wbIsPinned && setupWhiteboardCanvasSize());
    }).observe(videoPinMediaContainer);
}

/**
 * Whiteboard pin: move the board into the pinned area of the video layout
 */
function pinWhiteboard(silent = false) {
    if (!silent && !isPinSoundMuted) playSound('click');
    if (!wbIsOpen) toggleWhiteboard();
    // Switch pin: the currently pinned tile goes back to the grid
    if (isVideoPinned && pinnedVideoPlayerId) {
        if (typeof restorePinnedVideoToGrid === 'function') restorePinnedVideoToGrid();
        isVideoPinned = false;
    }
    wbHome = { parent: whiteboard.parentNode, next: whiteboard.nextSibling };
    isVideoPinned = true;
    toggleVideoPin(participantViewMode.value?.startsWith('speaker-') ? participantViewMode.value : 'speaker-left');
    videoPinMediaContainer.appendChild(whiteboard);
    elemDisplay(videoPinMediaContainer, true, 'block');
    pinnedVideoPlayerId = 'whiteboard';
    pinnedVideoPinButtonId = 'whiteboard__pin';
    restorePinnedVideoToGrid = restoreWhiteboardHome;
    wbIsPinned = true;
    whiteboard.classList.add('whiteboard-pinned');
    setWhiteboardControlState(getId('whiteboard__pin'), true);
    adaptAspectRatio();
    setupWhiteboardCanvasSize();
}

/**
 * Whiteboard pin: back to a floating popup, leaving the video layout
 */
function unpinWhiteboard() {
    if (!isPinSoundMuted) playSound('click');
    restoreWhiteboardHome();
    removeVideoPinMediaContainer(null, true);
    if (!isApplyingParticipantViewMode) setParticipantViewMode('grid', true, false);
    adaptAspectRatio();
}

/**
 * Whiteboard pin: restore the floating popup (still open)
 */
function restoreWhiteboardHome() {
    if (!wbIsPinned) return;
    wbIsPinned = false;
    whiteboard.classList.remove('whiteboard-pinned');
    if (wbHome?.parent) wbHome.parent.insertBefore(whiteboard, wbHome.next);
    wbHome = null;
    setWhiteboardControlState(getId('whiteboard__pin'), false);
    centerWhiteboard();
    if (wbIsOpen) setupWhiteboardCanvasSize();
}

/**
 * Whiteboard viewport: clamp a zoom level to the allowed range
 * @param {number} zoom
 * @returns {number}
 */
function wbClampZoom(zoom) {
    return Math.min(wbMaxZoom, Math.max(wbMinZoom, zoom));
}

/**
 * Whiteboard viewport: transform that fits a scene rect, centered, into a canvas of the given size
 * @returns {number[]} viewport transform
 */
function wbGetFitTransform(rect, width, height, padding = 0, maxZoom = wbMaxZoom) {
    const zoom = wbClampZoom(
        Math.min(maxZoom, (width - padding * 2) / rect.width, (height - padding * 2) / rect.height)
    );
    return [
        zoom,
        0,
        0,
        zoom,
        (width - rect.width * zoom) / 2 - rect.left * zoom,
        (height - rect.height * zoom) / 2 - rect.top * zoom,
    ];
}

/**
 * Whiteboard viewport: transform at a new zoom, keeping the scene point under the given canvas point fixed
 * @returns {number[]} viewport transform
 */
function wbGetZoomTransform(vpt, point, zoom) {
    const sceneX = (point.x - vpt[4]) / vpt[0];
    const sceneY = (point.y - vpt[5]) / vpt[3];
    return [zoom, 0, 0, zoom, point.x - sceneX * zoom, point.y - sceneY * zoom];
}

function wbGetBoardRect() {
    return { left: 0, top: 0, width: wbReferenceWidth, height: wbReferenceHeight };
}

/**
 * Whiteboard: scene bounds of all board objects
 * @returns {object|null} rect, or null when the board is empty
 */
function wbGetContentRect() {
    const objects = wbCanvas.getObjects().filter((obj) => obj.visible !== false);
    if (!objects.length) return null;
    const bounds = objects.map((obj) => obj.getBoundingRect(true, true));
    const left = Math.min(...bounds.map((b) => b.left));
    const top = Math.min(...bounds.map((b) => b.top));
    const right = Math.max(...bounds.map((b) => b.left + b.width));
    const bottom = Math.max(...bounds.map((b) => b.top + b.height));
    return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

/**
 * Whiteboard viewport: apply a view and refresh what depends on it
 * @param {number[]} vpt viewport transform
 * @param {boolean} isCustom false when it is the default fitted board view
 */
function wbSetViewport(vpt, isCustom = true) {
    wbCanvas.setViewportTransform(vpt);
    wbIsViewportCustom = isCustom;
    wbRepositionParticipantLabels();
    const active = wbCanvas.getActiveObject();
    active ? wbShowAuthorLabel(active) : wbHideAuthorLabel();
    wbUpdateZoomLabel();
}

/**
 * Whiteboard viewport: 100% = the whole reference board fits the view, on every device
 */
function wbUpdateZoomLabel() {
    if (!whiteboardZoomResetBtn) return;
    const fitZoom = wbGetFitTransform(wbGetBoardRect(), wbCanvas.getWidth(), wbCanvas.getHeight())[0];
    whiteboardZoomResetBtn.textContent = `${Math.round((wbCanvas.getZoom() / fitZoom) * 100)}%`;
}

function wbFitBoard() {
    wbSetViewport(wbGetFitTransform(wbGetBoardRect(), wbCanvas.getWidth(), wbCanvas.getHeight()), false);
}

function wbZoomToContent() {
    const content = wbGetContentRect();
    if (!content) return wbFitBoard();
    // Never magnify small content beyond its real size
    wbSetViewport(wbGetFitTransform(content, wbCanvas.getWidth(), wbCanvas.getHeight(), 40, 1));
}

function wbZoomBy(factor, point) {
    const vpt = wbCanvas.viewportTransform;
    const center = point || { x: wbCanvas.getWidth() / 2, y: wbCanvas.getHeight() / 2 };
    wbSetViewport(wbGetZoomTransform(vpt, center, wbClampZoom(vpt[0] * factor)));
}

function wbPanBy(dx, dy) {
    const vpt = wbCanvas.viewportTransform.slice();
    vpt[4] += dx;
    vpt[5] += dy;
    wbSetViewport(vpt);
}

function wbGetCanvasPointFromClient(clientX, clientY) {
    const rect = wbCanvas.upperCanvasEl.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
}

function wbIsTyping() {
    const el = document.activeElement;
    return (
        Boolean(wbCanvas?.getActiveObject()?.isEditing) ||
        Boolean(el?.isContentEditable) ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(el?.tagName)
    );
}

/**
 * Whiteboard: a second finger turns a touch into a pinch/pan, drop what the first finger started
 * (stroke, drag, rubber band)
 */
function wbCancelCanvasInteraction() {
    if (wbCanvas._isCurrentlyDrawing) {
        wbCanvas._isCurrentlyDrawing = false;
        wbCanvas.freeDrawingBrush._reset?.();
    }
    const transform = wbCanvas._currentTransform;
    if (transform?.target && transform.original) {
        const { left, top, scaleX, scaleY, angle, skewX, skewY, flipX, flipY } = transform.original;
        transform.target.set({ left, top, scaleX, scaleY, angle, skewX, skewY, flipX, flipY });
        transform.target.setCoords();
    }
    wbCanvas._currentTransform = null;
    wbCanvas._groupSelector = null;
    wbCanvas.clearContext(wbCanvas.contextTop);
    wbIsDrawing = false;
    wbCanvas.requestRenderAll();
}

/**
 * Whiteboard viewport: wheel, keyboard, Space/middle-drag and two-finger zoom/pan
 */
function setupWhiteboardViewport() {
    const area = wbCanvas.wrapperEl;

    // Wheel pans, Ctrl/Cmd + wheel (and trackpad pinch) zooms at the pointer
    area.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? wbCanvas.getHeight() : 1;
            const dx = e.deltaX * unit;
            const dy = e.deltaY * unit;
            if (e.ctrlKey || e.metaKey) {
                const step = Math.max(-50, Math.min(50, dy));
                return wbZoomBy(Math.exp(-step * 0.005), wbGetCanvasPointFromClient(e.clientX, e.clientY));
            }
            if (e.shiftKey && !dx) return wbPanBy(-dy, 0);
            wbPanBy(-dx, -dy);
        },
        { passive: false }
    );

    // Middle button or Space + drag pans (captured before fabric starts drawing/selecting)
    let pan = null;
    area.addEventListener(
        'mousedown',
        (e) => {
            if (e.button !== 1 && !(e.button === 0 && wbSpacePanState)) return;
            e.preventDefault();
            e.stopPropagation();
            pan = { x: e.clientX, y: e.clientY };
            wbCanvas.setCursor('grabbing');
        },
        true
    );
    window.addEventListener('mousemove', (e) => {
        if (!pan) return;
        wbPanBy(e.clientX - pan.x, e.clientY - pan.y);
        pan = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('mouseup', () => {
        if (!pan) return;
        pan = null;
        wbCanvas.setCursor(wbSpacePanState ? 'grab' : wbCanvas.defaultCursor);
    });

    const endSpacePan = () => {
        if (!wbSpacePanState) return;
        wbCanvas.set(wbSpacePanState);
        wbSpacePanState = null;
        wbCanvas.setCursor(wbCanvas.defaultCursor);
    };
    document.addEventListener('keydown', (e) => {
        if (!wbIsOpen || wbIsTyping()) return;
        const isCmdOrCtrl = (e.ctrlKey || e.metaKey) && !e.altKey;
        if (e.code === 'Space' && !isPushToTalkActive) {
            // Push-to-talk owns Space when enabled (wheel and middle-drag still pan)
            e.preventDefault();
            if (wbSpacePanState) return;
            const { isDrawingMode, selection, skipTargetFind, defaultCursor, hoverCursor } = wbCanvas;
            wbSpacePanState = { isDrawingMode, selection, skipTargetFind, defaultCursor, hoverCursor };
            wbCanvas.set({
                isDrawingMode: false,
                selection: false,
                skipTargetFind: true,
                defaultCursor: 'grab',
                hoverCursor: 'grab',
            });
            wbCanvas.setCursor('grab');
        } else if (isCmdOrCtrl && ['=', '+'].includes(e.key)) {
            e.preventDefault();
            wbZoomBy(1.2);
        } else if (isCmdOrCtrl && ['-', '_'].includes(e.key)) {
            e.preventDefault();
            wbZoomBy(1 / 1.2);
        } else if (isCmdOrCtrl && e.key === '0') {
            e.preventDefault();
            wbFitBoard();
        } else if (e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'Digit1') {
            e.preventDefault();
            wbZoomToContent();
        }
    });
    document.addEventListener('keyup', (e) => {
        if (e.code !== 'Space' || !wbSpacePanState) return;
        e.preventDefault();
        endSpacePan();
    });
    window.addEventListener('blur', endSpacePan);

    // Two fingers: pinch to zoom and drag to pan, never drawing
    let gesture = null;
    const readGesture = (e) => {
        const [a, b] = [e.touches[0], e.touches[1]].map((t) => wbGetCanvasPointFromClient(t.clientX, t.clientY));
        return {
            center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
            distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
            vpt: wbCanvas.viewportTransform.slice(),
        };
    };
    const onTouchStart = (e) => {
        if (e.touches.length < 2) return;
        e.preventDefault();
        e.stopPropagation();
        if (!gesture) wbCancelCanvasInteraction();
        gesture = readGesture(e);
    };
    const onTouchMove = (e) => {
        if (!gesture) return;
        e.preventDefault();
        e.stopPropagation();
        if (e.touches.length < 2) return;
        const { center, distance } = readGesture(e);
        const zoom = wbClampZoom((gesture.vpt[0] * distance) / gesture.distance);
        const vpt = wbGetZoomTransform(gesture.vpt, gesture.center, zoom);
        vpt[4] += center.x - gesture.center.x;
        vpt[5] += center.y - gesture.center.y;
        wbSetViewport(vpt);
    };
    const onTouchEnd = (e) => {
        if (!gesture) return;
        if (e.touches.length >= 2) {
            gesture = readGesture(e);
            e.stopPropagation();
        } else if (e.touches.length === 1) {
            // Keep the remaining finger from drawing until every finger is lifted
            e.stopPropagation();
        } else {
            // The last touchend reaches fabric so it resets its own touch state
            gesture = null;
        }
    };
    area.addEventListener('touchstart', onTouchStart, { capture: true, passive: false });
    area.addEventListener('touchmove', onTouchMove, { capture: true, passive: false });
    area.addEventListener('touchend', onTouchEnd, true);
    area.addEventListener('touchcancel', onTouchEnd, true);
}

/**
 * Set whiteboard background color
 * @param {string} color whiteboard bg
 */
function setWhiteboardBgColor(color) {
    const config = {
        room_id: roomId,
        peer_name: myPeerName,
        action: 'bgcolor',
        color: color,
    };
    whiteboardAction(config);
}

/**
 * Reset all whiteboard mode
 */
function whiteboardResetAllMode() {
    whiteboardIsPencilMode(false);
    whiteboardIsVanishingMode(false);
    whiteboardIsObjectMode(false);
    whiteboardIsEraserMode(false);
}

/**
 * Set whiteboard Pencil mode
 */
function whiteboardIsPencilMode(status) {
    wbCanvas.isDrawingMode = status;
    wbIsPencil = status;
    setWhiteboardControlState(whiteboardPencilBtn, wbIsPencil);
}

/**
 * Set whiteboard Vanishing mode
 */
function whiteboardIsVanishingMode(status) {
    wbCanvas.isDrawingMode = status;
    wbIsVanishing = status;
    wbCanvas.freeDrawingBrush.color = wbIsVanishing ? 'yellow' : wbDrawingColorEl.value;
    setWhiteboardControlState(whiteboardVanishingBtn, wbIsVanishing);
}

/**
 * Set whiteboard Object mode
 */
function whiteboardIsObjectMode(status) {
    wbIsObject = status;
    setWhiteboardControlState(whiteboardObjectBtn, wbIsObject);
}

/**
 * Set whiteboard Eraser mode
 */
function whiteboardIsEraserMode(status) {
    wbIsEraser = status;
    setWhiteboardControlState(whiteboardEraserBtn, wbIsEraser);
}

/**
 * Reflect a whiteboard toggle or mode in its visual and accessible state.
 * @param {HTMLElement} control whiteboard control
 * @param {boolean} isActive whether the control is active
 */
function setWhiteboardControlState(control, isActive) {
    control.classList.toggle('is-active', isActive);
    control.setAttribute('aria-pressed', String(isActive));
}

/**
 * Set color on a specific element.
 * @param {HTMLElement} element target element
 * @param {string} color CSS color value
 */
function setColor(element, color) {
    element.style.color = color;
}

/**
 * Whiteboard: Add object to canvas
 * @param {string} type of object to add
 */
function whiteboardAddObj(type) {
    wbCanvas.freeDrawingBrush.color = wbDrawingColorEl.value;

    switch (type) {
        case 'imgUrl':
            Swal.fire({
                background: swBg,
                title: 'Image URL',
                input: 'text',
                showCancelButton: true,
                confirmButtonText: 'OK',
                showClass: { popup: 'animate__animated animate__fadeInDown' },
                hideClass: { popup: 'animate__animated animate__fadeOutUp' },
            }).then((result) => {
                if (result.isConfirmed) {
                    let wbCanvasImgURL = result.value;
                    if (isImageURL(wbCanvasImgURL)) {
                        fabric.Image.fromURL(wbCanvasImgURL, function (myImg) {
                            wbFitImage(myImg);
                            addWbCanvasObj(myImg);
                        });
                    } else {
                        userLog('error', 'The URL is not a valid image');
                    }
                }
            });
            break;
        case 'imgFile':
            setupFileSelection('Select the image', wbImageInput, renderImageToCanvas);
            break;
        case 'pdfFile':
            setupFileSelection('Select the PDF', wbPdfInput, renderPdfToCanvas);
            break;
        case 'stickyNote':
            createStickyNote();
            break;
        case 'text':
            const text = new fabric.IText('Lorem Ipsum', {
                top: 0,
                left: 0,
                fontFamily: 'Montserrat',
                fill: wbCanvas.freeDrawingBrush.color,
                strokeWidth: wbCanvas.freeDrawingBrush.width,
                stroke: wbCanvas.freeDrawingBrush.color,
            });
            addWbCanvasObj(text);
            break;
        case 'line':
            const line = new fabric.Line([50, 100, 200, 200], {
                top: 0,
                left: 0,
                fill: wbCanvas.freeDrawingBrush.color,
                strokeWidth: wbCanvas.freeDrawingBrush.width,
                stroke: wbCanvas.freeDrawingBrush.color,
            });
            addWbCanvasObj(line);
            break;
        case 'arrow':
            const arrowColor = wbCanvas.freeDrawingBrush.color;
            const arrow = new fabric.Group(
                [
                    new fabric.Line([0, 30, 180, 30], {
                        stroke: arrowColor,
                        strokeWidth: wbCanvas.freeDrawingBrush.width,
                    }),
                    new fabric.Triangle({
                        left: 180,
                        top: 30,
                        width: 24,
                        height: 28,
                        fill: arrowColor,
                        originX: 'center',
                        originY: 'center',
                        angle: 90,
                    }),
                ],
                { left: 100, top: 100 }
            );
            addWbCanvasObj(arrow);
            break;
        case 'circle':
            const circle = new fabric.Circle({
                radius: 50,
                fill: 'transparent',
                stroke: wbCanvas.freeDrawingBrush.color,
                strokeWidth: wbCanvas.freeDrawingBrush.width,
            });
            addWbCanvasObj(circle);
            break;
        case 'rect':
            const rect = new fabric.Rect({
                top: 0,
                left: 0,
                width: 150,
                height: 100,
                fill: 'transparent',
                stroke: wbCanvas.freeDrawingBrush.color,
                strokeWidth: wbCanvas.freeDrawingBrush.width,
            });
            addWbCanvasObj(rect);
            break;
        case 'diamond':
            const diamond = new fabric.Polygon(
                [
                    { x: 75, y: 0 },
                    { x: 150, y: 55 },
                    { x: 75, y: 110 },
                    { x: 0, y: 55 },
                ],
                {
                    left: 100,
                    top: 100,
                    fill: 'transparent',
                    stroke: wbCanvas.freeDrawingBrush.color,
                    strokeWidth: wbCanvas.freeDrawingBrush.width,
                    strokeUniform: true,
                }
            );
            addWbCanvasObj(diamond);
            break;
        case 'triangle':
            const triangle = new fabric.Triangle({
                top: 0,
                left: 0,
                width: 150,
                height: 100,
                fill: 'transparent',
                stroke: wbCanvas.freeDrawingBrush.color,
                strokeWidth: wbCanvas.freeDrawingBrush.width,
            });
            addWbCanvasObj(triangle);
            break;
        case 'frame':
            const frameColor = wbCanvas.freeDrawingBrush.color;
            const frame = new fabric.Group(
                [
                    new fabric.Rect({
                        width: 360,
                        height: 220,
                        fill: 'transparent',
                        stroke: frameColor,
                        strokeWidth: 2,
                        strokeDashArray: [10, 6],
                        strokeUniform: true,
                    }),
                    new fabric.Textbox(window.i18n?.t('Frame title', 'labels') || 'Frame title', {
                        left: 12,
                        top: 10,
                        width: 320,
                        fontSize: 20,
                        fontFamily: 'Montserrat',
                        fill: frameColor,
                    }),
                ],
                { left: 100, top: 100 }
            );
            addWbCanvasObj(frame);
            break;
        default:
            break;
    }
}

/**
 * Whiteboard delte object
 */
function whiteboardDeleteObject() {
    const obj = wbCanvas?.getActiveObject?.();
    if (!obj) return;
    // Ignore if typing in input (unless editing Fabric text)
    const tag = document.activeElement?.tagName;
    if ((tag === 'INPUT' || tag === 'TEXTAREA') && !obj.isEditing) return;
    if (obj.isEditing && obj.exitEditing) obj.exitEditing();
    whiteboardEraseObject();
    return;
}

/**
 * Whiteboard erase object
 */
function whiteboardEraseObject() {
    if (wbCanvas && typeof wbCanvas.getActiveObjects === 'function') {
        const activeObjects = wbCanvas.getActiveObjects();
        if (activeObjects && activeObjects.length > 0) {
            // Remove all selected objects
            activeObjects.forEach((obj) => {
                wbCanvas.remove(obj);
            });
            wbCanvas.discardActiveObject();
            wbCanvas.requestRenderAll();
        }
    }
}

/**
 * Whoteboard clone object
 */
function whiteboardCloneObject() {
    if (wbCanvas && typeof wbCanvas.getActiveObjects === 'function') {
        const activeObjects = wbCanvas.getActiveObjects();
        if (activeObjects && activeObjects.length > 0) {
            activeObjects.forEach((obj, idx) => {
                // Scene coordinates, even when obj belongs to a multi-selection
                const { wbId, wbAuthor, wbAuthorId, ...data } = wbSerializeObject(obj);
                fabric.util.enlivenObjects([data], ([cloned]) => {
                    if (!cloned) return;
                    // Offset each clone for visibility
                    cloned.set({
                        left: cloned.left + 30 + idx * 10,
                        top: cloned.top + 30 + idx * 10,
                        evented: true,
                    });
                    wbCanvas.add(cloned);
                    wbCanvas.setActiveObject(cloned);
                });
            });
            wbCanvas.requestRenderAll();
        }
    }
}

function whiteboardGroupSelection() {
    const selection = wbCanvas?.getActiveObject?.();
    if (!selection || selection.type !== 'activeSelection' || selection.size() < 2) {
        return userLog('info', 'Select two or more objects to group.', 'top-end');
    }
    const group = selection.toGroup();
    wbCanvas.setActiveObject(group);
    wbCanvas.requestRenderAll();
}

function whiteboardUngroupSelection() {
    const group = wbCanvas?.getActiveObject?.();
    if (!group || group.type !== 'group') {
        return userLog('info', 'Select a grouped object to ungroup.', 'top-end');
    }
    group.toActiveSelection();
    wbCanvas.requestRenderAll();
}

/**
 * Whiteboard vanishong objects
 */
function wbHandleVanishingObjects() {
    if (wbIsVanishing && wbCanvas._objects.length > 0) {
        const obj = wbCanvas._objects[wbCanvas._objects.length - 1];
        if (obj && obj.type === 'path') {
            wbVanishingObjects.push(obj);
            const fadeDuration = 1000,
                vanishTimeout = 5000;
            setTimeout(() => {
                const start = performance.now();
                function fade(ts) {
                    const p = Math.min((ts - start) / fadeDuration, 1);
                    obj.set('opacity', 1 - p);
                    wbCanvas.requestRenderAll();
                    if (p < 1) requestAnimationFrame(fade);
                }
                requestAnimationFrame(fade);
            }, vanishTimeout - fadeDuration);
            setTimeout(() => {
                wbCanvas.remove(obj);
                wbCanvas.renderAll();
                wbVanishingObjects.splice(wbVanishingObjects.indexOf(obj), 1);
            }, vanishTimeout);
        }
    }
}

/**
 * Whoteboard create sticky note
 */
function createStickyNote() {
    Swal.fire({
        background: swBg,
        title: 'Create Sticky Note',
        html: renderRoomTemplate('tpl-sticky-note-form'),
        showCancelButton: true,
        confirmButtonText: 'Create',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        preConfirm: () => {
            return {
                text: getId('stickyNoteText').value,
                color: getId('stickyNoteColor').value,
                textColor: getId('stickyNoteTextColor').value,
            };
        },
        didOpen: () => {
            // Focus textarea for quick typing
            setTimeout(() => {
                getId('stickyNoteText').focus();
            }, 100);
        },
    }).then((result) => {
        if (result.isConfirmed) {
            const noteData = result.value;

            // Create sticky note background (rectangle)
            const noteRect = new fabric.Rect({
                left: 100,
                top: 100,
                width: 220,
                height: 160,
                fill: noteData.color,
                shadow: 'rgba(0,0,0,0.18) 0px 4px 12px',
                rx: 14,
                ry: 14,
            });

            // Create text for sticky note
            const noteText = new fabric.Textbox(noteData.text, {
                left: 110,
                top: 110,
                width: 200,
                fontSize: 18,
                fontFamily: 'Segoe UI, Arial, sans-serif',
                fill: noteData.textColor,
                textAlign: 'left',
                editable: true,
                fontWeight: 'bold',
                shadow: new fabric.Shadow({
                    color: 'rgba(255,255,255,0.18)',
                    blur: 2,
                    offsetX: 1,
                    offsetY: 1,
                }),
                padding: 8,
                cornerSize: 8,
            });

            // Group rectangle and text together
            const stickyNoteGroup = new fabric.Group([noteRect, noteText], {
                left: 100,
                top: 100,
                selectable: true,
                hasControls: true,
                hoverCursor: 'pointer',
            });

            // Make the text editable by handling double-click events
            stickyNoteGroup.on('mousedblclick', function () {
                noteText.enterEditing();
                noteText.hiddenTextarea && noteText.hiddenTextarea.focus();
                wbEditingNoteText = noteText;
            });

            addWbCanvasObj(stickyNoteGroup);
        }
    });
}

/**
 * Format accepted file types for UI helper text
 * @param {string} accept
 * @returns {string}
 */
function formatAcceptedFileTypes(accept = '*') {
    if (!accept || accept === '*') return 'any file type';

    return accept
        .split(',')
        .map((type) => type.trim())
        .filter(Boolean)
        .map((type) => {
            if (type.startsWith('.')) return type.slice(1).toUpperCase();
            if (type.endsWith('/*')) return `${type.slice(0, -2).toUpperCase()} files`;
            if (type.includes('/')) return type.split('/')[1].toUpperCase();
            return type.toUpperCase();
        })
        .join(', ');
}

/**
 * Open a styled file picker modal with drag-and-drop support
 * @param {object} config
 * @returns {Promise<File|null>}
 */
async function openFilePickerModal(config) {
    const {
        title,
        accept = '*',
        confirmButtonText = 'OK',
        emptyStateTitle = 'Drop file here',
        emptyStateSubtitle = 'or browse from your device',
        helperText = `Supports ${formatAcceptedFileTypes(accept)}`,
    } = config;

    let selectedFile = null;

    const result = await Swal.fire({
        allowOutsideClick: false,
        background: swBg,
        position: 'center',
        title: title,
        input: 'file',
        html: renderRoomTemplate('tpl-file-picker-modal', {
            text: {
                emptyStateTitle,
                emptyStateSubtitle,
                helperText,
            },
        }),
        inputAttributes: {
            accept: accept,
            'aria-label': title,
        },
        customClass: {
            htmlContainer: 'mirotalk-file-picker-html',
        },
        didOpen: () => {
            const input = Swal.getInput();
            const confirmButton = Swal.getConfirmButton();
            const dropzone = getId('mirotalkFileDropzone');
            const dropzoneTitle = getId('mirotalkFileDropzoneTitle');
            const dropzoneSubtitle = getId('mirotalkFileDropzoneSubtitle');
            const preview = getId('mirotalkFilePreview');
            const fileName = getId('mirotalkFileName');
            const fileDetails = getId('mirotalkFileDetails');
            const browseBtn = getId('mirotalkFileBrowseBtn');
            const removeBtn = getId('mirotalkFileRemoveBtn');

            if (
                !input ||
                !confirmButton ||
                !dropzone ||
                !preview ||
                !fileName ||
                !fileDetails ||
                !browseBtn ||
                !removeBtn
            )
                return;

            input.classList.add('mirotalk-hidden-file-input');
            input.setAttribute('tabindex', '-1');
            confirmButton.disabled = true;

            const resetSelection = () => {
                selectedFile = null;
                input.value = '';
                preview.hidden = true;
                dropzone.classList.remove('has-file', 'is-dragover');
                dropzoneTitle.textContent = emptyStateTitle;
                dropzoneSubtitle.textContent = emptyStateSubtitle;
                browseBtn.textContent = 'Browse files';
                confirmButton.disabled = true;
                Swal.resetValidationMessage();
            };

            const applySelection = (file) => {
                if (!file) return resetSelection();
                if (file.size <= 0) {
                    resetSelection();
                    return Swal.showValidationMessage('The selected file is empty.');
                }

                selectedFile = file;
                fileName.textContent = file.name;
                fileDetails.textContent = `${bytesToSize(file.size)}${file.type ? ` • ${file.type}` : ''}`;
                preview.hidden = false;
                dropzone.classList.add('has-file');
                dropzone.classList.remove('is-dragover');
                dropzoneTitle.textContent = 'File ready';
                dropzoneSubtitle.textContent = 'Drop another file here or browse to replace it';
                browseBtn.textContent = 'Browse another file';
                Swal.resetValidationMessage();
                confirmButton.disabled = false;
            };

            const openSystemPicker = (event) => {
                if (event) {
                    event.preventDefault();
                    event.stopPropagation();
                }
                input.click();
            };

            const handleDragState = (event, isActive) => {
                event.preventDefault();
                event.stopPropagation();
                dropzone.classList.toggle('is-dragover', isActive);
                if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
            };

            browseBtn.addEventListener('click', openSystemPicker);
            dropzone.addEventListener('click', openSystemPicker);
            removeBtn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                resetSelection();
            });

            input.addEventListener('change', () => {
                applySelection(input.files && input.files.length ? input.files[0] : null);
            });

            dropzone.addEventListener('dragenter', (event) => handleDragState(event, true));
            dropzone.addEventListener('dragover', (event) => handleDragState(event, true));
            dropzone.addEventListener('dragleave', (event) => handleDragState(event, false));
            dropzone.addEventListener('drop', (event) => {
                handleDragState(event, false);

                const transfer = event.dataTransfer;
                if (!transfer) return;

                if (transfer.items && transfer.items.length > 1) {
                    resetSelection();
                    return Swal.showValidationMessage('Please choose a single file.');
                }

                const item = transfer.items && transfer.items.length ? transfer.items[0] : null;
                const entry = item && typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;

                if (entry && entry.isDirectory) {
                    resetSelection();
                    return Swal.showValidationMessage('Folders are not supported.');
                }

                if (item && item.kind && item.kind !== 'file') {
                    resetSelection();
                    return Swal.showValidationMessage('Only files can be uploaded here.');
                }

                const file = item && typeof item.getAsFile === 'function' ? item.getAsFile() : transfer.files[0];

                if (!file) {
                    resetSelection();
                    return Swal.showValidationMessage('Could not read the selected file.');
                }

                applySelection(file);
            });
        },
        showCancelButton: true,
        confirmButtonText: confirmButtonText,
        cancelButtonText: 'Cancel',
        preConfirm: () => {
            if (!selectedFile) {
                Swal.showValidationMessage('Choose a file to continue.');
                return false;
            }
            return selectedFile;
        },
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });

    return result.isConfirmed ? result.value || selectedFile : null;
}

/**
 * Setup Canvas file selections
 * @param {string} title
 * @param {string} accept
 * @param {object} renderToCanvas
 */
async function setupFileSelection(title, accept, renderToCanvas) {
    const file = await openFilePickerModal({
        title,
        accept,
        confirmButtonText: 'OK',
    });

    if (file) renderToCanvas(file);
}

/**
 * Render Image file to Canvas
 * @param {object} wbCanvasImg
 * @param {{x: number, y: number}} [point] scene position (drop point), defaults to the visible board center
 */
function renderImageToCanvas(wbCanvasImg, point) {
    if (wbCanvasImg && wbCanvasImg.size > 0) {
        let reader = new FileReader();
        reader.onload = function (event) {
            let imgObj = new Image();
            imgObj.src = event.target.result;
            imgObj.onload = function () {
                let image = new fabric.Image(imgObj);
                wbFitImage(image);
                addWbCanvasObj(image, point);
            };
        };
        reader.readAsDataURL(wbCanvasImg);
    }
}

/**
 * Render PDF file to Canvas
 * @param {object} wbCanvasPdf
 * @param {{x: number, y: number}} [point] scene position (drop point), defaults to the visible board center
 */
async function renderPdfToCanvas(wbCanvasPdf, point) {
    if (!wbCanvasPdf || wbCanvasPdf.size === 0) return;
    try {
        const pages = await wbLoadPdfPages(wbCanvasPdf);
        wbAddPdfPages(pages, point);
    } catch (error) {
        console.error('Error converting PDF to images:', error);
    }
}

/**
 * Load PDF pages as images sized in PDF points: the same on every device, whatever its pixel density
 * @param {File|Blob} file
 * @returns {Promise<object[]>} fabric.Image pages
 */
async function wbLoadPdfPages(file) {
    const pdfjsLib = window['pdfjs-dist/build/pdf'];
    const data = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data, isEvalSupported: false }).promise;
    const pages = [];
    // One page at a time keeps memory flat and the order deterministic
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const { dataUrl, scale } = await wbRenderPdfPage(page);
        const image = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = dataUrl;
        });
        pages.push(new fabric.Image(image, { scaleX: 1 / scale, scaleY: 1 / scale }));
    }
    return pages;
}

/**
 * Render a PDF page to a compact JPEG, stepping down until it fits a per-page budget
 * well under the server's message cap
 * @param {object} page pdf.js page
 * @returns {Promise<{dataUrl: string, scale: number}>}
 */
async function wbRenderPdfPage(page) {
    const attempts = [
        { scale: 1.5, quality: 0.8 },
        { scale: 1.25, quality: 0.7 },
        { scale: 1, quality: 0.6 },
    ];
    let result;
    for (const { scale, quality } of attempts) {
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport }).promise;
        result = { dataUrl: canvas.toDataURL('image/jpeg', quality), scale };
        if (result.dataUrl.length <= wbPdfMaxPageChars) break;
    }
    return result;
}

/**
 * Add PDF pages: page 1 centered on the point (or the visible board), the next pages stacked below it in order
 * @param {object[]} pages fabric.Image pages
 * @param {{x: number, y: number}} [point] scene position
 */
function wbAddPdfPages(pages, point) {
    if (!pages.length) return;
    const gap = 40;
    const [first, ...rest] = pages;
    wbPlaceObject(first, point);
    let previous = first;
    rest.forEach((page) => {
        const center = previous.getCenterPoint();
        const top = center.y + previous.getScaledHeight() / 2 + gap;
        page.setPositionByOrigin(new fabric.Point(center.x, top + page.getScaledHeight() / 2), 'center', 'center');
        page.setCoords();
        previous = page;
    });
    pages.forEach((page) => wbCanvas.add(page));
    wbCanvas.setActiveObject(pages.length > 1 ? new fabric.ActiveSelection(pages, { canvas: wbCanvas }) : first);
    wbCanvas.requestRenderAll();
    whiteboardResetAllMode();
    whiteboardIsObjectMode(true);
}

/**
 * Whiteboard: add object
 * @param {object} obj to add
 */
function addWbCanvasObj(obj, point) {
    if (obj) {
        wbPlaceObject(obj, point);
        wbCanvas.add(obj).setActiveObject(obj);
        whiteboardResetAllMode();
        whiteboardIsObjectMode(true);
    } else {
        console.error('Invalid input. Expected an obj of canvas elements');
    }
}

/**
 * Whiteboard: part of the board currently on screen, in scene coordinates
 * @returns {{left: number, top: number, width: number, height: number}}
 */
function wbGetVisibleSceneRect() {
    const zoom = wbCanvas.getZoom() || 1;
    const vpt = wbCanvas.viewportTransform;
    return {
        left: -vpt[4] / zoom,
        top: -vpt[5] / zoom,
        width: wbCanvas.getWidth() / zoom,
        height: wbCanvas.getHeight() / zoom,
    };
}

/**
 * Whiteboard: convert a client (screen) position to scene coordinates
 * @param {number} clientX
 * @param {number} clientY
 * @returns {object} fabric.Point
 */
function wbGetScenePointFromClient(clientX, clientY) {
    const rect = wbCanvas.upperCanvasEl.getBoundingClientRect();
    const point = new fabric.Point(clientX - rect.left, clientY - rect.top);
    return fabric.util.transformPoint(point, fabric.util.invertTransform(wbCanvas.viewportTransform));
}

/**
 * Whiteboard: fit an image into half of the visible board, never upscaling it
 * @param {object} image fabric.Image
 */
function wbFitImage(image) {
    if (!image?.width || !image?.height) return;
    const view = wbGetVisibleSceneRect();
    image.scale(Math.min(1, (view.width * 0.5) / image.width, (view.height * 0.5) / image.height));
}

/**
 * Whiteboard: center a new object on the given point (or the visible board), kept on screen and off identical spots
 * @param {object} obj fabric object
 * @param {{x: number, y: number}} [point] scene position
 */
function wbPlaceObject(obj, point) {
    const view = wbGetVisibleSceneRect();
    const width = obj.getScaledWidth();
    const height = obj.getScaledHeight();
    const clamp = (value, start, size, objSize) =>
        objSize >= size ? start + size / 2 : Math.max(start + objSize / 2, Math.min(start + size - objSize / 2, value));
    const isTaken = (x, y) =>
        wbCanvas.getObjects().some((other) => {
            if (other === obj || other.evented === false) return false;
            const center = other.getCenterPoint();
            return Math.abs(center.x - x) < 1 && Math.abs(center.y - y) < 1;
        });

    let x = Number.isFinite(point?.x) ? point.x : view.left + view.width / 2;
    let y = Number.isFinite(point?.y) ? point.y : view.top + view.height / 2;
    for (let i = 0; i < 20; i++) {
        x = clamp(x, view.left, view.width, width);
        y = clamp(y, view.top, view.height, height);
        if (!isTaken(x, y)) break;
        x += 24;
        y += 24;
    }
    obj.setPositionByOrigin(new fabric.Point(x, y), 'center', 'center');
    obj.setCoords();
}

/**
 * Whiteboard: Local listners
 */
function setupWhiteboardLocalListeners() {
    let lastTapTarget = null;
    let lastTapAt = 0;

    wbCanvas.on('mouse:down', function (e) {
        mouseDown(e);

        // Exit sticky note editing when clicking outside its text
        if (wbEditingNoteText?.isEditing && e.target !== wbEditingNoteText) {
            wbEditingNoteText.exitEditing();
            wbEditingNoteText = null;
        }

        if (isMobileDevice) {
            const tappedAt = Date.now();
            const isDoubleTap = e.target && e.target === lastTapTarget && tappedAt - lastTapAt < 500;

            lastTapTarget = e.target;
            lastTapAt = tappedAt;

            if (isDoubleTap) {
                lastTapTarget = null;
                lastTapAt = 0;
                editWhiteboardGroupedText(e);
            }
        }
    });
    wbCanvas.on('mouse:dblclick', function (e) {
        if (!isMobileDevice) editWhiteboardGroupedText(e);
    });
    wbCanvas.on('mouse:up', function (event) {
        mouseUp(event);
    });
    wbCanvas.on('mouse:move', function (event) {
        mouseMove(event);
    });
    wbCanvas.on('object:added', function (event) {
        objectAdded(event.target);
    });
    wbCanvas.on('object:modified', function (event) {
        const target = event.target;
        // A moved/scaled multi-selection is not a board object: sync each of its objects
        if (target?.type === 'activeSelection') return target.getObjects().forEach(wbEmitObjectUpsert);
        wbEmitObjectUpsert(target);
    });
    wbCanvas.on('object:removed', function (event) {
        wbEmitObjectRemove(event.target);
    });
    wbCanvas.on('text:changed', function (event) {
        wbScheduleTextSync(event.target);
    });
    wbCanvas.on('mouse:over', function (event) {
        wbShowAuthorLabel(event.target);
    });
    wbCanvas.on('mouse:out', function () {
        if (!wbCanvas.getActiveObject()) wbHideAuthorLabel();
    });
    wbCanvas.on('selection:created', function (event) {
        wbShowAuthorLabel(event.selected?.[0]);
    });
    wbCanvas.on('selection:updated', function (event) {
        wbShowAuthorLabel(event.selected?.[0]);
    });
    wbCanvas.on('selection:cleared', wbHideAuthorLabel);
    wbCanvas.on('object:moving', function (event) {
        wbShowAuthorLabel(event.target);
    });
    wbCanvas.on('object:scaling', function (event) {
        wbShowAuthorLabel(event.target);
    });
    wbCanvas.on('object:rotating', function (event) {
        wbShowAuthorLabel(event.target);
    });
}

/**
 * Edit the title of a grouped text object on the whiteboard.
 * @param {object} e event
 * @returns {Promise<void>}
 */
async function editWhiteboardGroupedText(e) {
    const group = e.target;
    if (!group || group.type !== 'group' || typeof group.getObjects !== 'function') return;

    const objects = group.getObjects();
    const frameBorder = objects.find((obj) => obj.type === 'rect' && obj.strokeDashArray?.length);
    const frameTitle = objects.find((obj) => obj.type === 'textbox');
    if (!frameBorder || !frameTitle) return;

    const result = await Swal.fire({
        background: swBg,
        title: window.i18n?.t('Edit frame title', 'dialogs') || 'Edit frame title',
        input: 'text',
        inputValue: frameTitle.text,
        inputAttributes: { maxlength: 120 },
        showCancelButton: true,
        confirmButtonText: 'Save',
        inputValidator: (value) =>
            !value.trim() ? window.i18n?.t('Enter a frame title', 'dialogs') || 'Enter a frame title' : undefined,
    });
    if (!result.isConfirmed) return;

    frameTitle.set('text', result.value.trim());
    group.addWithUpdate();
    group.setCoords();
    wbCanvas.requestRenderAll();
    wbEmitObjectUpsert(group);
}

/**
 * Whiteboard: mouse down
 * @param {object} e event
 * @returns
 */
function mouseDown(e) {
    wbIsDrawing = true;
    wbSyncParticipantPointer(e, true);
    if (wbIsEraser && e.target) {
        // Don't add vanishing objects to redo stack
        if (!wbVanishingObjects.includes(e.target)) {
            wbPop.push(e.target); // To allow redo
        }
        wbCanvas.remove(e.target);
        return;
    }
}

/**
 * Whiteboard: mouse up
 */
function mouseUp(e) {
    wbSyncParticipantPointer(e, false, true);
    wbIsDrawing = false;
}

/**
 * Whiteboard: mouse move
 * @returns
 */
function mouseMove(e) {
    if (wbIsEraser) {
        wbCanvas.hoverCursor = 'not-allowed';
    } else {
        wbCanvas.hoverCursor = 'move';
    }
    if (!wbIsDrawing) return;
    wbSyncParticipantPointer(e, true);
}

/**
 * Whiteboard: tmp objects
 */
function objectAdded(obj) {
    if (wbIsApplyingRemote) return;
    if (!wbIsRedoing) wbPop = [];
    wbIsRedoing = false;
    wbHandleVanishingObjects();
    const duplicateId =
        obj?.wbId && wbCanvas.getObjects().some((candidate) => candidate !== obj && candidate.wbId === obj.wbId);
    if (duplicateId) obj.set({ wbId: null, wbAuthor: null, wbAuthorId: null });
    wbEmitObjectUpsert(obj);
}

/**
 * Get the unique whiteboard object ID, generating one if it doesn't exist.
 * @param {object} obj The whiteboard object.
 * @returns {string|null} The unique ID of the whiteboard object, or null if the object is invalid.
 */
function wbGetObjectId(obj) {
    if (!obj) return null;
    if (!obj.wbId) {
        const randomId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${++wbObjectIdCounter}`;
        obj.set('wbId', `${myPeerId}-${randomId}`);
    }
    return obj.wbId;
}

/**
 * Check if the whiteboard is in a state where it can synchronize objects with other peers.
 * @returns {boolean} True if objects can be synchronized, false otherwise.
 */
function wbCanSyncObjects() {
    return !wbIsApplyingRemote && (!wbIsLock || isPresenter) && thereArePeerConnections();
}

/**
 * Get the pointer coordinates from a whiteboard event, clamped to the whiteboard's reference dimensions.
 * @param {object} event The whiteboard event.
 * @returns {{x: number, y: number}|null} The clamped pointer coordinates, or null if the pointer is invalid.
 */
function wbGetEventPointer(event) {
    const pointer = event?.absolutePointer || event?.pointer;
    if (!pointer || !Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) return null;
    // The board is unbounded; stay within a sane range for relaying
    const limit = 100_000;
    return {
        x: Math.max(-limit, Math.min(limit, pointer.x)),
        y: Math.max(-limit, Math.min(limit, pointer.y)),
    };
}

/**
 * Synchronize the participant's pointer position on the whiteboard with other peers.
 * @param {object} event The whiteboard event containing the pointer information.
 * @param {boolean} active Whether the pointer is active (e.g., the participant is currently interacting with the whiteboard).
 * @param {boolean} [force=false] Whether to force the synchronization regardless of the last emit time.
 */
function wbSyncParticipantPointer(event, active, force = false) {
    const pointer = wbGetEventPointer(event);
    if (!pointer || !wbShowParticipantNames || wbIsApplyingRemote || (wbIsLock && !isPresenter)) return;

    const now = Date.now();
    if (!force && now - wbLastPointerEmitAt < 50) return;
    wbLastPointerEmitAt = now;

    const config = {
        room_id: roomId,
        peer_id: myPeerId,
        peer_name: myPeerName,
        x: pointer.x,
        y: pointer.y,
        active,
    };
    wbUpdateParticipantLabel(config);
    if (thereArePeerConnections()) sendToServer('whiteboardPointer', config);
}

/**
 * Update the visual label for a participant on the whiteboard.
 * @param {object} config The configuration object containing participant information and pointer coordinates.
 */
function wbUpdateParticipantLabel(config) {
    const labelsContainer = getId('whiteboardParticipantLabels');
    if (
        !wbShowParticipantNames ||
        !labelsContainer ||
        !config?.peer_id ||
        !Number.isFinite(config.x) ||
        !Number.isFinite(config.y)
    )
        return;

    let entry = wbParticipantLabels.get(config.peer_id);
    if (!entry) {
        const element = document.createElement('div');
        element.className = 'whiteboard-participant-label';
        labelsContainer.appendChild(element);
        entry = { element, x: config.x, y: config.y, hideTimer: null, fadeTimer: null };
        wbParticipantLabels.set(config.peer_id, entry);
    }

    clearTimeout(entry.hideTimer);
    clearTimeout(entry.fadeTimer);
    entry.x = config.x;
    entry.y = config.y;
    entry.element.textContent = String(config.peer_name || 'Participant')
        .trim()
        .slice(0, 40);
    entry.element.classList.remove('hidden', 'is-hiding');
    entry.element.classList.toggle('is-active', Boolean(config.active));
    wbPositionParticipantLabel(entry);

    if (!config.active) {
        entry.hideTimer = setTimeout(() => {
            entry.element.classList.add('is-hiding');
            entry.fadeTimer = setTimeout(() => entry.element.classList.add('hidden'), 180);
        }, 2000);
    }
}

/**
 * Position the visual label for a participant on the whiteboard based on its coordinates.
 * @param {object} entry The participant label entry containing the element and coordinates.
 */
function wbPositionParticipantLabel(entry) {
    if (!entry?.element || !wbCanvas?.upperCanvasEl) return;
    const labelsContainer = getId('whiteboardParticipantLabels');
    const canvasRect = wbCanvas.upperCanvasEl.getBoundingClientRect();
    const containerRect = labelsContainer.getBoundingClientRect();
    const point = fabric.util.transformPoint(new fabric.Point(entry.x, entry.y), wbCanvas.viewportTransform);
    const left = canvasRect.left - containerRect.left + point.x;
    const top = canvasRect.top - containerRect.top + point.y;

    entry.element.style.left = `${Math.max(12, Math.min(labelsContainer.clientWidth - 12, left))}px`;
    entry.element.style.top = `${Math.max(24, Math.min(labelsContainer.clientHeight, top))}px`;
}

/**
 * Reposition all participant labels on the whiteboard.
 */
function wbRepositionParticipantLabels() {
    wbParticipantLabels.forEach(wbPositionParticipantLabel);
}

/**
 * Reposition all participant labels on the whiteboard.
 * This should be called whenever the whiteboard or its container is resized or moved.
 */
function wbUpdateParticipantLabelFromObject(obj) {
    if (!obj?.wbAuthorId || !obj.wbAuthor) return;
    const bounds = obj.getBoundingRect(true, true);
    wbUpdateParticipantLabel({
        peer_id: obj.wbAuthorId,
        peer_name: obj.wbAuthor,
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height,
        active: false,
    });
}

/**
 * Clear all participant labels from the whiteboard.
 */
function wbClearParticipantLabels() {
    wbParticipantLabels.forEach(({ element, hideTimer, fadeTimer }) => {
        clearTimeout(hideTimer);
        clearTimeout(fadeTimer);
        element.remove();
    });
    wbParticipantLabels.clear();
    wbHideAuthorLabel();
}

/**
 * Set whether participant names should be displayed on the whiteboard.
 * @param {boolean} status True to show participant names, false to hide them.
 */
function setWhiteboardParticipantNames(status) {
    wbShowParticipantNames = Boolean(status);
    whiteboardParticipantNamesSwitch.checked = wbShowParticipantNames;
    whiteboardParticipantNamesSwitch.setAttribute('aria-checked', String(wbShowParticipantNames));
    if (!wbShowParticipantNames) wbClearParticipantLabels();
}

/**
 * Handle a pointer event on the whiteboard and update the corresponding participant label.
 * @param {object} config The configuration object containing participant information and pointer coordinates.
 */
function handleWhiteboardPointer(config) {
    if (!config || !wbCanvas) return;
    if (!wbIsOpen) toggleWhiteboard();
    wbUpdateParticipantLabel(config);
}

/**
 * Show the author label for a specific whiteboard object.
 * @param {object} obj The whiteboard object for which to show the author label.
 */
function wbShowAuthorLabel(obj) {
    const label = getId('whiteboardAuthorLabel');
    if (!wbShowParticipantNames || !label || !obj?.wbAuthor || obj.type === 'activeSelection') {
        return wbHideAuthorLabel();
    }

    const canvasArea = label.parentElement;
    const canvasRect = wbCanvas.upperCanvasEl.getBoundingClientRect();
    const areaRect = canvasArea.getBoundingClientRect();
    // Canvas pixels (zoom applied), not scene coordinates
    const bounds = obj.getBoundingRect(false, true);
    const canvasLeft = canvasRect.left - areaRect.left;
    const canvasTop = canvasRect.top - areaRect.top;
    const left = canvasLeft + bounds.left + bounds.width / 2;
    const top = canvasTop + bounds.top;

    label.textContent = String(obj.wbAuthor).trim().slice(0, 40);
    label.style.left = `${Math.max(canvasLeft + 12, Math.min(canvasLeft + canvasRect.width - 12, left))}px`;
    label.style.top = `${Math.max(canvasTop + 24, top)}px`;
    label.classList.remove('hidden');
}

function wbHideAuthorLabel() {
    getId('whiteboardAuthorLabel')?.classList.add('hidden');
}

/**
 * Emit an upsert event for a whiteboard object to synchronize it with other peers.
 * @param {object} obj The whiteboard object to upsert.
 * @returns {void}
 */
function wbEmitObjectUpsert(obj) {
    if (!obj || !wbCanSyncObjects()) return;
    obj.set({ wbAuthor: myPeerName, wbAuthorId: myPeerId });
    wbUpdateParticipantLabelFromObject(obj);
    sendToServer('whiteboardObject', {
        room_id: roomId,
        peer_name: myPeerName,
        peer_uuid: myPeerUUID,
        action: 'upsert',
        object_id: wbGetObjectId(obj),
        object: wbSerializeObject(obj),
    });
}

/**
 * Serialize a whiteboard object in scene coordinates.
 * Objects inside an active selection keep coordinates relative to it.
 * @param {object} obj The whiteboard object to serialize.
 * @returns {object} The serialized object.
 */
function wbSerializeObject(obj) {
    const props = ['wbId', 'wbAuthor', 'wbAuthorId'];
    const selection = obj.group?.type === 'activeSelection' ? obj.group : null;
    if (!selection) return obj.toObject(props);

    const keys = ['flipX', 'flipY', 'scaleX', 'scaleY', 'skewX', 'skewY', 'angle', 'left', 'top'];
    const relative = Object.fromEntries(keys.map((key) => [key, obj[key]]));
    const matrix = fabric.util.multiplyTransformMatrices(selection.calcTransformMatrix(), obj.calcOwnMatrix());
    fabric.util.applyTransformToObject(obj, matrix);
    const data = obj.toObject(props);
    obj.set(relative);
    obj.setCoords();
    return data;
}

/**
 * Emit a remove event for a whiteboard object to synchronize its removal with other peers.
 * @param {object} obj The whiteboard object to remove.
 * @returns {void}
 */
function wbEmitObjectRemove(obj) {
    if (!obj || !wbCanSyncObjects()) return;
    sendToServer('whiteboardObject', {
        room_id: roomId,
        peer_name: myPeerName,
        peer_uuid: myPeerUUID,
        action: 'remove',
        object_id: wbGetObjectId(obj),
    });
}

/**
 * Schedule a synchronization of the text content of a whiteboard object with other peers.
 * @param {object} obj The whiteboard object whose text content should be synchronized.
 * @returns {void}
 */
function wbScheduleTextSync(obj) {
    if (!obj || wbIsApplyingRemote) return;
    const objectId = wbGetObjectId(obj);
    clearTimeout(wbTextSyncTimers.get(objectId));
    wbTextSyncTimers.set(
        objectId,
        setTimeout(() => {
            wbTextSyncTimers.delete(objectId);
            wbEmitObjectUpsert(obj);
        }, 100)
    );
}

/**
 * Handle an incoming whiteboard object event from the server and update the local whiteboard accordingly.
 * @param {object} config The configuration object containing the action and whiteboard object data.
 * @returns {void}
 */
function handleWhiteboardObject(config) {
    if (!config || !wbCanvas) return;
    if (!wbIsOpen) toggleWhiteboard();

    if (config.action === 'remove') {
        const existing = wbCanvas.getObjects().find((obj) => obj.wbId === config.object_id);
        wbIsApplyingRemote = true;
        if (existing) wbCanvas.remove(existing);
        wbCanvas.requestRenderAll();
        wbIsApplyingRemote = false;
        return;
    }

    if (config.action !== 'upsert' || !config.object) return;

    fabric.util.enlivenObjects([config.object], (objects) => {
        const updated = objects[0];
        if (!updated) return;
        const existing = wbCanvas.getObjects().find((obj) => obj.wbId === config.object_id);
        wbIsApplyingRemote = true;
        updated.set({
            wbId: config.object_id,
            wbAuthor: config.object.wbAuthor,
            wbAuthorId: config.object.wbAuthorId,
        });
        if (existing) {
            const index = wbCanvas.getObjects().indexOf(existing);
            wbCanvas.remove(existing);
            wbCanvas.insertAt(updated, index, false);
        } else {
            wbCanvas.add(updated);
        }
        wbCanvas.requestRenderAll();
        wbIsApplyingRemote = false;
        wbUpdateParticipantLabelFromObject(updated);
    });
}

/**
 * Whiteboard: set background color
 * @param {string} color to set
 */
function wbCanvasBackgroundColor(color) {
    setSP('--wb-bg', color);
    wbBackgroundColorEl.value = color;
    wbCanvas.setBackgroundColor(color);
    wbCanvas.renderAll();
}

/**
 * Whiteboard: undo
 */
function wbCanvasUndo() {
    if (wbCanvas._objects.length > 0) {
        const obj = wbCanvas._objects.pop();
        // Don't add vanishing objects to redo stack
        if (!wbVanishingObjects.includes(obj)) {
            wbPop.push(obj);
        }
        wbCanvas.renderAll();
    }
}

/**
 * Whiteboard: redo
 */
function wbCanvasRedo() {
    if (wbPop.length > 0) {
        wbIsRedoing = true;
        wbCanvas.add(wbPop.pop());
    }
}

/**
 * Whiteboard: clear
 */
function wbCanvasClear() {
    wbCanvas.clear();
    wbClearParticipantLabels();
    wbCanvas.renderAll();
}

/**
 * Whiteboard: save as images png
 */
function wbCanvasSaveImg() {
    // Export the board area plus any content outside it, at scene scale, whatever the current view
    const board = wbGetBoardRect();
    const content = wbGetContentRect() || board;
    const left = Math.min(board.left, content.left);
    const top = Math.min(board.top, content.top);
    const width = Math.max(board.left + board.width, content.left + content.width) - left;
    const height = Math.max(board.top + board.height, content.top + content.height) - top;
    const scale = Math.min(1, 8192 / Math.max(width, height));
    const zoom = wbCanvas.getZoom();
    const vpt = wbCanvas.viewportTransform;

    wbIsExporting = true;
    let dataURL;
    try {
        dataURL = wbCanvas.toDataURL({
            format: 'png',
            left: left * zoom + vpt[4],
            top: top * zoom + vpt[5],
            width: width * zoom,
            height: height * zoom,
            multiplier: scale / zoom,
        });
    } finally {
        wbIsExporting = false;
    }
    const dataNow = getDataTimeString();
    const fileName = `whiteboard-${dataNow}.png`;
    saveDataToFile(dataURL, fileName);
    playSound('ok');
}

/**
 * Whiteboard: save data to file
 * @param {object} dataURL to download
 * @param {string} fileName to save
 */
function saveDataToFile(dataURL, fileName) {
    const a = document.createElement('a');
    elemDisplay(a, false);
    a.href = dataURL;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
        document.body.removeChild(a);
        window.URL.revokeObjectURL(dataURL);
    }, 100);
}

/**
 * Whiteboard: canvas objects to json
 */
function wbCanvasToJson() {
    if (!isPresenter && wbIsLock) return;
    if (thereArePeerConnections()) {
        wbCanvas.getObjects().forEach((obj) => {
            wbGetObjectId(obj);
            if (!obj.wbAuthor) obj.set('wbAuthor', myPeerName);
            if (!obj.wbAuthorId) obj.set('wbAuthorId', myPeerId);
        });
        const config = {
            room_id: roomId,
            peer_name: myPeerName,
            peer_uuid: myPeerUUID,
            wbCanvasJson: JSON.stringify(wbCanvas.toJSON(['wbId', 'wbAuthor', 'wbAuthorId'])),
        };
        sendToServer('wbCanvasToJson', config);
    }
}

/**
 * If whiteboard opened, update canvas to all peers connected
 */
async function wbUpdate() {
    if (wbIsOpen && thereArePeerConnections()) {
        wbCanvasToJson();
        whiteboardAction(getWhiteboardAction(wbIsLock ? 'lock' : 'unlock'));
        whiteboardAction({ ...getWhiteboardAction('participantNames'), status: wbShowParticipantNames });
    }
}

/**
 * Whiteboard: json to canvas objects
 * @param {object} config data
 */
function handleJsonToWbCanvas(config) {
    if (!wbIsOpen) toggleWhiteboard();
    wbIsRedoing = true;
    wbIsApplyingRemote = true;

    // Parse the JSON and load it
    wbCanvas.loadFromJSON(config.wbCanvasJson, function () {
        // After loading, ensure proper scaling is maintained
        setupWhiteboardCanvasSize();
        wbIsRedoing = false;
        wbIsApplyingRemote = false;
    });

    if (!isPresenter && !wbCanvas.isDrawingMode && wbIsLock) {
        wbDrawing(false);
    }
}

/**
 * Whiteboard: actions
 * @param {string} action whiteboard action
 * @returns {object} data
 */
function getWhiteboardAction(action) {
    return {
        room_id: roomId,
        peer_name: myPeerName,
        peer_uuid: myPeerUUID,
        action: action,
    };
}

/**
 * Whiteboard: Clean content
 */
function confirmCleanBoard() {
    playSound('newMessage');

    Swal.fire({
        background: swBg,
        imageUrl: images.delete,
        position: 'center',
        title: 'Clear the board',
        text: 'Are you sure you want to clear the board?',
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: 'Clear board',
        cancelButtonText: 'Cancel',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            whiteboardAction(getWhiteboardAction('clear'));
            playSound('delete');
        }
    });
}

/**
 * Whiteboard: actions
 * @param {object} config data
 */
function whiteboardAction(config) {
    if (thereArePeerConnections()) {
        sendToServer('whiteboardAction', config);
    }
    handleWhiteboardAction(config, false);
}

/**
 * Whiteboard: handle actions
 * @param {object} config data
 * @param {boolean} logMe popup action
 */
function handleWhiteboardAction(config, logMe = true) {
    const { peer_name, action, color } = config;

    if (logMe) {
        // Security: peer_name is attacker-controllable in upstream payloads and
        // the Swal toast renders the title as HTML. Escape angle brackets /
        // quotes so a crafted name like `<img src=//attacker/track>` can't
        // trigger outbound requests in every recipient's browser.
        const safePeerName = String(peer_name || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        if (action !== 'participantNames') {
            userLog('toast', `${icons.user} ${safePeerName} \n whiteboard action: ${action}`);
        }
    }
    switch (action) {
        case 'bgcolor':
            wbCanvasBackgroundColor(color);
            break;
        case 'undo':
            wbCanvasUndo();
            break;
        case 'redo':
            wbCanvasRedo();
            break;
        case 'clear':
            wbCanvasClear();
            break;
        case 'participantNames':
            setWhiteboardParticipantNames(config.status);
            break;
        case 'open':
            if (!wbIsOpen) toggleWhiteboard();
            break;
        case 'close':
            if (wbIsOpen) toggleWhiteboard();
            break;
        case 'lock':
            if (!isPresenter) {
                elemDisplay(whiteboardTitle, false);
                elemDisplay(whiteboardOptions, false);
                elemDisplay(whiteboardBtn, false);
                wbDrawing(false);
                wbIsLock = true;
            }
            break;
        case 'unlock':
            if (!isPresenter) {
                elemDisplay(whiteboardTitle, true, 'flex');
                elemDisplay(whiteboardOptions, true, 'flex');
                elemDisplay(whiteboardBtn, true);
                wbDrawing(true);
                wbIsLock = false;
            }
            break;
        //...
        default:
            break;
    }
}

/**
 * Toggle whiteboard drawing mode
 * @param {boolean} status
 */
function wbDrawing(status) {
    wbCanvas.isDrawingMode = status; // Disable free drawing
    wbCanvas.selection = status; // Disable object selection
    wbCanvas.forEachObject(function (obj) {
        obj.selectable = status; // Make all objects unselectable
    });
}

/**
 * Show whiteboard shortcuts
 */
function showWhiteboardShortcuts() {
    if (!whiteboardShortcutsContent) {
        console.error('Whiteboard shortcuts content not found');
        return;
    }
    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Whiteboard Shortcuts',
        html: whiteboardShortcutsContent.innerHTML,
        confirmButtonText: 'Got it!',
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
}

/**
 * Setup whiteboard drag and drop
 * @returns void
 */
function setupWhiteboardDragAndDrop() {
    if (!wbCanvas) return;

    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((eventName) => {
        wbCanvas.upperCanvasEl.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    // Highlight drop area
    ['dragenter', 'dragover'].forEach((eventName) => {
        wbCanvas.upperCanvasEl.addEventListener(
            eventName,
            () => {
                wbCanvas.upperCanvasEl.style.border = '1px dashed #fff';
            },
            false
        );
    });

    ['dragleave', 'drop'].forEach((eventName) => {
        wbCanvas.upperCanvasEl.addEventListener(
            eventName,
            () => {
                wbCanvas.upperCanvasEl.style.border = '';
            },
            false
        );
    });

    // Handle dropped files
    wbCanvas.upperCanvasEl.addEventListener('drop', handleWhiteboardDrop, false);
}

/**
 * Handle whiteboard drop
 * @param {object} e event
 */
function handleWhiteboardDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length === 0) return;

    const file = files[0];
    const fileType = file.type;

    switch (true) {
        case fileType.startsWith('image/'):
            renderImageToCanvas(file, wbGetScenePointFromClient(e.clientX, e.clientY));
            break;
        case fileType === 'application/pdf':
            renderPdfToCanvas(file, wbGetScenePointFromClient(e.clientX, e.clientY));
            break;
        default:
            userLog('warning', `Unsupported file type: ${fileType}. Please drop an image or PDF file.`, 6000);
            break;
    }
}

/**
 * Setup whiteboard keyboard shortcuts
 */
function setupWhiteboardShortcuts() {
    document.addEventListener('keydown', (event) => {
        if (!wbIsOpen) return;

        // Alt+Ctrl/Cmd combos create objects (handled below), so the general shortcuts must exclude Alt
        const isCmdOrCtrl = (event.ctrlKey || event.metaKey) && !event.altKey;

        // Whiteboard clone shortcut: Cmd+C/Ctrl+C
        if ((event.key === 'c' || event.key === 'C') && isCmdOrCtrl) {
            whiteboardCloneObject();
            event.preventDefault();
            return;
        }
        // Whiteboard erase shortcut: Cmd+X/Ctrl+X
        if ((event.key === 'x' || event.key === 'X') && isCmdOrCtrl) {
            whiteboardEraseObject();
            event.preventDefault();
            return;
        }

        // Whiteboard undo shortcuts: Cmd+Z/Ctrl+Z
        if ((event.key === 'z' || event.key === 'Z') && isCmdOrCtrl && !event.shiftKey) {
            whiteboardAction(getWhiteboardAction('undo'));
            event.preventDefault();
            return;
        }
        // Whiteboard Redo shortcuts: Cmd+Shift+Z/Ctrl+Shift+Z or Cmd+Y/Ctrl+Y
        if (
            ((event.key === 'z' || event.key === 'Z') && isCmdOrCtrl && event.shiftKey) ||
            ((event.key === 'y' || event.key === 'Y') && isCmdOrCtrl)
        ) {
            whiteboardAction(getWhiteboardAction('redo'));
            event.preventDefault();
            return;
        }
        // Whiteboard delete shortcut: Delete / Backspace
        if (event.key === 'Delete' || event.key === 'Backspace') {
            whiteboardDeleteObject();
            event.preventDefault();
            return;
        }

        // Use event.code and check for Alt+Meta (Mac) or Alt+Ctrl (Windows/Linux)
        if (event.code && event.altKey && (event.ctrlKey || event.metaKey) && !event.shiftKey) {
            switch (event.code) {
                case 'KeyT': // Text
                    whiteboardAddObj('text');
                    event.preventDefault();
                    break;
                case 'KeyL': // Line
                    whiteboardAddObj('line');
                    event.preventDefault();
                    break;
                case 'KeyA': // Arrow
                    whiteboardAddObj('arrow');
                    event.preventDefault();
                    break;
                case 'KeyC': // Circle
                    whiteboardAddObj('circle');
                    event.preventDefault();
                    break;
                case 'KeyR': // Rectangle
                    whiteboardAddObj('rect');
                    event.preventDefault();
                    break;
                case 'KeyK': // Triangle (Alt+Ctrl+G is reserved by Chrome on Windows for Gemini)
                    whiteboardAddObj('triangle');
                    event.preventDefault();
                    break;
                case 'KeyD': // Diamond
                    whiteboardAddObj('diamond');
                    event.preventDefault();
                    break;
                case 'KeyF': // Frame
                    whiteboardAddObj('frame');
                    event.preventDefault();
                    break;
                case 'KeyN': // Sticky Note
                    whiteboardAddObj('stickyNote');
                    event.preventDefault();
                    break;
                case 'KeyU': // Image (from URL)
                    whiteboardAddObj('imgUrl');
                    event.preventDefault();
                    break;
                case 'KeyV': // Vanishing Pen
                    whiteboardResetAllMode();
                    whiteboardIsVanishingMode(!wbIsVanishing);
                    event.preventDefault();
                    break;
                case 'KeyI': // Image (from file)
                    whiteboardAddObj('imgFile');
                    event.preventDefault();
                    break;
                case 'KeyP': // PDF (from file)
                    whiteboardAddObj('pdfFile');
                    event.preventDefault();
                    break;
                case 'KeyQ': // Clear Board
                    confirmCleanBoard();
                    event.preventDefault();
                    break;
                default:
                    break;
            }
        }
    });
}

/**
 * Create File Sharing Data Channel
 * @param {string} peer_id socket.id
 */
function createFileSharingDataChannel(peer_id) {
    fileDataChannels[peer_id] = peerConnections[peer_id].createDataChannel('mirotalk_file_sharing_channel');
    fileDataChannels[peer_id].binaryType = 'arraybuffer';
    fileDataChannels[peer_id].onopen = (event) => {
        console.log('fileDataChannels created', event);
    };
}

/**
 * Handle File Sharing
 * @param {object} data received
 */
function handleDataChannelFileSharing(data) {
    if (!receiveInProgress) return;
    receiveBuffer.push(data);
    receivedSize += data.byteLength;
    receiveProgress.value = receivedSize;
    receiveFilePercentage.innerText =
        'Receive progress: ' + ((receivedSize / incomingFileInfo.file.fileSize) * 100).toFixed(2) + '%';
    if (receivedSize === incomingFileInfo.file.fileSize) {
        elemDisplay(receiveFileDiv, false);
        incomingFileData = receiveBuffer;
        receiveBuffer = [];
        endDownload();
    }
}

/**
 * Send File Data trought datachannel
 * https://webrtc.github.io/samples/src/content/datachannel/filetransfer/
 * https://github.com/webrtc/samples/blob/gh-pages/src/content/datachannel/filetransfer/js/main.js
 *
 * @param {string} peer_id peer id
 * @param {boolean} broadcast sent to all or not
 */
function sendFileData(peer_id, broadcast) {
    console.log('Send file ' + fileToSend.name + ' size ' + bytesToSize(fileToSend.size) + ' type ' + fileToSend.type);

    sendInProgress = true;

    sendFileInfo.innerText =
        'File name: ' +
        fileToSend.name +
        '\n' +
        'File type: ' +
        fileToSend.type +
        '\n' +
        'File size: ' +
        bytesToSize(fileToSend.size) +
        '\n';

    elemDisplay(sendFileDiv, true);
    sendProgress.max = fileToSend.size;
    fileReader = new FileReader();
    let offset = 0;

    fileReader.addEventListener('error', (err) => console.error('fileReader error', err));
    fileReader.addEventListener('abort', (e) => console.log('fileReader aborted', e));
    fileReader.addEventListener('load', (e) => {
        if (!sendInProgress) return;

        // peer to peer over DataChannels
        const data = {
            peer_id: peer_id,
            broadcast: broadcast,
            fileData: e.target.result,
        };
        sendFSData(data);
        offset += data.fileData.byteLength;

        sendProgress.value = offset;
        sendFilePercentage.innerText = 'Send progress: ' + ((offset / fileToSend.size) * 100).toFixed(2) + '%';

        // send file completed
        if (offset === fileToSend.size) {
            sendInProgress = false;
            elemDisplay(sendFileDiv, false);
            userLog('success', 'The file ' + fileToSend.name + ' was sent successfully.');
        }

        if (offset < fileToSend.size) readSlice(offset);
    });
    const readSlice = (o) => {
        for (const peer_id in fileDataChannels) {
            // https://stackoverflow.com/questions/71285807/i-am-trying-to-share-a-file-over-webrtc-but-after-some-time-it-stops-and-log-rt
            if (fileDataChannels[peer_id].bufferedAmount > fileDataChannels[peer_id].bufferedAmountLowThreshold) {
                fileDataChannels[peer_id].onbufferedamountlow = () => {
                    fileDataChannels[peer_id].onbufferedamountlow = null;
                    readSlice(0);
                };
                return;
            }
        }
        const slice = fileToSend.slice(offset, o + chunkSize);
        fileReader.readAsArrayBuffer(slice);
    };
    readSlice(0);
}

/**
 * Send File through RTC Data Channels
 * @param {object} data to sent
 */
function sendFSData(data) {
    const broadcast = data.broadcast;
    const peer_id_to_send = data.peer_id;
    if (broadcast) {
        // send to all peers
        for (const peer_id in fileDataChannels) {
            if (fileDataChannels[peer_id].readyState === 'open') fileDataChannels[peer_id].send(data.fileData);
        }
    } else {
        // send to peer
        for (const peer_id in fileDataChannels) {
            if (peer_id_to_send == peer_id && fileDataChannels[peer_id].readyState === 'open') {
                fileDataChannels[peer_id].send(data.fileData);
            }
        }
    }
}

/**
 * Abort the file transfer
 */
function abortFileTransfer() {
    if (fileReader && fileReader.readyState === 1) {
        fileReader.abort();
        elemDisplay(sendFileDiv, false);
        sendInProgress = false;
        sendToServer('fileAbort', {
            room_id: roomId,
            peer_name: myPeerName,
        });
    }
}

/**
 * Abort file transfer
 */
function abortReceiveFileTransfer() {
    sendToServer('fileReceiveAbort', {
        room_id: roomId,
        peer_name: myPeerName,
    });
}

/**
 * Handle abort file transfer
 * @param object config - peer info that abort the file transfer
 */
function handleAbortFileTransfer(config) {
    console.log(`File transfer aborted by ${config.peer_name}`);
    userLog('toast', `⚠️ File transfer aborted by ${config.peer_name}`);
    abortFileTransfer();
}

/**
 * File Transfer aborted by peer
 */
function handleFileAbort() {
    receiveBuffer = [];
    incomingFileData = [];
    receivedSize = 0;
    receiveInProgress = false;
    elemDisplay(receiveFileDiv, false);
    console.log('File transfer aborted');
    userLog('toast', '⚠️ File transfer aborted');
}

/**
 * Hide incoming file transfer
 */
function hideFileTransfer() {
    elemDisplay(receiveFileDiv, false);
}

/**
 * Select or Drag and Drop the File to Share
 * @param {string} peer_id
 * @param {boolean} broadcast send to all (default false)
 */
async function selectFileToShare(peer_id, broadcast = false, peerName = '') {
    playSound('newMessage');

    const targetLabel = !broadcast && peerName ? ` with ${peerName}` : '';

    const file = await openFilePickerModal({
        title: `Share file${targetLabel}`,
        accept: fileSharingInput,
        confirmButtonText: 'Send',
        helperText:
            fileSharingInput === '*'
                ? 'Any file type supported'
                : `Supports ${formatAcceptedFileTypes(fileSharingInput)}`,
    });

    if (file) sendFileInformations(file, peer_id, broadcast, peerName);
}

/**
 * Send file informations
 * @param {object} file data
 * @param {string} peer_id
 * @param {boolean} broadcast send to all (default false)
 * @returns
 */
function sendFileInformations(file, peer_id, broadcast = false, peerName = '') {
    fileToSend = file;
    // check if valid
    if (fileToSend && fileToSend.size > 0) {
        // no peers in the room
        if (!thereArePeerConnections()) {
            return toastMessage('info', 'No participants detected');
        }

        // prevent XSS injection to remote peer (fileToSend.name is read only)
        if (isHtml(fileToSend.name) || !isValidFileName(fileToSend.name))
            return userLog('warning', 'Invalid file name!');

        const targetPeerName = !broadcast ? filterXSS(peerName || resolvePeerNameById(peer_id) || 'Participant') : '';
        const fileInfo = {
            room_id: roomId,
            broadcast: broadcast,
            peer_name: myPeerName,
            peer_avatar: myPeerAvatar,
            peer_id: peer_id,
            file: {
                fileName: fileToSend.name,
                fileSize: fileToSend.size,
                fileType: fileToSend.type,
            },
        };

        // keep trace of sent file in chat
        appendMessage(
            myPeerName,
            rightChatAvatar,
            'right',
            `${icons.fileSend} File send: 
            <br/> 
            <ul>
                <li>Name: ${fileToSend.name}</li>
                <li>Size: ${bytesToSize(fileToSend.size)}</li>
            </ul>`,
            !broadcast,
            null,
            targetPeerName
        );

        // send some metadata about our file to peers in the room
        sendToServer('fileInfo', fileInfo);

        // send the File
        setTimeout(() => {
            sendFileData(peer_id, broadcast);
        }, 1000);

        // Screen reader announcement for file sharing
        screenReaderAccessibility.announceMessage(`Sending file ${fileToSend.name}`);
    } else {
        userLog('error', 'File dragged not valid or empty.');
    }
}

/**
 * Html Json pretty print
 * @param {object} obj
 * @returns html pre json
 */
function toHtmlJson(obj) {
    return '<pre>' + JSON.stringify(obj, null, 4) + '</pre>';
}

/**
 * Get remote file info
 * @param {object} config data
 */
function handleFileInfo(config) {
    incomingFileInfo = config;
    incomingFileData = [];
    receiveBuffer = [];
    receivedSize = 0;
    let fileToReceiveInfo =
        'From: ' +
        incomingFileInfo.peer_name +
        '\n' +
        'Incoming file: ' +
        incomingFileInfo.file.fileName +
        '\n' +
        'File size: ' +
        bytesToSize(incomingFileInfo.file.fileSize) +
        '\n' +
        'File type: ' +
        incomingFileInfo.file.fileType;
    console.log(fileToReceiveInfo);
    // generate chat avatar by peer_name
    setPeerChatAvatarImgName('left', incomingFileInfo.peer_name, incomingFileInfo.peer_avatar);
    // keep track of received file on chat
    appendMessage(
        incomingFileInfo.peer_name,
        leftChatAvatar,
        'left',
        `${icons.fileReceive} File receive: 
        <br/> 
        <ul>
            <li>From: ${incomingFileInfo.peer_name}</li>
            <li>Name: ${incomingFileInfo.file.fileName}</li>
            <li>Size: ${bytesToSize(incomingFileInfo.file.fileSize)}</li>
        </ul>`,
        !incomingFileInfo.broadcast,
        incomingFileInfo.peer_id
    );
    receiveFileInfo.innerText = fileToReceiveInfo;
    elemDisplay(receiveFileDiv, true);
    receiveProgress.max = incomingFileInfo.file.fileSize;
    receiveInProgress = true;
    userLog('toast', fileToReceiveInfo);
}

/**
 * The file will be saved in the Blob. You will be asked to confirm if you want to save it on your PC / Mobile device.
 * https://developer.mozilla.org/en-US/docs/Web/API/Blob
 */
function endDownload() {
    playSound('download');

    // save received file into Blob
    const blob = new Blob(incomingFileData);
    const file = incomingFileInfo.file.fileName;

    incomingFileData = [];

    // if file is image, show the preview
    if (isImageFile(incomingFileInfo.file.fileName)) {
        const reader = new FileReader();
        reader.onload = (e) => {
            Swal.fire({
                allowOutsideClick: false,
                background: swBg,
                position: 'center',
                title: 'Received file',
                text: incomingFileInfo.file.fileName + ' size ' + bytesToSize(incomingFileInfo.file.fileSize),
                imageUrl: e.target.result,
                imageAlt: 'mirotalk-file-img-download',
                showCancelButton: true,
                confirmButtonText: `Save`,
                cancelButtonText: 'Cancel',
                showClass: { popup: 'animate__animated animate__fadeInDown' },
                hideClass: { popup: 'animate__animated animate__fadeOutUp' },
            }).then((result) => {
                if (result.isConfirmed) saveBlobToFile(blob, file);
            });
        };
        // blob where is stored downloaded file
        reader.readAsDataURL(blob);
    } else {
        // not img file
        Swal.fire({
            allowOutsideClick: false,
            background: swBg,
            imageAlt: 'mirotalk-file-download',
            imageUrl: images.share,
            position: 'center',
            title: 'Received file',
            text: incomingFileInfo.file.fileName + ' size ' + bytesToSize(incomingFileInfo.file.fileSize),
            showCancelButton: true,
            confirmButtonText: `Save`,
            cancelButtonText: 'Cancel',
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        }).then((result) => {
            if (result.isConfirmed) saveBlobToFile(blob, file);
        });
    }
}

/**
 * Save to PC / Mobile devices
 * https://developer.mozilla.org/en-US/docs/Web/API/Blob
 * @param {object} blob content
 * @param {string} file to save
 */
function saveBlobToFile(blob, file) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    elemDisplay(a, false);
    a.href = url;
    a.download = file;
    document.body.appendChild(a);
    a.click();
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            try {
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
                resolve();
            } catch (err) {
                reject(err);
            }
        }, 100);
    });
}

/**
 * Prefill the settings media URL input with a supported URL from the clipboard
 */
function prefillShareMediaUrlFromClipboard() {
    if (shareMediaUrlInput.value.trim() || !navigator.clipboard?.readText) return;
    navigator.clipboard
        .readText()
        .then((clipboardText) => {
            if (!clipboardText) return;
            const sanitizedText = filterXSS(clipboardText.trim());
            if (isVideoTypeSupported(sanitizedText)) shareMediaUrlInput.value = sanitizedText;
        })
        .catch(() => {});
}

/**
 * Share the Video/Audio URL typed in the settings Share media tab
 */
function shareMediaFromSettings() {
    const mediaUrl = shareMediaUrlInput.value.trim();
    if (!mediaUrl) {
        return userLog('warning', 'Please paste a Video or audio URL to share');
    }
    const shareTarget = getConversationShareTarget('video or audio');
    if (!shareTarget) return;
    if (shareMediaUrl(mediaUrl, shareTarget.videoPeerId, shareTarget.peerName, shareTarget.broadcast)) {
        shareMediaUrlInput.value = '';
    }
}

/**
 * Open and send Video/Audio URL to the room or to a specific peer
 * @param {string} url Video or audio URL
 * @param {string} peer_id socket.id
 * @param {string} peer_name target peer name
 * @param {boolean} broadcast share with everyone
 * @returns {boolean} true if shared
 */
function shareMediaUrl(url, peer_id = null, peer_name = '', broadcast = !peer_id) {
    const mediaUrl = filterXSS(url.trim());
    if (!mediaUrl) return false;

    if (!thereArePeerConnections()) {
        toastMessage('info', 'No participants detected');
        return false;
    }
    console.log('Video URL: ' + mediaUrl);
    /*
        https://www.youtube.com/watch?v=RT6_Id5-7-s
        http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4
        https://www.learningcontainer.com/wp-content/uploads/2020/02/Kalimba.mp3
    */
    if (!isVideoTypeSupported(mediaUrl)) {
        userLog('warning', 'Something wrong, try with another Video or audio URL');
        return false;
    }
    const targetPeerName = !broadcast ? filterXSS(peer_name || resolvePeerNameById(peer_id) || 'Participant') : '';
    const is_youtube = getVideoType(mediaUrl) == 'na' ? true : false;
    const video_url = is_youtube ? getYoutubeEmbed(mediaUrl) : mediaUrl;
    const config = {
        peer_id: peer_id,
        video_src: video_url,
        broadcast: broadcast,
    };
    openVideoUrlPlayer(config);
    emitVideoPlayer('open', config);
    appendMessage(
        myPeerName,
        rightChatAvatar,
        'right',
        `${icons.share} Shared media: <br/><a href="${video_url}" target="_blank" rel="noopener noreferrer">${video_url}</a>`,
        !broadcast,
        null,
        targetPeerName
    );
    return true;
}

/**
 * Opend and send Video URL to all peers in the room
 * @param {string} peer_id socket.id
 */
function sendVideoUrl(peer_id = null, peer_name = '', broadcast = !peer_id) {
    playSound('newMessage');

    const targetPeerName = !broadcast ? filterXSS(peer_name || resolvePeerNameById(peer_id) || 'Participant') : '';
    const canShareFile = broadcast && isLocalFileShareSupported();
    const intro = broadcast
        ? 'Play a video or audio source for everyone in the room.'
        : translateDialogText('Play a video or audio source for {name}.').replace('{name}', targetPeerName);

    // Assigned in didOpen; returns the URL when it can be shared, otherwise '' (status shown inline).
    let validateUrl = () => '';

    Swal.fire({
        background: swBg,
        position: 'center',
        title: 'Share a Video or Audio',
        html: renderRoomTemplate('tpl-share-media-modal', { text: { intro } }),
        showCancelButton: true,
        confirmButtonText: 'Share',
        cancelButtonText: 'Cancel',
        focusConfirm: false,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        didOpen: (popup) => {
            const input = popup.querySelector('#shareMediaPopupUrl');
            const field = popup.querySelector('#shareMediaPopupField');
            const status = popup.querySelector('#shareMediaPopupStatus');
            const statusIcon = popup.querySelector('#shareMediaPopupStatusIcon');
            const statusText = popup.querySelector('#shareMediaPopupStatusText');
            const fileCard = popup.querySelector('#shareMediaPopupFile');
            if (!input) return;

            const setStatus = (state, message) => {
                field.classList.toggle('is-valid', state === 'valid');
                field.classList.toggle('is-invalid', state === 'invalid');
                status.hidden = !state;
                status.className = `share-media-popup__status${state ? ` is-${state}` : ''}`;
                statusIcon.className = state === 'valid' ? 'fas fa-circle-check' : 'fas fa-triangle-exclamation';
                statusText.textContent = message || '';
            };

            const validate = (source = 'input') => {
                const value = input.value.trim();
                if (!value) {
                    if (source !== 'submit') setStatus(null);
                    else setStatus('invalid', translateDialogText('Please paste a Video or audio URL to share'));
                    return '';
                }
                if (!isVideoTypeSupported(value)) {
                    setStatus('invalid', translateDialogText('This link is not supported'));
                    return '';
                }
                setStatus(
                    'valid',
                    source === 'clipboard'
                        ? translateDialogText('Pasted from your clipboard')
                        : translateDialogText('Ready to share')
                );
                return value;
            };
            validateUrl = () => {
                const value = validate('submit');
                if (!value) input.focus();
                return value;
            };

            input.addEventListener('input', () => validate());
            input.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' || e.isComposing) return;
                e.preventDefault();
                Swal.clickConfirm();
            });
            input.focus();

            // Prefill a supported link from the clipboard, e.g. https://www.youtube.com/watch?v=1ZYbU82GVz4
            navigator.clipboard
                ?.readText?.()
                .then((clipboardText) => {
                    const sanitizedText = filterXSS((clipboardText || '').trim());
                    if (!sanitizedText || input.value.trim() || !isVideoTypeSupported(sanitizedText)) return;
                    input.value = sanitizedText;
                    validate('clipboard');
                })
                .catch(() => {});

            if (!fileCard) return;
            if (!canShareFile) return fileCard.remove();

            fileCard.addEventListener('click', () => {
                Swal.close();
                selectLocalMediaFile();
            });
            const setDragOver = (active) => fileCard.classList.toggle('is-dragover', active);
            fileCard.addEventListener('dragenter', (e) => {
                e.preventDefault();
                setDragOver(true);
            });
            fileCard.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'copy';
                setDragOver(true);
            });
            fileCard.addEventListener('dragleave', (e) => {
                if (!fileCard.contains(e.relatedTarget)) setDragOver(false);
            });
            fileCard.addEventListener('drop', (e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOver(false);
                const file = e.dataTransfer?.files?.[0];
                if (!file) return;
                Swal.close();
                shareLocalMediaFile(file);
            });
        },
        preConfirm: () => validateUrl() || false,
    }).then((result) => {
        if (result.isConfirmed && result.value) {
            shareMediaUrl(result.value, peer_id, peer_name, broadcast);
        }
    });
}

/**
 * Sharing a file from the device: the file plays in a detached <video> owned by the sharer and its
 * captured stream is sent as the sharer's screen share (video + screen audio), so nobody else needs the file
 * @returns {boolean}
 */
function isLocalFileShareSupported() {
    const proto = window.HTMLMediaElement?.prototype;
    return !!(buttons.main.showScreenBtn && proto && (proto.captureStream || proto.mozCaptureStream));
}

/**
 * Check if a local file can be shared now
 * @returns {boolean}
 */
function canShareLocalMediaFile() {
    if (!isLocalFileShareSupported()) {
        userLog('warning', 'Sharing a file from your device is not supported by this browser');
        return false;
    }
    if (isScreenStreaming && !localFileShare) {
        userLog('warning', 'Stop sharing your screen before sharing a file');
        return false;
    }
    return true;
}

/**
 * Pick a video or audio file from the device and share it
 */
function selectLocalMediaFile() {
    if (!canShareLocalMediaFile()) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*,audio/*';
    input.addEventListener('change', () => {
        const file = input.files?.[0];
        if (file) shareLocalMediaFile(file);
    });
    input.click();
}

/**
 * Share a video or audio file from the device as the screen share
 * @param {File} file video or audio file
 * @returns {Promise<boolean>} true if shared
 */
async function shareLocalMediaFile(file) {
    if (!canShareLocalMediaFile()) return false;
    if (file.type && !/^(video|audio)\//.test(file.type)) {
        userLog('warning', 'Please select a video or audio file');
        return false;
    }

    if (localFileShare) await stopLocalFileShare();

    const url = URL.createObjectURL(file);
    const source = document.createElement('video');
    source.playsInline = true;
    source.preload = 'auto';
    source.src = url;
    const share = { file, url, source, captured: null, canvasTrack: null, drawTimer: null, ui: null };
    localFileShare = share;

    try {
        await source.play();
        if (localFileShare !== share) return false;

        const captured = source.captureStream ? source.captureStream() : source.mozCaptureStream();
        share.captured = captured;
        // Tracks end when the file finishes and new ones appear when it plays again
        captured.addEventListener('addtrack', ({ track }) => replaceLocalFileShareTrack(track));

        let videoTrack = getVideoTrack(captured);
        const audioTrack = getAudioTrack(captured);
        if (!videoTrack) {
            if (!audioTrack) throw new Error('No playable tracks');
            // Audio-only file: peers get an animated waveform as the video track
            videoTrack = share.canvasTrack = createLocalFileAudioVisual(share);
        } else if ('contentHint' in videoTrack) {
            videoTrack.contentHint = 'motion';
        }
        const stream = new MediaStream(audioTrack ? [videoTrack, audioTrack] : [videoTrack]);

        share.syncControls = () => updateLocalFileShareControls();
        ['play', 'pause', 'ended', 'timeupdate', 'durationchange', 'volumechange'].forEach((event) =>
            source.addEventListener(event, share.syncControls)
        );
        source.addEventListener('error', () => {
            if (localFileShare !== share) return;
            userLog('error', 'Unable to play this file');
            stopLocalFileShare();
        });

        await toggleScreenSharing(false, stream);
        if (localFileShare !== share) return false;
        if (!isScreenStreaming) {
            cleanupLocalFileShare();
            return false;
        }
        attachLocalFileShareControls(getId('myScreenWrap'));
        console.log('[shareLocalMediaFile] Sharing file', { name: file.name, type: file.type, size: file.size });
        return true;
    } catch (err) {
        console.error('[shareLocalMediaFile] Unable to share file', err);
        if (localFileShare === share) cleanupLocalFileShare();
        userLog('error', 'This file format is not supported by your browser');
        return false;
    }
}

/**
 * Draw the audio waveform + file name as the video track of an audio-only file
 * @param {object} share local file share state
 * @returns {MediaStreamTrack} canvas video track
 */
function createLocalFileAudioVisual(share) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    const gif = new Image();
    gif.src = images.audioGif;
    const name = share.file.name;
    const draw = () => {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (gif.complete && gif.naturalWidth) {
            const scale = Math.min(canvas.width / gif.naturalWidth, (canvas.height - 60) / gif.naturalHeight);
            const w = gif.naturalWidth * scale;
            const h = gif.naturalHeight * scale;
            ctx.drawImage(gif, (canvas.width - w) / 2, (canvas.height - 60 - h) / 2, w, h);
        }
        ctx.fillStyle = '#fff';
        ctx.font = '20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(name.length > 50 ? name.slice(0, 47) + '...' : name, canvas.width / 2, canvas.height - 25);
    };
    draw();
    share.drawTimer = setInterval(draw, 100);
    return canvas.captureStream(10).getVideoTracks()[0];
}

/**
 * Replace the ended file track (in the local screen stream and every peer sender) with the new one
 * @param {MediaStreamTrack} track new captured track
 */
function replaceLocalFileShareTrack(track) {
    const share = localFileShare;
    if (!share || !localScreenMediaStream) return;
    if (track.kind === 'video' && share.canvasTrack) return;
    if (track.kind === 'video' && 'contentHint' in track) track.contentHint = 'motion';

    // Same stream object (same id): peers keep routing it as the screen, the local preview follows it
    const oldTrack = localScreenMediaStream.getTracks().find((t) => t.kind === track.kind);
    if (oldTrack) localScreenMediaStream.removeTrack(oldTrack);
    localScreenMediaStream.addTrack(track);

    for (const peer_id in peerConnections) {
        const pc = peerConnections[peer_id];
        const sender = pc.getSenders().find((s) => oldTrack && s.track === oldTrack);
        if (sender) {
            sender.replaceTrack(track).catch((err) => console.warn('[localFileShare] replaceTrack failed', err));
        } else if (track.kind === 'audio' && !pc._screenAudioSender) {
            // The file audio was not sent yet (e.g. peer joined while the file had ended)
            pc._screenAudioSender = pc.addTrack(track, localScreenMediaStream);
            handleRtcOffer(peer_id);
        }
    }
}

/**
 * Player controls for the sharer, on the local screen tile
 * @param {HTMLElement} tile myScreenWrap
 */
function attachLocalFileShareControls(tile) {
    const share = localFileShare;
    if (!share || !tile) return;
    removeLocalFileShareControls(share);

    const bar = document.createElement('div');
    bar.className = 'fileShareControls';
    const play = document.createElement('button');
    const seek = document.createElement('input');
    seek.type = 'range';
    seek.min = 0;
    seek.step = 0.1;
    seek.value = 0;
    seek.setAttribute('aria-label', 'Seek');
    const time = document.createElement('span');
    time.className = 'fileShareTime notranslate';
    const mute = document.createElement('button');
    const stop = document.createElement('button');
    stop.className = 'fas fa-stop';
    bar.append(play, seek, time, mute, stop);

    const { source } = share;
    play.addEventListener('click', () => {
        if (source.paused || source.ended) {
            source.play().catch((err) => console.warn('[localFileShare] Play failed', err));
        } else {
            source.pause();
        }
    });
    seek.addEventListener('input', () => {
        share.seeking = true;
        source.currentTime = Number(seek.value);
    });
    seek.addEventListener('change', () => (share.seeking = false));
    mute.addEventListener('click', () => (source.muted = !source.muted));
    stop.addEventListener('click', () => stopLocalFileShare());
    // Keep tile gestures (zoom, pin, menus) away from the player controls
    ['click', 'dblclick', 'wheel', 'pointerdown', 'mousedown', 'touchstart'].forEach((event) =>
        bar.addEventListener(event, (e) => e.stopPropagation(), { passive: true })
    );

    tile.appendChild(bar);
    share.ui = { bar, play, seek, time, mute };
    updateLocalFileShareControls();

    if (!isMobileDevice) {
        setTippy(play, 'Play / Pause', 'top');
        setTippy(mute, 'Mute local playback (viewers still hear it)', 'top');
        setTippy(stop, 'Stop sharing file', 'top');
    }
}

/**
 * Remove the sharer player controls (and their tooltips, or they would linger after the tile is gone)
 * @param {object} share local file share state
 */
function removeLocalFileShareControls(share) {
    if (!share?.ui) return;
    share.ui.bar.querySelectorAll('button').forEach((btn) => btn._tippy?.destroy());
    share.ui.bar.remove();
    share.ui = null;
}

/**
 * Sync the sharer player controls with the file playback
 */
function updateLocalFileShareControls() {
    const share = localFileShare;
    const ui = share?.ui;
    if (!ui) return;
    const { source } = share;
    const playing = !source.paused && !source.ended;
    ui.play.className = playing ? 'fas fa-pause' : 'fas fa-play';
    ui.mute.className = source.muted ? 'fas fa-volume-xmark' : 'fas fa-volume-high';
    const duration = Number.isFinite(source.duration) ? source.duration : 0;
    ui.seek.max = duration;
    if (!share.seeking) ui.seek.value = source.currentTime;
    ui.time.textContent = `${formatMediaTime(source.currentTime)} / ${formatMediaTime(duration)}`;
}

/**
 * Format seconds as m:ss or h:mm:ss
 * @param {number} seconds
 * @returns {string}
 */
function formatMediaTime(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = String(total % 60).padStart(2, '0');
    return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * Stop sharing the local file (stops the screen share it is sent with)
 */
async function stopLocalFileShare() {
    if (!localFileShare) return;
    if (isScreenStreaming) {
        // stopScreenSharing() releases the file share too
        await toggleScreenSharing();
    } else {
        cleanupLocalFileShare();
    }
}

/**
 * Release the shared file: stop playback, tracks and the object URL
 */
function cleanupLocalFileShare() {
    const share = localFileShare;
    if (!share) return;
    localFileShare = null;
    clearInterval(share.drawTimer);
    removeLocalFileShareControls(share);
    share.canvasTrack?.stop();
    share.captured?.getTracks().forEach((track) => track.stop());
    share.source.pause();
    share.source.removeAttribute('src');
    share.source.load();
    URL.revokeObjectURL(share.url);
}

/**
 * Open video url Player as a tile in the video grid (pinnable like the participants tiles)
 * @param {object} config data
 * @param {boolean} isRemote opened by a peer's share
 */
function openVideoUrlPlayer(config, isRemote = false) {
    console.log('Open video Player', config);
    const videoSrc = config.video_src;
    const videoType = getVideoType(videoSrc);
    const isAudioShare = videoType === 'audio/mpeg';
    const videoEmbed = getYoutubeEmbed(videoSrc);
    console.log('Video embed', videoEmbed);
    if (!isVideoUrlPlayerOpen) playSound('newMessage');
    resetVideoUrlPlayerSync();
    removeVideoUrlPlayerTile();
    const media = createVideoUrlPlayerTile(videoEmbed, videoSrc, videoType, isAudioShare);
    isVideoUrlPlayerOpen = true;
    if (!videoEmbed) {
        initVideoUrlPlayerSync(config, media);
        tryPlaySharedMedia(media, isRemote);
    }
}

/**
 * Shared audio waveform layer. Chromium ignores clicks on an audio-only <video> and a GIF can't be paused,
 * so clicking it toggles playback like a shared video, and while paused the GIF is swapped for a canvas
 * snapshot of its current frame.
 * @param {HTMLVideoElement} video shared audio element
 * @returns {HTMLElement} waveform layer
 */
function createShareAudioVisual(video) {
    const visual = document.createElement('div');
    visual.className = 'shareAudioVisual';
    const gif = document.createElement('img');
    gif.src = images.audioGif;
    gif.alt = '';
    gif.draggable = false;
    const frame = document.createElement('canvas');
    visual.append(gif, frame);

    let frozen = false;
    const update = () => {
        const playing = !video.paused && !video.ended;
        if (playing) {
            frozen = false;
        } else if (!frozen && gif.complete && gif.naturalWidth) {
            frame.width = gif.naturalWidth;
            frame.height = gif.naturalHeight;
            frame.getContext('2d').drawImage(gif, 0, 0);
            frozen = true;
        }
        visual.classList.toggle('paused', frozen);
    };
    ['play', 'pause', 'ended'].forEach((event) => video.addEventListener(event, update));
    gif.addEventListener('load', update);
    update();

    visual.addEventListener('click', (e) => {
        e.preventDefault();
        if (video.paused || video.ended) {
            video.play().catch((err) => console.warn('[shareAudioVisual] Play failed', err));
        } else {
            video.pause();
        }
    });
    return visual;
}

/**
 * Create the shared media tile: YouTube iframe or <video> (audio files too, with the waveform layer)
 * @param {string|boolean} videoEmbed YouTube embed url
 * @param {string} videoSrc media url
 * @param {string} videoType media type
 * @param {boolean} isAudioShare shared media is an audio file
 * @returns {HTMLElement} media element
 */
function createVideoUrlPlayerTile(videoEmbed, videoSrc, videoType, isAudioShare) {
    const tile = document.createElement('div');
    const navBar = document.createElement('div');
    const pinBtn = document.createElement('button');
    const fsBtn = document.createElement('button');
    const closeBtn = document.createElement('button');
    let media;

    tile.id = '__shareVideo';
    tile.className = 'Camera';
    tile.style.display = isHideALLVideosActive ? 'none' : 'block';
    navBar.className = 'navbar fadein';
    pinBtn.id = '__videoShare_pinUnpin';
    pinBtn.className = className.pinUnpin;
    fsBtn.id = '__videoShare_fullScreen';
    fsBtn.className = className.fullScreen;
    closeBtn.id = '__videoShare_close';
    closeBtn.className = 'fas fa-times';
    closeBtn.setAttribute('aria-label', 'Close the video player');

    if (videoEmbed) {
        media = document.createElement('iframe');
        media.setAttribute('title', 'Video Url Player');
        media.setAttribute('frameborder', '0');
        media.setAttribute(
            'allow',
            'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        );
        media.setAttribute('allowfullscreen', 'true');
        media.src = videoEmbed;
    } else {
        media = document.createElement('video');
        media.type = videoType;
        media.controls = true;
        media.autoplay = true;
        media.playsInline = true;
        media.setAttribute('playsinline', 'true');
        if (isAudioShare) {
            media.preload = 'metadata';
            media.setAttribute('aria-label', 'Shared audio');
        }
        media.src = videoSrc;
    }
    media.id = '__videoShare';

    appendPinButton(navBar, pinBtn);
    !isAudioShare && isVideoFullScreenSupported && navBar.appendChild(fsBtn);
    navBar.appendChild(closeBtn);
    tile.appendChild(navBar);
    tile.appendChild(media);
    if (isAudioShare) tile.appendChild(createShareAudioVisual(media));
    videoMediaContainer.appendChild(tile);

    closeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        closeVideoUrlPlayer();
        emitVideoPlayer('close');
    });
    fsBtn.addEventListener('click', () => toggleVideoUrlPlayerFullScreen(tile, fsBtn));
    handleVideoPinUnpin(media.id, pinBtn.id, tile.id, media.id);
    // Shared media takes the main stage, like a screen share
    !isMobileDevice && !isHideALLVideosActive && pinBtn.click();

    if (!isMobileDevice) {
        setTippy(pinBtn, 'Pin Video', 'bottom');
        setTippy(fsBtn, 'Full Screen', 'bottom');
        setTippy(closeBtn, 'Close the video player', 'bottom');
    }
    adaptAspectRatio();
    return media;
}

/**
 * Toggle full screen on the shared media tile. iPhone Safari exposes webkitRequestFullscreen but it does
 * nothing there, so when fullscreen is disabled, rejected or doesn't kick in, maximize the tile over the page.
 * @param {HTMLElement} tile shared media tile
 * @param {HTMLElement} fsBtn full screen button
 */
function toggleVideoUrlPlayerFullScreen(tile, fsBtn) {
    const maximize = () => toggleVideoUrlPlayerMaximize(tile, fsBtn, true);
    if (tile.classList.contains('share-media-maximized')) return toggleVideoUrlPlayerMaximize(tile, fsBtn, false);
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl === tile) {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
        return;
    }
    const request = tile.requestFullscreen || tile.webkitRequestFullscreen;
    if (!request || !(document.fullscreenEnabled || document.webkitFullscreenEnabled)) return maximize();
    try {
        request.call(tile)?.catch?.((err) => {
            console.warn('[videoUrlPlayer] Full screen failed', err);
            maximize();
        });
    } catch (err) {
        return maximize();
    }
    setTimeout(() => !(document.fullscreenElement || document.webkitFullscreenElement) && maximize(), 500);
}

/**
 * Maximize the shared media tile over the page (CSS fallback for the Fullscreen API).
 * The tile goes fixed and its container is raised above the toolbars, since it is the stacking context.
 * @param {HTMLElement} tile shared media tile
 * @param {HTMLElement|null} fsBtn full screen button
 * @param {boolean} maximize maximize or restore
 */
function toggleVideoUrlPlayerMaximize(tile, fsBtn, maximize) {
    document
        .querySelectorAll('.share-media-maximized-host')
        .forEach((el) => el.classList.remove('share-media-maximized-host'));
    tile.classList.toggle('share-media-maximized', maximize);
    if (maximize && tile.parentElement) tile.parentElement.classList.add('share-media-maximized-host');
    if (fsBtn) fsBtn.className = maximize ? 'fas fa-compress' : className.fullScreen;
}

/**
 * Stop the shared media and remove its tile (unpinning it first if needed)
 */
function removeVideoUrlPlayerTile() {
    const tile = getId('__shareVideo');
    if (!tile) return;
    const media = getId('__videoShare');
    if (media && media.tagName === 'VIDEO') {
        media.pause();
        media.removeAttribute('src');
        media.load();
    }
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl === tile) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    toggleVideoUrlPlayerMaximize(tile, null, false);
    removeVideoPinMediaContainer('__videoShare');
    tile.remove();
    adaptAspectRatio();
}

/**
 * Start the shared media, asking for a tap when autoplay is blocked
 * @param {HTMLVideoElement} video shared media element
 * @param {boolean} isRemote opened by a peer's share
 */
function tryPlaySharedMedia(video, isRemote) {
    const tryPlay = video.play?.();
    if (!tryPlay || typeof tryPlay.catch !== 'function') return;
    tryPlay.catch((err) => {
        console.warn('[openVideoUrlPlayer] Media autoplay blocked, waiting for user interaction', err);
        Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: swBg,
            position: 'center',
            imageUrl: images.share,
            title: 'Play shared media',
            text: 'Autoplay is blocked on this device/browser. Tap Play to start the shared audio/video.',
            confirmButtonText: 'Play',
        }).then((result) => {
            if (!result.isConfirmed || videoUrlPlayerSync?.video !== video) return;
            // Join where the others are now, so this late play doesn't rewind everyone
            const expected = isRemote ? getVideoUrlPlayerExpectedState() : null;
            if (expected && Math.abs(video.currentTime - expected.time) > 1) {
                video.currentTime = expected.time;
            }
            if (expected?.paused) return;
            video.play().catch((playErr) => {
                console.warn('[openVideoUrlPlayer] User-triggered media play failed', playErr);
            });
        });
    });
}

/**
 * Shared media playback sync: play/pause/seek on any player is mirrored to the share audience.
 * The sharer syncs to its audience, a private share's receiver syncs back to the sharer (the server sets peer_id = sender).
 * `expected` is the last known shared state, used to skip events caused by applying a remote sync.
 * @param {object} config data
 * @param {HTMLVideoElement} video shared media element
 */
function initVideoUrlPlayerSync(config, video) {
    const broadcast = !!config.broadcast;
    videoUrlPlayerSync = {
        video: video,
        peer_id: broadcast ? null : config.peer_id,
        broadcast: broadcast,
        expected: { paused: false, time: 0, at: Date.now() },
        timer: null,
    };
    ['play', 'pause', 'seeked'].forEach((event) =>
        video.addEventListener(event, () => scheduleVideoUrlPlayerSync(video))
    );
}

/**
 * Stop syncing the shared media playback
 */
function resetVideoUrlPlayerSync() {
    if (videoUrlPlayerSync) clearTimeout(videoUrlPlayerSync.timer);
    videoUrlPlayerSync = null;
}

/**
 * Get the shared playback state expected now
 * @returns {object|null} { paused, time }
 */
function getVideoUrlPlayerExpectedState() {
    const expected = videoUrlPlayerSync?.expected;
    if (!expected) return null;
    const elapsed = expected.paused ? 0 : (Date.now() - expected.at) / 1000;
    return { paused: expected.paused, time: expected.time + elapsed };
}

/**
 * Debounce local play/pause/seek events before syncing them
 * @param {HTMLVideoElement} video shared media element
 */
function scheduleVideoUrlPlayerSync(video) {
    const sync = videoUrlPlayerSync;
    if (!sync || sync.video !== video) return;
    clearTimeout(sync.timer);
    sync.timer = setTimeout(emitVideoPlayerSync, 250);
}

/**
 * Send the local playback state to the share audience
 */
function emitVideoPlayerSync() {
    const sync = videoUrlPlayerSync;
    if (!sync || !sync.video.isConnected) return;
    const paused = sync.video.paused;
    const time = sync.video.currentTime;
    if (!Number.isFinite(time)) return;
    const expected = getVideoUrlPlayerExpectedState();
    if (expected && expected.paused === paused && Math.abs(expected.time - time) < 1) return;
    sync.expected = { paused, time, at: Date.now() };
    sendToServer('videoPlayer', {
        room_id: roomId,
        peer_name: myPeerName,
        video_action: 'sync',
        peer_id: sync.peer_id,
        broadcast: sync.broadcast,
        paused: paused,
        time: time,
    });
}

/**
 * Apply a peer's play/pause/seek to the local player
 * @param {object} config data
 */
function applyVideoPlayerSync(config) {
    const sync = videoUrlPlayerSync;
    if (!sync || !sync.video.isConnected) return;
    const video = sync.video;
    const time = Number(config.time);
    if (!Number.isFinite(time) || time < 0) return;
    const paused = config.paused === true;
    sync.expected = { paused, time, at: Date.now() };
    if (Math.abs(video.currentTime - time) > 0.5) video.currentTime = time;
    if (paused) {
        if (!video.paused) video.pause();
    } else if (video.paused) {
        video.play().catch((err) => console.warn('[videoPlayerSync] Remote play blocked', err));
    }
}

/**
 * Get video type
 * @param {string} url
 * @returns string video type
 */
function getVideoType(url) {
    if (url.endsWith('.mp4')) return 'video/mp4';
    if (url.endsWith('.mp3')) return 'audio/mpeg';
    if (url.endsWith('.webm')) return 'video/webm';
    if (url.endsWith('.ogg')) return 'video/ogg';
    return 'na';
}

/**
 * Check if video URL is supported
 * @param {string} url
 * @returns boolean true/false
 */
function isVideoTypeSupported(url) {
    if (
        url.endsWith('.mp4') ||
        url.endsWith('.mp3') ||
        url.endsWith('.webm') ||
        url.endsWith('.ogg') ||
        url.includes('youtube.com') ||
        url.includes('youtu.be/')
    )
        return true;
    return false;
}

/**
 * Get youtube embed URL
 * @param {string} url of YouTube video
 * @returns {string} YouTube Embed URL
 */
function getYoutubeEmbed(url) {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[7].length == 11 ? 'https://www.youtube.com/embed/' + match[7] + '?autoplay=1' : false;
}

/**
 * Close Video Url Player
 */
function closeVideoUrlPlayer() {
    console.log('Close video Player', { src: getId('__videoShare')?.src });
    resetVideoUrlPlayerSync();
    removeVideoUrlPlayerTile();
    isVideoUrlPlayerOpen = false;
}

/**
 * Emit video palyer to peers
 * @param {string} video_action type
 * @param {object} config data
 */
function emitVideoPlayer(video_action, config = {}) {
    sendToServer('videoPlayer', {
        room_id: roomId,
        peer_name: myPeerName,
        video_action: video_action,
        video_src: config.video_src,
        peer_id: config.peer_id,
        broadcast: config.broadcast,
    });
}

/**
 * Handle Video Player
 * @param {object} config data
 */
function handleVideoPlayer(config) {
    const { peer_name, video_action, video_src, broadcast } = config;
    //
    switch (video_action) {
        case 'open':
            userLog('toast', `${icons.user} ${peer_name} \n open video player`);
            openVideoUrlPlayer(config, true);
            appendMessage(
                peer_name,
                leftChatAvatar,
                'left',
                `${icons.share} Shared media: <br/><a href="${video_src}" target="_blank" rel="noopener noreferrer">${video_src}</a>`,
                !broadcast,
                null,
                peer_name
            );
            break;
        case 'close':
            userLog('toast', `${icons.user} ${peer_name} \n close video player`);
            closeVideoUrlPlayer();
            break;
        case 'sync':
            applyVideoPlayerSync(config);
            break;
        default:
            break;
    }
}

/**
 * Handle peer kick out event button
 * @param {string} peer_id socket.id
 */
function handlePeerKickOutBtn(peer_id) {
    if (!buttons.remote.showKickOutBtn) return;
    const peerKickOutBtn = getId(peer_id + '_kickOut');
    peerKickOutBtn.addEventListener('click', (e) => {
        isPresenter
            ? kickOut(peer_id)
            : msgPopup('warning', 'Only the presenter can eject participants', 'top-end', 4000);
    });
}

/**
 * Handle peer ban event button
 * @param {string} peer_id socket.id
 */
function handlePeerBanBtn(peer_id) {
    const peerBanBtn = getId(peer_id + '_ban');
    peerBanBtn.addEventListener('click', (e) => {
        isPresenter
            ? kickOut(peer_id, true)
            : msgPopup('warning', 'Only the presenter can ban participants', 'top-end', 4000);
    });
}

/**
 * Eject peer, confirm before
 * @param {string} peer_id socket.id
 * @param {boolean} ban the peer can't join the room again
 */
function kickOut(peer_id, ban = false) {
    const pName = getId(peer_id + '_name').innerText;

    Swal.fire({
        background: swBg,
        position: 'center',
        imageUrl: ban ? images.banned : images.leave,
        ...(ban && { imageWidth: 128, imageHeight: 128 }),
        title: ban ? 'Ban participant' : 'Eject participant',
        text: ban
            ? `Are you sure you want to ban ${pName}? They will not be able to join this room again.`
            : `Are you sure you want to eject ${pName}?`,
        input: 'text',
        inputPlaceholder: 'Reason (optional)',
        inputAttributes: {
            maxlength: 128,
            autocapitalize: 'off',
            autocorrect: 'off',
        },
        showCancelButton: true,
        focusCancel: true,
        customClass: { confirmButton: 'mirotalk-swal-destructive' },
        confirmButtonText: ban ? 'Ban participant' : 'Eject participant',
        cancelButtonText: 'Cancel',
        // SweetAlert 11.4.8 focuses inputs after its initial button focus.
        didOpen: () => Swal.getCancelButton().focus(),
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            // send peer to kick out from room, a banned peer can't rejoin it
            sendToServer('kickOut', {
                room_id: roomId,
                peer_id: peer_id,
                peer_uuid: myPeerUUID,
                peer_name: myPeerName,
                peer_kicked_reason: (result.value || '').trim(),
                ban,
            });
        }
    });
}

/**
 * Start caption if not already started
 * @param {object} config data
 */
function handleCaptionActions(config) {
    const { peer_name, action } = config;

    switch (action) {
        case 'start':
            if (!speechRecognition) {
                userLog(
                    'info',
                    `${peer_name} wants to start captions for this session, but your browser does not support it. Please use a Chromium-based browser like Google Chrome, Microsoft Edge, or Brave.`
                );
                return;
            }

            if (recognitionRunning || !buttons.main.showCaptionRoomBtn) return;

            Swal.fire({
                allowOutsideClick: false,
                allowEscapeKey: false,
                showDenyButton: true,
                background: swBg,
                imageUrl: images.caption,
                title: 'Start Captions',
                text: `${peer_name} wants to start the captions for this session. Would you like to enable them?`,
                confirmButtonText: `Yes`,
                denyButtonText: `No`,
                showClass: { popup: 'animate__animated animate__fadeInDown' },
                hideClass: { popup: 'animate__animated animate__fadeOutUp' },
            }).then((result) => {
                if (result.isConfirmed) {
                    if (!isCaptionBoxVisible) {
                        captionBtn.click();
                    }
                    if (!recognitionRunning) {
                        const { recognitionLanguageIndex, recognitionDialectIndex } = config.data;
                        recognitionLanguage.selectedIndex = recognitionLanguageIndex;
                        updateCountry();
                        recognitionDialect.selectedIndex = recognitionDialectIndex;
                        speechRecognitionStart.click();
                    }
                }
            });
            break;
        case 'stop':
            if (!recognitionRunning || !buttons.main.showCaptionRoomBtn) return;
            toastMessage(
                'warning',
                'Stop captions',
                `${peer_name} has stopped the captions for this session`,
                'top',
                6000
            );
            if (recognitionRunning) {
                speechRecognitionStop.click();
            }
            break;
        default:
            break;
    }
}

/**
 * You will be kicked out from the room and popup the peer name that performed this action
 * @param {object} config data
 */
function handleKickedOut(config) {
    signalingSocket.disconnect();

    const { peer_name, peer_kicked_reason, banned } = config;

    playSound('eject');

    let timerInterval;

    Swal.fire({
        allowOutsideClick: false,
        background: swBg,
        position: 'center',
        imageUrl: banned ? images.banned : images.leave,
        ...(banned && { imageWidth: 128, imageHeight: 128 }),
        title: banned ? 'Banned!' : 'Kicked out!',
        html: renderRoomTemplate('tpl-kicked-out-modal', {
            text: {
                peerName: peer_name,
                reason: peer_kicked_reason && peer_kicked_reason.trim() ? `Reason: ${peer_kicked_reason.trim()}` : '',
            },
        }),
        timer: 5000,
        timerProgressBar: true,
        didOpen: () => {
            Swal.showLoading();
            timerInterval = setInterval(() => {
                const content = Swal.getHtmlContainer();
                if (content) {
                    const b = content.querySelector('b');
                    if (b) b.textContent = Math.ceil(Swal.getTimerLeft() / 1000);
                }
            }, 100);
        },
        willClose: () => {
            clearInterval(timerInterval);
        },
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then(() => {
        return exitRoom('/newcall');
    });
}

/**
 * MiroTalk about info
 */
function showAbout() {
    playSound('newMessage');

    const aboutHtml = brand.about.html;

    Swal.fire({
        background: swBg,
        position: 'center',
        title: brand.about?.title && brand.about.title.trim() !== '' ? brand.about.title : 'WebRTC P2P v2.4.34',
        imageUrl: brand.about?.imageUrl && brand.about.imageUrl.trim() !== '' ? brand.about.imageUrl : images.about,
        customClass: { image: 'img-about' },
        html: renderRoomTemplate('tpl-about-modal', {
            html: {
                aboutHtml,
            },
        }),
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    });
}

/**
 * Init Exit Meeting
 */
function initExitMeeting() {
    return exitRoom('/newcall');
}

/**
 * Leave the Room and create a new one
 */
function leaveRoom() {
    if (isLeavingRoom) return;
    return surveyActive ? leaveFeedback() : exitRoom();
}

/**
 * Exit the Room
 */
async function exitRoom(url = null) {
    if (isLeavingRoom) return;
    isLeavingRoom = true;
    const showRecordingProgress = recordingSavePending;
    try {
        if (showRecordingProgress) {
            Swal.fire({
                allowOutsideClick: false,
                allowEscapeKey: false,
                background: swBg,
                position: 'center',
                title: 'Recording',
                text: 'Please wait while your recording is prepared for download.',
                showConfirmButton: false,
                didOpen: () => Swal.showLoading(),
            });
        }
        await checkRecording();
        if (showRecordingProgress) Swal.close();
        if (pendingRecordingDownload) {
            if (!(await confirmRecordingDownload(pendingRecordingDownload))) return;
            pendingRecordingDownload = null;
        }
        url ? openURL(url) : redirectOnLeave();
    } catch (err) {
        handleRecordingError('Recording save failed: ' + err);
    } finally {
        isLeavingRoom = false;
    }
}

async function confirmRecordingDownload({ blob, file }) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    elemDisplay(link, false);
    link.href = url;
    link.download = file;
    document.body.appendChild(link);
    let downloadStarted = false;
    try {
        const result = await Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: swBg,
            position: 'center',
            title: 'Recording',
            text: 'Download your recording, finish saving it, then continue leaving.',
            confirmButtonText: 'Download recording',
            denyButtonText: 'Continue leaving',
            showDenyButton: true,
            didOpen: () => {
                Swal.getDenyButton().disabled = true;
            },
            preConfirm: () => {
                try {
                    link.click();
                    downloadStarted = true;
                    Swal.getDenyButton().disabled = false;
                } catch (err) {
                    console.error('Recording download failed:', err);
                    Swal.showValidationMessage(translateDialogText('Recording download failed. Please try again.'));
                }
                return false;
            },
            preDeny: () => downloadStarted,
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
        return result.isDenied && downloadStarted;
    } finally {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }
}

/**
 * Ask for feedback when room exit
 */
function leaveFeedback() {
    return Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        showDenyButton: true,
        showCancelButton: true,
        reverseButtons: true,
        focusConfirm: false,
        focusCancel: true,
        background: swBg,
        imageUrl: images.feedback,
        position: 'center',
        title: 'Leave the meeting?',
        text: 'You can optionally rate your MiroTalk experience before you go.',
        confirmButtonText: 'Leave without rating',
        denyButtonText: 'Leave & rate',
        cancelButtonText: 'Stay in meeting',
        customClass: {
            popup: 'mirotalk-leave-feedback-popup',
        },
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed) {
            return exitRoom();
        } else if (result.isDenied) {
            return exitRoom(surveyURL);
        }
    });
}

function redirectOnLeave() {
    const url = new URL(redirectActive ? redirectURL : '/newcall', window.location.href).href;
    const target = isEmbedded
        ? window.parent
        : getQueryParam('mirotalk_widget') === '1' && window.opener && !window.opener.closed
          ? window.opener
          : null;

    if (target) {
        const requestId = `${Date.now()}-${Math.random()}`;
        let acknowledged = false;
        const handleAcknowledgment = (event) => {
            if (event.source !== target || event.data?.type !== 'mirotalk:redirect-ack' || event.data.id !== requestId)
                return;

            acknowledged = true;
            window.removeEventListener('message', handleAcknowledgment);
            if (!isEmbedded) window.close();
        };

        window.addEventListener('message', handleAcknowledgment);
        target.postMessage({ type: 'mirotalk:redirect', url, id: requestId }, '*');
        setTimeout(() => {
            window.removeEventListener('message', handleAcknowledgment);
            // Host did not ack: stay inside the frame and load the destination there
            if (!acknowledged) openURL(url);
        }, 500);
        return;
    }

    openURL(url);
}

/**
 * Make Obj draggable: https://www.w3schools.com/howto/howto_js_draggable.asp
 * @param {object} elmnt father element
 * @param {object} dragObj children element to make father draggable (click + mouse move)
 */
function dragElement(elmnt, dragObj) {
    let pos1 = 0,
        pos2 = 0,
        pos3 = 0,
        pos4 = 0;
    if (dragObj) {
        // if present, the header is where you move the DIV from:
        dragObj.onmousedown = dragMouseDown;
    } else {
        // otherwise, move the DIV from anywhere inside the DIV:
        elmnt.onmousedown = dragMouseDown;
    }

    function dragMouseDown(e) {
        e = e || window.event;
        e.preventDefault();
        // get the mouse cursor position at startup:
        pos3 = e.clientX;
        pos4 = e.clientY;
        document.onmouseup = closeDragElement;
        // call a function whenever the cursor moves:
        document.onmousemove = elementDrag;
    }

    function elementDrag(e) {
        e = e || window.event;
        e.preventDefault();
        // calculate the new cursor position:
        pos1 = pos3 - e.clientX;
        pos2 = pos4 - e.clientY;
        pos3 = e.clientX;
        pos4 = e.clientY;
        // set the element's new position with top boundary check (min 0px):
        let newTop = elmnt.offsetTop - pos2;
        if (newTop < 0) newTop = 0;
        elmnt.style.top = newTop + 'px';
        elmnt.style.left = elmnt.offsetLeft - pos1 + 'px';
    }

    function closeDragElement() {
        // stop moving when mouse button is released:
        document.onmouseup = null;
        document.onmousemove = null;
    }
}

/**
 * Make Obj Undraggable
 * @param {object} elmnt father element
 * @param {object} dragObj children element to make father undraggable
 */
function undragElement(elmnt, dragObj) {
    if (dragObj) {
        dragObj.onmousedown = null;
    } else {
        elmnt.onmousedown = null;
    }
    elmnt.style.top = '';
    elmnt.style.left = '';
}

/**
 * Date Format: https://convertio.co/it/
 * @returns {string} date string format: DD-MM-YYYY-H_M_S
 */
function getDataTimeString() {
    const d = new Date();
    const date = d.toISOString().split('T')[0];
    const time = d.toTimeString().split(' ')[0];
    return `${date}-${time}`;
}

/**
 * Convert bytes to KB-MB-GB-TB
 * @param {object} bytes to convert
 * @returns {string} converted size
 */
function bytesToSize(bytes) {
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    if (bytes == 0) return '0 Byte';
    const i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
    return Math.round(bytes / Math.pow(1024, i), 2) + ' ' + sizes[i];
}

/**
 * Map volume level to a display color
 * @param {number} volume 0-100
 * @returns {string} hex color
 */
function getVolumeColor(volume) {
    if (volume >= 80) return '#FF0000'; // Red
    if (volume >= 50) return '#FFA500'; // Orange
    return '#19bb5c'; // Green
}

/**
 * Handle peer audio volume
 * @param {object} data peer audio
 */
function handlePeerVolume(data) {
    const { peer_id, volume } = data;

    if (volume === 0) return;

    const audioColorTmp = getVolumeColor(volume);

    markPeerSpeaking(peer_id);
    if (isSpeakingHighlight) handleSpeakingTile(peer_id + '_videoWrap');
    handleSpeakingParticipant(peer_id);

    if (!isAudioPitchBar) {
        const remotePeerAvatarImg = getId(peer_id + '_avatar');
        if (remotePeerAvatarImg) {
            applyBoxShadowEffect(remotePeerAvatarImg, audioColorTmp, 100);
        }
        const remotePeerVideo = getId(peer_id + '___video');
        if (remotePeerVideo && remotePeerVideo.classList.contains('videoCircle')) {
            applyBoxShadowEffect(remotePeerVideo, audioColorTmp, 100);
        }
        return;
    }

    const remotePitchBar = getId(peer_id + '_pitch_bar');
    if (!remotePitchBar) return;
    remotePitchBar.style.backgroundColor = audioColorTmp;
    remotePitchBar.style.height = volume + '%';
    clearTimeout(peerVolumeTimers[peer_id]);
    peerVolumeTimers[peer_id] = setTimeout(function () {
        remotePitchBar.style.backgroundColor = '#19bb5c';
        remotePitchBar.style.height = '0%';
    }, 100);
}

/**
 * Handle my audio volume
 * @param {object} data my audio
 */
function handleMyVolume(data) {
    const { volume } = data;

    if (volume === 0) return;

    const audioColorTmp = getVolumeColor(volume);

    if (isSpeakingHighlight) handleSpeakingTile('myVideoWrap');

    if (!isAudioPitchBar || !myPitchBar) {
        const localPeerAvatarImg = getId('myVideoAvatarImage');
        if (localPeerAvatarImg) {
            applyBoxShadowEffect(localPeerAvatarImg, audioColorTmp, 100);
        }
        if (myVideo && myVideo.classList.contains('videoCircle')) {
            applyBoxShadowEffect(myVideo, audioColorTmp, 100);
        }
        return;
    }
    myPitchBar.style.backgroundColor = audioColorTmp;
    myPitchBar.style.height = volume + '%';
    clearTimeout(myVolumeTimer);
    myVolumeTimer = setTimeout(function () {
        myPitchBar.style.backgroundColor = '#19bb5c';
        myPitchBar.style.height = '0%';
    }, 100);
}

/**
 * Show the speaking border on a camera tile (grid, pinned or screen-share overlay).
 * Volume updates keep arriving while someone talks: hold the border briefly so short pauses don't flicker it.
 * @param {string} tileId myVideoWrap or <peer_id>_videoWrap
 * @param {number} holdMs
 */
function handleSpeakingTile(tileId, holdMs = 600) {
    getId(tileId)?.classList.add('speaking');
    clearTimeout(speakingTileTimers.get(tileId));
    speakingTileTimers.set(
        tileId,
        setTimeout(() => {
            getId(tileId)?.classList.remove('speaking');
            speakingTileTimers.delete(tileId);
        }, holdMs)
    );
}

function clearSpeakingTiles() {
    speakingTileTimers.forEach((timer) => clearTimeout(timer));
    speakingTileTimers.clear();
    document.querySelectorAll('.speaking').forEach((tile) => tile.classList.remove('speaking'));
}

/**
 * Participants list: ring around the avatar and mixer bars while the peer speaks, held like the tile border.
 * @param {string} peerId
 * @param {number} holdMs
 */
function handleSpeakingParticipant(peerId, holdMs = 600) {
    const itemId = peerId + '_pMsgBtn';
    getId(itemId)?.classList.add('speaking');
    clearTimeout(speakingParticipantTimers.get(itemId));
    speakingParticipantTimers.set(
        itemId,
        setTimeout(() => {
            getId(itemId)?.classList.remove('speaking');
            speakingParticipantTimers.delete(itemId);
        }, holdMs)
    );
}

/**
 * Apply Box Shadow effect to element
 * @param {object} element
 * @param {string} color
 * @param {integer} delay ms
 */
function applyBoxShadowEffect(element, color, delay = 200) {
    if (element) {
        element.style.boxShadow = `0 0 20px ${color}`;
        setTimeout(() => {
            element.style.boxShadow = 'none';
        }, delay);
    }
}

/**
 * Cancel any pending show/hide steps of the disconnect banner.
 */
function clearDisconnectBannerTimers() {
    if (disconnectBannerRafId) {
        cancelAnimationFrame(disconnectBannerRafId);
        disconnectBannerRafId = null;
    }
    if (disconnectBannerHideTimer) {
        clearTimeout(disconnectBannerHideTimer);
        disconnectBannerHideTimer = null;
    }
}

/**
 * Switch the disconnect banner state (null = lost, 'planned', 'reconnected').
 * Transitions are suspended so the previous state's colors/position don't visibly morph into the new one.
 * @param {string|null} mode
 */
function setDisconnectBannerMode(mode) {
    banner.classList.add('no-transition');
    banner.classList.toggle('planned', mode === 'planned');
    banner.classList.toggle('reconnected', mode === 'reconnected');
    void banner.offsetWidth; // flush styles before re-enabling transitions
    banner.classList.remove('no-transition');
}

/**
 * Reveal the disconnect banner on the next frame so its enter animation runs.
 */
function revealDisconnectBanner() {
    disconnectBannerRafId = requestAnimationFrame(() => {
        disconnectBannerRafId = null;
        banner.classList.add('visible');
    });
}

/**
 * Show a persistent banner indicating the signaling server connection was lost.
 */
function showDisconnectBanner() {
    if (!banner) return;
    clearDisconnectBannerTimers();
    setDisconnectBannerMode(null);
    icon.className = 'fa-solid fa-wifi-exclamation';
    title.textContent = 'Connection lost';
    msg.innerHTML = 'Reconnecting to signaling server\u2026';
    spinner.style.opacity = '1';
    revealDisconnectBanner();
}

/**
 * Show a persistent banner indicating the signaling server is restarting (planned update).
 */
function showServerRestartBanner(message) {
    if (!banner) return;
    clearDisconnectBannerTimers();
    setDisconnectBannerMode('planned');
    icon.className = 'fa-solid fa-server';
    title.textContent = 'Server restarting';
    msg.textContent = message || defaultServerRestartBannerMessage;
    spinner.style.opacity = '1';
    revealDisconnectBanner();
}

/**
 * Hide the disconnect banner (or briefly show a reconnected confirmation).
 */
function hideDisconnectBanner() {
    if (!banner) return;
    clearDisconnectBannerTimers();
    if (!banner.classList.contains('visible')) {
        setDisconnectBannerMode(null);
        return;
    }
    setDisconnectBannerMode('reconnected');
    icon.className = 'fa-solid fa-circle-check';
    title.textContent = 'Back online';
    msg.textContent = 'Connection restored successfully';
    disconnectBannerHideTimer = setTimeout(() => {
        banner.classList.remove('visible');
        disconnectBannerHideTimer = setTimeout(() => {
            disconnectBannerHideTimer = null;
            setDisconnectBannerMode(null);
        }, 420);
    }, 2800);
}

/**
 * Basic user logging using https://sweetalert2.github.io & https://animate.style/
 * @param {string} type of popup; use "switch" for immediate settings feedback
 * @param {string} message to popup
 * @param {number|string} timerOrPosition toast duration ms or SweetAlert position
 * @param {number} timer toast duration when a position is supplied
 * @param {boolean} enabled switch state; ON uses success, OFF uses info
 */
function userLog(type, message, timerOrPosition, timer, enabled) {
    const position = typeof timerOrPosition === 'string' ? timerOrPosition : undefined;
    const duration = typeof timerOrPosition === 'number' ? timerOrPosition : timer;
    const isPreJoinDialogActive = () => {
        const popup = Swal.getPopup?.();
        if (!popup) return false;
        return typeof initUser !== 'undefined' && initUser ? popup.contains(initUser) : false;
    };
    const shouldAvoidCenterError = !position && isPreJoinDialogActive();
    switch (type) {
        case 'warning':
        case 'error':
            playSound('alert');
            if ((type === 'warning' || position || shouldAvoidCenterError) && position !== 'center') {
                return showSwalToast({
                    background: swBg,
                    position: position || 'top-end',
                    icon: type,
                    titleText: message,
                    timer: duration,
                });
            }
            return Swal.fire({
                background: swBg,
                position: 'center',
                icon: type,
                title: type === 'warning' ? 'Warning' : 'Error',
                text: message,
                showClass: { popup: 'animate__animated animate__fadeInDown' },
                hideClass: { popup: 'animate__animated animate__fadeOutUp' },
            });
        case 'info':
        case 'success':
            return showSwalToast({
                background: swBg,
                position: position || 'top-end',
                icon: type,
                titleText: message,
                timer: duration,
            });
        case 'success-html':
            return Swal.fire({
                background: swBg,
                position: 'center',
                icon: 'success',
                title: 'Success',
                html: message,
                showClass: { popup: 'animate__animated animate__fadeInDown' },
                hideClass: { popup: 'animate__animated animate__fadeOutUp' },
            });
        case 'switch':
            return showSwalToast(
                {
                    background: swBg,
                    position: position || 'top-end',
                    icon: enabled ? 'success' : 'info',
                    html: message,
                    timer: duration ?? 2000,
                    timerProgressBar: false,
                },
                { immediate: true }
            );
        case 'toast':
            return showSwalToast({
                background: swBg,
                position: position || 'top-end',
                html: message,
                timer: duration,
            });
        // ......
        default:
            alert(message);
            break;
    }
}

/**
 * Popup Toast message
 * @param {string} icon info, success, alert, warning
 * @param {string} title message title
 * @param {string} html message in html format
 * @param {string} position message position
 * @param {integer} duration time popup in ms
 */
function toastMessage(icon, title, html, position = 'top-end', duration) {
    if (['warning', 'error'].includes(icon)) playSound('alert');

    return showSwalToast({
        background: swBg,
        position,
        icon,
        timer: duration,
        title,
        html,
    });
}

/**
 * Popup html message
 * @param {string} icon info, success, alert, warning
 * @param {string} imageUrl image path
 * @param {string} title message title
 * @param {string} html message in html format
 * @param {string} position message position
 * @param {string} redirectURL if set on press ok will be redirected to the URL
 */
function msgHTML(icon, imageUrl, title, html, position = 'center', redirectURL = false) {
    if (['warning', 'error'].includes(icon)) playSound('alert');

    Swal.fire({
        allowOutsideClick: false,
        allowEscapeKey: false,
        background: swBg,
        position: position,
        icon: icon,
        imageUrl: imageUrl,
        title: title,
        html: html,
        showClass: { popup: 'animate__animated animate__fadeInDown' },
        hideClass: { popup: 'animate__animated animate__fadeOutUp' },
    }).then((result) => {
        if (result.isConfirmed && redirectURL) {
            openURL(redirectURL);
        }
    });
}

/**
 * Message popup
 * @param {string} icon info, success, warning, error
 * @param {string} message to show
 * @param {string} position of the toast
 * @param {integer} timer ms before to hide
 */
function msgPopup(icon, message, position = 'top-end', timer) {
    if (['warning', 'error'].includes(icon)) playSound('alert');

    return showSwalToast({
        background: swBg,
        position,
        timer,
        icon,
        titleText: message,
    });
}

/**
 * https://notificationsounds.com/notification-sounds
 * @param {string} name audio to play
 * @param {boolean} force audio
 * @param {string} path of sound files
 */
async function playSound(name, force = false, path = '../sounds/') {
    if (!notifyBySound && !force) return;
    const sound = path + name + '.mp3';
    if (playSoundBuffer(sound)) return;
    const audioToPlay = new Audio(sound);
    try {
        audioToPlay.volume = SOUND_VOLUME;
        await audioToPlay.play();
    } catch (err) {
        // console.error("Cannot play sound", err);
        // Automatic playback failed. (safari)
        return;
    }
}

/**
 * Low-latency notification sounds: decode once into AudioBuffers and play them through Web Audio,
 * avoiding the fetch/decode delay of creating a new HTMLAudioElement on every notification.
 * The AudioContext is resumed on a user gesture (autoplay policy); until a buffer is ready,
 * playSound falls back to HTMLAudioElement.
 */
function getSoundContext() {
    if (soundContext && soundContext.state !== 'closed') return soundContext;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
        soundContext = new AudioContextClass({ latencyHint: 'interactive' });
        soundGain = soundContext.createGain();
        soundGain.gain.value = SOUND_VOLUME;
        soundGain.connect(soundContext.destination);
    } catch (err) {
        console.warn('Sound AudioContext unavailable', err);
        soundContext = null;
        soundGain = null;
    }
    return soundContext;
}

function loadSoundBuffer(url) {
    if (soundBuffers.has(url)) return Promise.resolve(soundBuffers.get(url));
    if (soundBuffersLoading.has(url)) return soundBuffersLoading.get(url);
    const ctx = getSoundContext();
    if (!ctx) return Promise.resolve(null);
    const loading = fetch(url)
        .then((res) => {
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.arrayBuffer();
        })
        .then(
            (data) =>
                // Callback form keeps older Safari (webkitAudioContext) working
                new Promise((resolve, reject) => {
                    const decoding = ctx.decodeAudioData(data, resolve, reject);
                    if (decoding && typeof decoding.then === 'function') decoding.then(resolve, reject);
                })
        )
        .then((buffer) => {
            soundBuffers.set(url, buffer);
            return buffer;
        })
        .catch((err) => {
            console.warn('Sound preload failed', { url, err });
            return null;
        })
        .finally(() => soundBuffersLoading.delete(url));
    soundBuffersLoading.set(url, loading);
    return loading;
}

function playSoundBuffer(url) {
    const ctx = soundContext;
    if (!ctx || ctx.state === 'closed' || !soundGain) return false;
    const buffer = soundBuffers.get(url);
    if (!buffer) {
        loadSoundBuffer(url); // ready for the next time
        return false;
    }
    if (ctx.state !== 'running') {
        // Suspended/interrupted (e.g. Safari after backgrounding): start() would be queued and play late
        ctx.resume().catch(() => {});
        setSoundUnlockListeners(true);
        return false;
    }
    try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(soundGain);
        source.onended = () => source.disconnect();
        source.start(0);
        return true;
    } catch (err) {
        console.warn('Sound buffer playback failed', err);
        return false;
    }
}

function unlockSounds() {
    const ctx = getSoundContext();
    if (!ctx) return setSoundUnlockListeners(false);
    if (!soundBuffers.size && !soundBuffersLoading.size) {
        SOUND_PRELOAD.forEach((name) => loadSoundBuffer('../sounds/' + name + '.mp3'));
    }
    if (ctx.state === 'running') return setSoundUnlockListeners(false);
    // resume() must be invoked inside the user gesture handler
    ctx.resume()
        .then(() => {
            if (ctx.state === 'running') setSoundUnlockListeners(false);
        })
        .catch(() => {});
}

/**
 * Add or remove the user gesture listeners used to unlock the notification sounds AudioContext
 * @param {boolean} enabled
 */
function setSoundUnlockListeners(enabled) {
    const method = enabled ? 'addEventListener' : 'removeEventListener';
    SOUND_UNLOCK_EVENTS.forEach((type) => window[method](type, unlockSounds, true));
}

setSoundUnlockListeners(true);

/**
 * Test speaker by playing a sound through the selected audio output device
 * @param {string} deviceId - Optional audio output device ID. If not provided, uses the currently selected speaker
 * @param {string} name audio to play
 * @param {string} path od sound files
 */
async function playSpeaker(deviceId = null, name, path = '../sounds/') {
    const selectedDeviceId = deviceId || audioOutputSelect?.value;
    if (selectedDeviceId) {
        const sound = path + name + '.mp3';
        const audioToPlay = new Audio(sound);
        try {
            if (typeof audioToPlay.setSinkId === 'function') {
                await audioToPlay.setSinkId(selectedDeviceId);
            }
            audioToPlay.volume = 0.5 * masterOutputVolume;
            await audioToPlay.play();
        } catch (err) {
            console.error('Cannot play test sound:', err);
        }
    } else {
        playSound(name, true);
    }
}

/**
 * Open specified URL
 * @param {string} url to open
 * @param {boolean} blank if true opne url in the new tab
 */
function openURL(url, blank = false) {
    blank ? window.open(url, '_blank') : (window.location.href = url);
}

/**
 * Show-Hide all elements grp by class name
 * @param {string} className to toggle
 * @param {string} displayState of the element
 */
function toggleClassElements(className, displayState) {
    const elements = getEcN(className);
    for (let i = 0; i < elements.length; i++) {
        elements[i].style.display = displayState;
    }
}

/**
 * Check if valid filename
 * @param {string} fileName
 * @returns boolean
 */
function isValidFileName(fileName) {
    const invalidChars = /[\\\/\?\*\|:"<>]/;
    return !invalidChars.test(fileName);
}

/**
 * Check if WebRTC supported
 * @return {boolean} true/false
 */
function checkWebRTCSupported() {
    return !!(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
}

/**
 * Get Html element by Id
 * @param {string} id of the element
 * @returns {object} element
 */
function getId(id) {
    return document.getElementById(id);
}

/**
 * Get all element descendants of node
 * @param {string} selectors
 * @returns all element descendants of node that match selectors.
 */
function getQsA(selectors) {
    return document.querySelectorAll(selectors);
}

/**
 * Get element by selector
 * @param {string} selector
 * @returns element
 */
function getQs(selector) {
    return document.querySelector(selector);
}

/**
 * Set document style property
 * @param {string} key
 * @param {string} value
 * @returns {objects} element
 */
function setSP(key, value) {
    return document.documentElement.style.setProperty(key, value);
}

/**
 * Get Html element by selector
 * @param {string} selector of the element
 * @returns {object} element
 */
function getSl(selector) {
    return document.querySelector(selector);
}

/**
 * Get ALL Html elements by selector
 * @param {string} selector of the element
 * @returns {object} element
 */
function getSlALL(selector) {
    return document.querySelectorAll(selector);
}

/**
 * Get Html element by class name
 * @param {string} className of the element
 * @returns {object} element
 */
function getEcN(className) {
    return document.getElementsByClassName(className);
}

/**
 * Get html element by name
 * @param {string} name
 * @returns element
 */
function getName(name) {
    return document.getElementsByName(name);
}

/**
 * Element style display
 * @param {object} elem
 * @param {boolean} yes true/false
 */
function elemDisplay(element, display, mode = 'inline') {
    element.style.display = display ? mode : 'none';
}

/**
 * Sanitize XSS scripts
 * @param {object} src object
 * @returns sanitized object
 */
function sanitizeXSS(src) {
    return JSON.parse(filterXSS(JSON.stringify(src)));
}

/**
 * Disable element
 * @param {object} elem
 * @param {boolean} disabled
 */
function disable(elem, disabled) {
    elem.disabled = disabled;
}

/**
 * Remove Border Radius
 */
function restoreSplitButtonsBorderRadius() {
    // On mobile we skip dropdown behavior, but ensure split buttons still look rounded.
    document.querySelectorAll('#bottomButtons #audioSplit, #bottomButtons #videoSplit').forEach((group) => {
        group.querySelectorAll('button').forEach((button) => {
            button.style.setProperty('border-radius', '10px', 'important');
        });
        const toggle = group.querySelector('.device-dropdown-toggle');
        if (toggle) toggle.style.setProperty('border-left', 'none', 'important');
    });
}

/**
 * Setup Quick audio/video device switch dropdowns
 */
function setupQuickDeviceSwitchDropdowns() {
    // For now keep this feature only for desktop devices
    if (!isDesktopDevice) {
        restoreSplitButtonsBorderRadius();
        return;
    }

    if (!videoBtn || !audioBtn || !videoDropdown || !audioDropdown || !videoToggle || !audioToggle) {
        return;
    }

    function syncVisibility() {
        // Keep dropdown visible while the corresponding button is visible
        const showVideo = !!videoBtn && useVideo && window.getComputedStyle(videoBtn).display !== 'none';
        const showAudio = !!audioBtn && useAudio && window.getComputedStyle(audioBtn).display !== 'none';
        videoDropdown.classList.toggle('hidden', !showVideo);
        audioDropdown.classList.toggle('hidden', !showAudio);
    }

    function isMenuOpen(menuEl) {
        return !!menuEl && menuEl.classList.contains('show');
    }

    function closeMenu(toggleEl, menuEl) {
        if (!toggleEl || !menuEl) return;
        menuEl.classList.remove('show');
        toggleEl.setAttribute('aria-expanded', 'false');
        if (menuEl === audioMenu) audioMeterManager.stop();
    }

    function openMenu(toggleEl, menuEl, rebuildFn) {
        if (!toggleEl || !menuEl) return;
        if (menuEl === audioMenu) audioMeterManager.active = true;
        if (typeof rebuildFn === 'function') rebuildFn();
        menuEl.classList.add('show');
        toggleEl.setAttribute('aria-expanded', 'true');
    }

    function createDeviceAudioMeter() {
        const meter = document.createElement('span');
        meter.className = 'device-menu-audio-meter';
        const barEls = [];
        for (let i = 0; i < 8; i++) {
            const bar = document.createElement('span');
            bar.className = 'device-meter-bar';
            meter.appendChild(bar);
            barEls.push(bar);
        }
        return { meter, barEls };
    }

    // Live audio input level meters shown next to each microphone in the audio device menu.
    // Uses a single AudioContext and one analyser per device; runs only while the menu is open.
    // The selected microphone is metered from the live mic track: Chrome (macOS) can't open a device
    // that is already capturing with different audio processing (NotReadableError), and a second open
    // capture would also pin the processing of the next mic re-capture.
    const audioMeterManager = {
        active: false,
        rafId: null,
        audioContext: null,
        meters: new Map(), // deviceId -> { stream, track, shared, source, analyser, dataArray }
        barTargets: new Map(), // deviceId -> [barEl, ...]
        failed: new Set(), // devices that could not be opened, not retried until the menu reopens
        pending: new Set(),
        groupIds: new Map(),
        holdSelected: false, // a mic switch is in progress: never open the selected device
        lastRefresh: 0,

        async ensureContext() {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            if (!this.audioContext || this.audioContext.state === 'closed') {
                this.audioContext = new AC();
            }
            if (this.audioContext.state === 'suspended') {
                try {
                    await this.audioContext.resume();
                } catch (err) {
                    /* ignore */
                }
            }
            return this.audioContext;
        },

        setBarTargets(entries) {
            this.barTargets.clear();
            entries.forEach(({ deviceId, barEls }) => {
                if (deviceId) this.barTargets.set(deviceId, barEls);
            });
        },

        async loadGroupIds() {
            try {
                const devices = await navigator.mediaDevices.enumerateDevices();
                this.groupIds.clear();
                devices
                    .filter((d) => d.kind === 'audioinput' && d.deviceId)
                    .forEach((d) => this.groupIds.set(d.deviceId, d.groupId));
            } catch (err) {
                /* ignore */
            }
        },

        // The selected microphone, or the default/communications alias pointing to the same device
        isSelectedMicrophone(deviceId) {
            const selected = audioInputSelect?.value;
            if (!selected) return false;
            if (deviceId === selected) return true;
            const aliases = ['default', 'communications'];
            if (!aliases.includes(deviceId) && !aliases.includes(selected)) return false;
            const groupId = this.groupIds.get(deviceId);
            return !!groupId && groupId === this.groupIds.get(selected);
        },

        // The local mic stays captured (even while muted or being re-captured) whenever it is in use
        isMicrophoneOpen() {
            return this.holdSelected || hasLocalMicrophone();
        },

        async start(entries) {
            if (!isAudioContextSupported()) return;
            this.active = true;
            this.setBarTargets(entries);
            await this.loadGroupIds();
            await this.refresh();
            if (this.active && !this.rafId) {
                this.rafId = requestAnimationFrame(() => this.tick());
            }
        },

        async refresh() {
            this.lastRefresh = Date.now();
            for (const deviceId of Array.from(this.barTargets.keys())) {
                if (!this.active) return;
                await this.syncMeter(deviceId);
            }
        },

        async syncMeter(deviceId) {
            if (this.pending.has(deviceId)) return;
            const selected = this.isSelectedMicrophone(deviceId);
            const liveTrack = selected ? getMicrophoneInputTrack() : null;
            const meter = this.meters.get(deviceId);
            if (meter) {
                const stale =
                    meter.track.readyState === 'ended' ||
                    (meter.shared ? meter.track !== liveTrack : selected && this.isMicrophoneOpen());
                if (!stale) return;
                this.release(deviceId);
            }
            if (selected && this.isMicrophoneOpen()) {
                if (liveTrack) await this.addMeter(deviceId, new MediaStream([liveTrack]), liveTrack, true);
                return;
            }
            if (this.failed.has(deviceId)) return;
            this.pending.add(deviceId);
            try {
                await this.createMeter(deviceId);
            } finally {
                this.pending.delete(deviceId);
            }
        },

        async createMeter(deviceId) {
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        deviceId: { exact: deviceId },
                        echoCancellation: false,
                        noiseSuppression: false,
                        autoGainControl: false,
                    },
                });
            } catch (err) {
                this.failed.add(deviceId);
                console.warn('Audio meter init failed for device', deviceId, err);
                return;
            }
            // The menu closed, or this device became the open microphone, while the capture was starting
            if (!this.active || (this.isSelectedMicrophone(deviceId) && this.isMicrophoneOpen())) {
                stream.getTracks().forEach((t) => t.stop());
                return;
            }
            const added = await this.addMeter(deviceId, stream, stream.getAudioTracks()[0], false);
            if (!added) stream.getTracks().forEach((t) => t.stop());
        },

        async addMeter(deviceId, stream, track, shared) {
            const ctx = await this.ensureContext();
            if (!ctx || !this.active || !track || this.meters.has(deviceId)) return false;
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            analyser.smoothingTimeConstant = 0.6;
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.fftSize);
            this.meters.set(deviceId, { stream, track, shared, source, analyser, dataArray });
            return true;
        },

        // Shared meters only tap the live mic track: never stop it
        release(deviceId) {
            const meter = this.meters.get(deviceId);
            if (!meter) return;
            this.meters.delete(deviceId);
            try {
                meter.source.disconnect();
            } catch (err) {
                /* ignore */
            }
            if (!meter.shared) {
                try {
                    meter.stream.getTracks().forEach((t) => t.stop());
                } catch (err) {
                    /* ignore */
                }
            }
        },

        // Called before switching microphone from the menu, so the new mic is never already open for the meter
        prepareMicrophoneSwitch(deviceId) {
            if (hasLocalMicrophone()) this.holdSelected = true;
            this.release(deviceId);
        },

        tick() {
            if (!this.active) return;
            // The live mic track changes on device switches and noise suppression re-captures
            if (Date.now() - this.lastRefresh > 500) this.refresh();
            this.barTargets.forEach((barEls, deviceId) => {
                if (!this.meters.has(deviceId)) barEls.forEach((bar) => bar.classList.remove('active'));
            });
            this.meters.forEach((meter, deviceId) => {
                const barEls = this.barTargets.get(deviceId);
                if (!barEls || !barEls.length) return;
                meter.analyser.getByteTimeDomainData(meter.dataArray);
                let sum = 0;
                for (let i = 0; i < meter.dataArray.length; i++) {
                    const v = (meter.dataArray[i] - 128) / 128;
                    sum += v * v;
                }
                const rms = Math.sqrt(sum / meter.dataArray.length);
                const level = Math.min(1, rms * 3.5);
                const activeBars = Math.round(level * barEls.length);
                barEls.forEach((bar, i) => bar.classList.toggle('active', i < activeBars));
            });
            this.rafId = requestAnimationFrame(() => this.tick());
        },

        stop() {
            this.active = false;
            if (this.rafId) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }
            Array.from(this.meters.keys()).forEach((deviceId) => this.release(deviceId));
            this.barTargets.clear();
            this.failed.clear();
            this.holdSelected = false;
            if (this.audioContext && this.audioContext.state !== 'closed') {
                try {
                    this.audioContext.close();
                } catch (err) {
                    /* ignore */
                }
            }
            this.audioContext = null;
        },
    };

    function toggleMenu(toggleEl, menuEl, rebuildFn) {
        const open = isMenuOpen(menuEl);
        // only one open at a time
        closeMenu(videoToggle, videoMenu);
        closeMenu(audioToggle, audioMenu);
        if (!open) openMenu(toggleEl, menuEl, rebuildFn);
    }

    function appendMenuHeader(menuEl, iconClass, title) {
        if (!menuEl) return;
        const header = document.createElement('div');
        header.className = 'device-menu-header';

        const icon = document.createElement('i');
        icon.className = iconClass;

        const text = document.createElement('span');
        text.textContent = window.i18n?.t(title, 'labels') || title;
        text.firstChild.__i18nSrc = title;

        header.appendChild(icon);
        header.appendChild(text);
        menuEl.appendChild(header);
    }

    function appendMenuDivider(menuEl) {
        if (!menuEl) return;
        const divider = document.createElement('div');
        divider.className = 'device-menu-divider';
        menuEl.appendChild(divider);
    }

    function appendNoiseSuppressionToggle(menuEl) {
        if (!menuEl) return;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'app-dropdown-action device-menu-toggle-btn';

        const icon = document.createElement('i');
        icon.className = 'fas fa-ear-listen';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'device-menu-label';
        labelSpan.textContent = ` ${window.i18n?.t('Noise Suppression', 'labels') || 'Noise Suppression'}`;

        const toggle = document.createElement('input');
        toggle.id = 'audioMenuNoiseSuppression';
        toggle.className = 'toggle';
        toggle.type = 'checkbox';
        toggle.checked = !!lsSettings.mic_noise_suppression;
        // Clicks are handled on the row to keep the whole item tappable.
        toggle.style.pointerEvents = 'none';

        row.appendChild(icon);
        row.appendChild(labelSpan);
        row.appendChild(toggle);

        row.addEventListener('click', async (e) => {
            e.stopPropagation();
            row.disabled = true;
            lsSettings.mic_noise_suppression_user_set = true;
            lS.setSettings(lsSettings);
            await applyNoiseSuppression(!lsSettings.mic_noise_suppression);
            row.disabled = false;
        });

        menuEl.appendChild(row);
    }

    function appendPushToTalkToggle(menuEl) {
        if (!menuEl) return;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'app-dropdown-action device-menu-toggle-btn';

        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-hand-pointer';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'device-menu-label';
        labelSpan.textContent = ` ${window.i18n?.t('Push to talk', 'labels') || 'Push to talk'}`;

        const toggle = document.createElement('input');
        toggle.id = 'audioMenuPushToTalk';
        toggle.className = 'toggle';
        toggle.type = 'checkbox';
        toggle.checked = switchPushToTalk.checked;
        toggle.style.pointerEvents = 'none';

        row.appendChild(icon);
        row.appendChild(labelSpan);
        row.appendChild(toggle);

        row.addEventListener('click', (e) => {
            e.stopPropagation();
            switchPushToTalk.checked = !switchPushToTalk.checked;
            switchPushToTalk.dispatchEvent(new Event('change'));
        });

        menuEl.appendChild(row);
    }

    function appendAutoFramingToggle(menuEl) {
        if (!menuEl) return;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'app-dropdown-action device-menu-toggle-btn';
        row.disabled = backgroundEffectsBusy || !useVideo;

        const icon = document.createElement('i');
        icon.className = 'fas fa-expand';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'device-menu-label';
        labelSpan.textContent = ` ${window.i18n?.t('Auto framing', 'labels') || 'Auto framing'}`;

        const toggle = document.createElement('input');
        toggle.id = 'videoMenuAutoFraming';
        toggle.className = 'toggle';
        toggle.type = 'checkbox';
        toggle.checked = cameraAutoFraming;
        toggle.style.pointerEvents = 'none';

        row.appendChild(icon);
        row.appendChild(labelSpan);
        row.appendChild(toggle);

        // The menu is rebuilt by updateBackgroundControls() ('background-effects-change')
        row.addEventListener('click', (e) => {
            e.stopPropagation();
            setCameraAutoFraming(!cameraAutoFraming);
        });

        menuEl.appendChild(row);
    }

    function appendGestureHandRaiseToggle(menuEl) {
        if (!menuEl) return;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'app-dropdown-action device-menu-toggle-btn';
        row.setAttribute('aria-pressed', String(gestureHandRaiseEnabled));

        const icon = document.createElement('i');
        icon.className = 'fas fa-hand';

        const labelSpan = document.createElement('span');
        labelSpan.className = 'device-menu-label';
        labelSpan.textContent = ` ${window.i18n?.t('Raise hand by gesture', 'labels') || 'Raise hand by gesture'}`;

        const toggle = document.createElement('input');
        toggle.id = 'videoMenuGestureHandRaise';
        toggle.className = 'toggle gesture-hand-raise-switch';
        toggle.type = 'checkbox';
        toggle.checked = gestureHandRaiseEnabled;
        toggle.style.pointerEvents = 'none';

        row.appendChild(icon);
        row.appendChild(labelSpan);
        row.appendChild(toggle);

        // Not rebuilt on change: setGestureHandRaise() syncs every .gesture-hand-raise-switch
        row.addEventListener('click', (e) => {
            e.stopPropagation();
            setGestureHandRaise(!gestureHandRaiseEnabled);
        });

        menuEl.appendChild(row);
    }

    // The menus stay open after picking a device; actions that open another panel close them explicitly
    function hideDeviceMenu(toggleEl, menuEl) {
        closeMenu(toggleEl, menuEl);
    }

    // Quick "for all" moderation shortcut, same action and permission as the participants list
    function appendMenuModerationAction(menuEl, toggleEl, element, iconClass, label) {
        if (!menuEl || (isRulesActive && !isPresenter)) return;

        appendMenuDivider(menuEl);
        appendMenuHeader(menuEl, 'fas fa-user-shield', 'Moderation');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'app-dropdown-action device-menu-action-btn';
        const icon = document.createElement('i');
        icon.className = iconClass;
        btn.appendChild(icon);
        btn.appendChild(document.createTextNode(` ${label}`));
        btn.addEventListener('click', () => {
            hideDeviceMenu(toggleEl, menuEl);
            disableAllPeers(element);
        });
        menuEl.appendChild(btn);
    }

    function appendSelectOptions(menuEl, selectEl, emptyLabel, rebuildFn, meterCollector) {
        if (!menuEl || !selectEl) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'app-dropdown-action';
            btn.disabled = true;
            btn.textContent = window.i18n?.t(emptyLabel, 'labels') || emptyLabel;
            menuEl.appendChild(btn);
            return;
        }

        const options = Array.from(selectEl.options || []).filter((o) => o && o.value);

        if (options.length === 0) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'app-dropdown-action';
            btn.disabled = true;
            btn.textContent = window.i18n?.t(emptyLabel, 'labels') || emptyLabel;
            menuEl.appendChild(btn);
            return;
        }

        options.forEach((opt) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'app-dropdown-action';
            btn.disabled = selectEl.disabled;

            const isSelected = opt.value === selectEl.value;
            const label = opt.firstChild?.__i18nSrc || opt.textContent || opt.label || opt.value;

            btn.replaceChildren();
            if (isSelected) {
                const icon = document.createElement('i');
                icon.className = 'fas fa-check';
                icon.style.marginRight = '0.5em';
                btn.appendChild(icon);
            } else {
                const spacer = document.createElement('span');
                spacer.style.display = 'inline-block';
                spacer.style.width = '1.25em';
                btn.appendChild(spacer);
            }

            const labelSpan = document.createElement('span');
            labelSpan.className = 'device-menu-label';
            labelSpan.textContent = isSelected ? ` ${label}` : label;
            btn.appendChild(labelSpan);

            // Live audio input level meter (microphones only)
            if (meterCollector) {
                const { meter, barEls } = createDeviceAudioMeter();
                btn.appendChild(meter);
                meterCollector.push({ deviceId: opt.value, barEls });
            }

            btn.addEventListener('click', () => {
                if (selectEl.value === opt.value) return;
                if (meterCollector) audioMeterManager.prepareMicrophoneSwitch(opt.value);
                selectEl.value = opt.value;
                selectEl.dispatchEvent(new Event('change'));
                if (typeof rebuildFn === 'function') rebuildFn();
            });

            menuEl.appendChild(btn);
        });
    }

    function rebuildVideoMenu() {
        if (!videoMenu) return;
        videoMenu.innerHTML = '';

        appendMenuHeader(videoMenu, 'fas fa-video', 'Cameras');
        appendSelectOptions(videoMenu, videoSelect, 'No cameras found', rebuildVideoMenu);

        const showGestureHandRaise = isGestureHandRaiseAvailable();
        if (!autoFramingDiv.hidden || showGestureHandRaise) appendMenuDivider(videoMenu);
        if (!autoFramingDiv.hidden) appendAutoFramingToggle(videoMenu);
        if (showGestureHandRaise) appendGestureHandRaiseToggle(videoMenu);

        if (!backgroundEffectsSection.hidden) {
            appendMenuDivider(videoMenu);
            const backgroundSection = document.createElement('div');
            backgroundSection.id = 'videoMenuBackground';
            backgroundSection.setAttribute('aria-busy', String(backgroundEffectsBusy));
            backgroundSection.addEventListener('click', (event) => event.stopPropagation());
            appendMenuHeader(backgroundSection, 'fas fa-image', 'Background');
            appendSelectOptions(backgroundSection, backgroundEffectSelect, 'Background unavailable', rebuildVideoMenu);

            if (backgroundEffectSelect.value === 'image') {
                const imageGrid = document.createElement('div');
                imageGrid.className = 'camera-bg-grid';
                imageGrid.setAttribute('role', 'group');
                imageGrid.setAttribute('aria-label', 'Background image');
                createCameraBackgroundGrid(imageGrid, backgroundImageInput);
                updateCameraBackgroundGrid(imageGrid);
                backgroundSection.appendChild(imageGrid);
            }

            videoMenu.appendChild(backgroundSection);
        }

        // Add settings button
        appendMenuDivider(videoMenu);
        const settingsBtn = document.createElement('button');
        settingsBtn.type = 'button';
        settingsBtn.className = 'app-dropdown-action device-menu-action-btn';
        const settingsIcon = document.createElement('i');
        settingsIcon.className = 'fas fa-cog';
        settingsBtn.appendChild(settingsIcon);
        settingsBtn.appendChild(document.createTextNode(' Open Video Settings'));
        settingsBtn.addEventListener('click', () => {
            hideDeviceMenu(videoToggle, videoMenu);
            hideShowMySettings();
            // Simulate tab click to open video devices tab
            setTimeout(() => {
                tabVideoBtn.click();
            }, 100);
        });
        videoMenu.appendChild(settingsBtn);

        if (buttons.settings.showHideEveryoneBtn) {
            appendMenuModerationAction(
                videoMenu,
                videoToggle,
                'video',
                'fas fa-video-slash',
                window.i18n?.t('Hide all participants', 'labels') || 'Hide all participants'
            );
        }
    }

    function rebuildAudioMenu() {
        if (!audioMenu) return;
        audioMenu.innerHTML = '';

        appendMenuHeader(audioMenu, 'fas fa-microphone', 'Microphones');
        const audioMeterEntries = [];
        appendSelectOptions(audioMenu, audioInputSelect, 'No microphones found', rebuildAudioMenu, audioMeterEntries);
        if (audioMeterManager.active) audioMeterManager.start(audioMeterEntries);

        const showNoiseSuppression = buttons.settings.customNoiseSuppression && isRNNoiseSupported;
        const showPushToTalk = !isMobileDevice;
        if (showNoiseSuppression || showPushToTalk) {
            appendMenuDivider(audioMenu);
            appendMenuHeader(audioMenu, 'fa-solid fa-sliders', 'Microphone Controls');
            if (showNoiseSuppression) appendNoiseSuppressionToggle(audioMenu);
            if (showPushToTalk) appendPushToTalkToggle(audioMenu);
        }

        appendMenuDivider(audioMenu);

        appendMenuHeader(audioMenu, 'fas fa-volume-high', 'Speakers');
        if (!audioOutputSelect || audioOutputSelect.disabled) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'app-dropdown-action';
            btn.disabled = true;
            btn.textContent = 'Speaker selection not supported';
            audioMenu.appendChild(btn);
        } else {
            appendSelectOptions(audioMenu, audioOutputSelect, 'No speakers found', rebuildAudioMenu);
        }

        // Master output volume
        const volumeRow = document.createElement('div');
        volumeRow.className = 'device-menu-volume-row';

        const volumeIcon = document.createElement('i');
        volumeIcon.className = 'fas fa-volume-high';
        volumeRow.appendChild(volumeIcon);

        const volumeSlider = document.createElement('input');
        volumeSlider.id = 'audioMenuSpeakerVolume';
        volumeSlider.className = 'output-volume-slider';
        volumeSlider.type = 'range';
        volumeSlider.min = '0';
        volumeSlider.max = '100';
        volumeSlider.step = '1';
        volumeSlider.value = speakerVolume ? speakerVolume.value : 100;
        volumeRow.appendChild(volumeSlider);

        const volumeValue = document.createElement('span');
        volumeValue.id = 'audioMenuSpeakerVolumeValue';
        volumeValue.className = 'output-volume-value';
        volumeValue.textContent = `${volumeSlider.value}%`;
        volumeRow.appendChild(volumeValue);

        volumeSlider.addEventListener('input', () => {
            setSpeakerVolume(volumeSlider.value);
        });
        volumeSlider.addEventListener('change', () => {
            lsSettings.speaker_volume = Number(volumeSlider.value);
            lS.setSettings(lsSettings);
        });
        volumeRow.addEventListener('click', (e) => e.stopPropagation());

        audioMenu.appendChild(volumeRow);

        // Add action buttons
        appendMenuDivider(audioMenu);

        // Test speaker button
        const testBtn = document.createElement('button');
        testBtn.type = 'button';
        testBtn.className = 'app-dropdown-action device-menu-action-btn';
        const testIcon = document.createElement('i');
        testIcon.className = 'fa-solid fa-circle-play';
        testBtn.appendChild(testIcon);
        testBtn.appendChild(document.createTextNode(` ${window.i18n?.t('Test speaker', 'buttons') || 'Test speaker'}`));
        testBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            playSpeaker(audioOutputSelect?.value, 'speaker');
        });
        audioMenu.appendChild(testBtn);

        // Settings button
        const settingsBtn = document.createElement('button');
        settingsBtn.type = 'button';
        settingsBtn.className = 'app-dropdown-action device-menu-action-btn';
        const settingsIcon = document.createElement('i');
        settingsIcon.className = 'fas fa-cog';
        settingsBtn.appendChild(settingsIcon);
        settingsBtn.appendChild(
            document.createTextNode(` ${window.i18n?.t('Open Audio Settings', 'labels') || 'Open Audio Settings'}`)
        );
        settingsBtn.addEventListener('click', () => {
            hideDeviceMenu(audioToggle, audioMenu);
            hideShowMySettings();
            // Simulate tab click to open audio devices tab
            setTimeout(() => {
                tabAudioBtn.click();
            }, 100);
        });
        audioMenu.appendChild(settingsBtn);

        if (buttons.settings.showMuteEveryoneBtn) {
            appendMenuModerationAction(
                audioMenu,
                audioToggle,
                'audio',
                'fas fa-microphone-slash',
                window.i18n?.t('Mute all participants', 'labels') || 'Mute all participants'
            );
        }
    }

    // Hover behavior (desktop only). Note: rebuilding alone is invisible if the menu isn't opened.
    const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (supportsHover) {
        const attachHoverDropdown = (toggleEl, menuEl, rebuildFn, closeOtherFn) => {
            if (!toggleEl || !menuEl) return;

            let closeTimeout;
            const cancelClose = () => {
                if (!closeTimeout) return;
                clearTimeout(closeTimeout);
                closeTimeout = null;
            };
            const scheduleClose = () => {
                cancelClose();
                closeTimeout = setTimeout(() => closeMenu(toggleEl, menuEl), 180);
            };

            toggleEl.addEventListener('mouseenter', () => {
                cancelClose();
                if (typeof closeOtherFn === 'function') closeOtherFn();
                openMenu(toggleEl, menuEl, rebuildFn);
            });
            toggleEl.addEventListener('mouseleave', scheduleClose);
            menuEl.addEventListener('mouseenter', cancelClose);
            menuEl.addEventListener('mouseleave', scheduleClose);
        };

        attachHoverDropdown(videoToggle, videoMenu, rebuildVideoMenu, () => closeMenu(audioToggle, audioMenu));
        attachHoverDropdown(audioToggle, audioMenu, rebuildAudioMenu, () => closeMenu(videoToggle, videoMenu));
    }

    videoToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleMenu(videoToggle, videoMenu, rebuildVideoMenu);
    });

    audioToggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleMenu(audioToggle, audioMenu, rebuildAudioMenu);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
        // Menu items are rebuilt on click, so the target may already be detached; use the original event path
        const path = e.composedPath();
        const inVideo = !!videoDropdown && path.includes(videoDropdown);
        const inAudio = !!audioDropdown && path.includes(audioDropdown);
        if (!inVideo) closeMenu(videoToggle, videoMenu);
        if (!inAudio) closeMenu(audioToggle, audioMenu);
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        closeMenu(videoToggle, videoMenu);
        closeMenu(audioToggle, audioMenu);
    });

    // Keep UI synced when settings panel changes device
    if (videoSelect) videoSelect.addEventListener('change', rebuildVideoMenu);
    backgroundEffectSelect.addEventListener('background-effects-change', rebuildVideoMenu);
    if (audioInputSelect) audioInputSelect.addEventListener('change', rebuildAudioMenu);
    if (audioOutputSelect) audioOutputSelect.addEventListener('change', rebuildAudioMenu);

    // Keep arrow buttons visible only when Start buttons are visible
    syncVisibility();
    const observer = new MutationObserver(syncVisibility);
    observer.observe(videoBtn, { attributes: true, attributeFilter: ['class', 'style', 'data-media-unavailable'] });
    observer.observe(audioBtn, { attributes: true, attributeFilter: ['class', 'style', 'data-media-unavailable'] });

    // Re-enumerate & refresh lists on hardware changes
    if (navigator.mediaDevices) {
        let deviceChangeFrame;
        let lastChangeTime = 0;

        navigator.mediaDevices.addEventListener('devicechange', async () => {
            const now = Date.now();

            // Debounce: ignore rapid-fire changes
            if (now - lastChangeTime < 1000) return;
            lastChangeTime = now;

            if (deviceChangeFrame) cancelAnimationFrame(deviceChangeFrame);
            deviceChangeFrame = requestAnimationFrame(async () => {
                console.log('🔄 Audio devices changed - refreshing...');
                // Give OS time to finish routing (especially important on mobile)
                await new Promise((resolve) => setTimeout(resolve, isMobileDevice ? 1500 : 500));
                try {
                    await refreshMyAudioVideoDevices();
                } catch (err) {
                    console.warn('Device refresh failed:', err);
                }
                setTimeout(() => {
                    rebuildVideoMenu();
                    rebuildAudioMenu();
                }, 50);
            });
        });
    }
}

/**
 * Handle dropdown menus on hover (for non-touch devices)
 */
function handleDropdownHover() {
    // Detect if device supports hover (pointer: fine) - works on desktop, tablets with mouse, etc.
    const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    if (!supportsHover) {
        // Touch-only devices - use click behavior only (already handled elsewhere)
        return;
    }

    // Handle Chat dropdown menu hover
    if (msgerDropDownMenuBtn && msgerDropDownContent) {
        let chatTimeoutId;

        const showChatDropdown = () => {
            clearTimeout(chatTimeoutId);
            elemDisplay(msgerDropDownContent, true, 'block');
        };

        const hideChatDropdown = () => {
            chatTimeoutId = setTimeout(() => {
                elemDisplay(msgerDropDownContent, false);
            }, 200);
        };

        msgerDropDownMenuBtn.addEventListener('mouseenter', showChatDropdown);
        msgerDropDownMenuBtn.addEventListener('mouseleave', hideChatDropdown);
        msgerDropDownContent.addEventListener('mouseenter', () => clearTimeout(chatTimeoutId));
        msgerDropDownContent.addEventListener('mouseleave', hideChatDropdown);
    }

    // Handle MsgerCP dropdown menu hover
    if (msgerCPDropDownMenuBtn && msgerCPDropDownContent) {
        let msgerCPTimeoutId;

        const showMsgerCPDropdown = () => {
            clearTimeout(msgerCPTimeoutId);
            elemDisplay(msgerCPDropDownContent, true, 'block');
            elemDisplay(msgerSidebarDropDownContent, false);
        };

        const hideMsgerCPDropdown = () => {
            msgerCPTimeoutId = setTimeout(() => {
                elemDisplay(msgerCPDropDownContent, false);
            }, 200);
        };

        msgerCPDropDownMenuBtn.addEventListener('mouseenter', showMsgerCPDropdown);
        msgerCPDropDownMenuBtn.addEventListener('mouseleave', hideMsgerCPDropdown);
        msgerCPDropDownContent.addEventListener('mouseenter', () => clearTimeout(msgerCPTimeoutId));
        msgerCPDropDownContent.addEventListener('mouseleave', hideMsgerCPDropdown);
    }

    if (msgerSidebarDropDownMenuBtn && msgerSidebarDropDownContent) {
        let msgerSidebarTimeoutId;

        const showMsgerSidebarDropdown = () => {
            clearTimeout(msgerSidebarTimeoutId);
            elemDisplay(msgerSidebarDropDownContent, true, 'block');
            elemDisplay(msgerCPDropDownContent, false);
        };

        const hideMsgerSidebarDropdown = () => {
            msgerSidebarTimeoutId = setTimeout(() => {
                elemDisplay(msgerSidebarDropDownContent, false);
            }, 200);
        };

        msgerSidebarDropDownMenuBtn.addEventListener('mouseenter', showMsgerSidebarDropdown);
        msgerSidebarDropDownMenuBtn.addEventListener('mouseleave', hideMsgerSidebarDropdown);
        msgerSidebarDropDownContent.addEventListener('mouseenter', () => clearTimeout(msgerSidebarTimeoutId));
        msgerSidebarDropDownContent.addEventListener('mouseleave', hideMsgerSidebarDropdown);
    }

    // Handle Whiteboard dropdown menu hover
    if (whiteboardDropDownMenuBtn && whiteboardDropdownMenu) {
        let wbTimeoutId;

        const showWhiteboardDropdown = () => {
            clearTimeout(wbTimeoutId);
            elemDisplay(whiteboardDropdownMenu, true, 'block');
            updateWhiteboardDropdownMaxHeight();
        };

        const hideWhiteboardDropdown = () => {
            wbTimeoutId = setTimeout(() => {
                elemDisplay(whiteboardDropdownMenu, false);
            }, 200);
        };

        whiteboardDropDownMenuBtn.addEventListener('mouseenter', showWhiteboardDropdown);
        whiteboardDropDownMenuBtn.addEventListener('mouseleave', hideWhiteboardDropdown);
        whiteboardDropdownMenu.addEventListener('mouseenter', () => clearTimeout(wbTimeoutId));
        whiteboardDropdownMenu.addEventListener('mouseleave', hideWhiteboardDropdown);
    }

    // Handle Caption dropdown menu hover
    if (captionDropDownMenuBtn && captionDropDownContent) {
        let captionTimeoutId;

        const showCaptionDropdown = () => {
            clearTimeout(captionTimeoutId);
            elemDisplay(captionDropDownContent, true, 'block');
        };

        const hideCaptionDropdown = () => {
            captionTimeoutId = setTimeout(() => {
                elemDisplay(captionDropDownContent, false);
            }, 200);
        };

        captionDropDownMenuBtn.addEventListener('mouseenter', showCaptionDropdown);
        captionDropDownMenuBtn.addEventListener('mouseleave', hideCaptionDropdown);
        captionDropDownContent.addEventListener('mouseenter', () => clearTimeout(captionTimeoutId));
        captionDropDownContent.addEventListener('mouseleave', hideCaptionDropdown);
    }
}

/**
 * Handle click outside of an element
 * @param {object} targetElement
 * @param {object} triggerElement
 * @param {function} callback
 * @param {number} minWidth
 */
function handleClickOutside(targetElement, triggerElement, callback, minWidth = 0) {
    document.addEventListener('click', (e) => {
        if (minWidth && window.innerWidth > minWidth) return;
        let el = e.target;
        let shouldExclude = false;
        while (el) {
            if (el instanceof HTMLElement && (el === targetElement || el === triggerElement)) {
                shouldExclude = true;
                break;
            }
            el = el.parentElement;
        }
        if (!shouldExclude) callback();
    });
}

/**
 * Set media button class based on status
 * @param {object} button - Button element
 * @param {boolean} status - Media status (on/off)
 * @param {string} mediaType - 'audio', 'video', or 'screen'
 */
function setMediaButtonClass(button, status, mediaType) {
    if (!button) return;
    const classMap = {
        audio: status ? className.audioOn : className.audioOff,
        video: status ? className.videoOn : className.videoOff,
        screen: status ? className.screenOff : className.screenOn,
    };
    button.className = classMap[mediaType] || button.className;
}

/**
 * Set multiple media button classes at once
 * @param {Array} buttons - Array of {element, status, mediaType}
 */
function setMediaButtonsClass(buttons) {
    buttons.forEach(({ element, status, mediaType }) => {
        setMediaButtonClass(element, status, mediaType);
    });
}

/**
 * Display multiple elements at once
 * @param {Array} elements - Array of {element, display, mode}
 */
function displayElements(elements) {
    elements.forEach(({ element, display, mode = 'inline' }) => {
        if (element) elemDisplay(element, display, mode);
    });
}

/**
 * Sleep in ms
 * @param {integer} ms milleseconds
 * @returns Promise
 */
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// renderRoomTemplate is defined in roomTemplate.js
