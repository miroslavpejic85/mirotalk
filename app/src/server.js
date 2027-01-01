/*
http://patorjk.com/software/taag/#p=display&f=ANSI%20Regular&t=Server

███████ ███████ ██████  ██    ██ ███████ ██████  
██      ██      ██   ██ ██    ██ ██      ██   ██ 
███████ █████   ██████  ██    ██ █████   ██████  
     ██ ██      ██   ██  ██  ██  ██      ██   ██ 
███████ ███████ ██   ██   ████   ███████ ██   ██                                           

dependencies: {
    @mattermost/client      : https://www.npmjs.com/package/@mattermost/client
    @ngrok/ngrok            : https://www.npmjs.com/package/@ngrok/ngrok
    @sentry/node            : https://www.npmjs.com/package/@sentry/node
    axios                   : https://www.npmjs.com/package/axios
    chokidar                : https://www.npmjs.com/package/chokidar
    colors                  : https://www.npmjs.com/package/colors
    compression             : https://www.npmjs.com/package/compression
    cors                    : https://www.npmjs.com/package/cors
    dompurify               : https://www.npmjs.com/package/dompurify
    dotenv                  : https://www.npmjs.com/package/dotenv
    express                 : https://www.npmjs.com/package/express
    express-openid-connect  : https://www.npmjs.com/package/express-openid-connect
    he                      : https://www.npmjs.com/package/he
    helmet                  : https://www.npmjs.com/package/helmet
    httpolyglot             : https://www.npmjs.com/package/httpolyglot
    jsdom                   : https://www.npmjs.com/package/jsdom
    jsonwebtoken            : https://www.npmjs.com/package/jsonwebtoken
    js-yaml                 : https://www.npmjs.com/package/js-yaml
    nodemailer              : https://www.npmjs.com/package/nodemailer
    openai                  : https://www.npmjs.com/package/openai
    socket.io               : https://www.npmjs.com/package/socket.io
    uuid                    : https://www.npmjs.com/package/uuid
}
*/

/**
 * MiroTalk P2P - Server component
 *
 * @link    GitHub: https://github.com/miroslavpejic85/mirotalk
 * @link    Official Live demo: https://p2p.mirotalk.com
 * @license Open source: AGPLv3 | Commercial/closed source (official channel): https://docs.mirotalk.com/sites/p2p/
 * @author  Miroslav Pejic - miroslav.pejic.85@gmail.com
 * @version 2.7.35
 *
 */

'use strict'; // https://www.w3schools.com/js/js_strict.asp

require('dotenv').config();

const { auth, requiresAuth } = require('express-openid-connect');
const { Server } = require('socket.io');
const httpolyglot = require('httpolyglot');
const compression = require('compression');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const net = require('net');
const path = require('path');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const app = express();
const fs = require('fs');
const checkXSS = require('./xss.js');
const ServerApi = require('./api');
const { getJwtKeys } = require('./jwtSecret');
const { getOidcSecretProblem, isOidcSecretShort, MIN_SECRET_LENGTH } = require('./oidcSecret');
const { resolveTrustProxy, getForwardedIp } = require('./clientIp');
const { getIceServers } = require('./iceServers');
const { encryptPayload, decryptPayload } = require('./tokenPayload');
const MattermostController = require('./mattermost');
const Validate = require('./validate');
const PeerSession = require('./peerSession');
const { PeerRelay, getClientConfig } = require('./peerRelay');
const RoomPassword = require('./roomPassword');
const RoomTimeLimit = require('./roomTimeLimit');
const RoomPolls = require('./roomPolls');
const RoomQuizzes = require('./roomQuizzes');
const RoomBreakouts = require('./roomBreakouts');
const RoomLobby = require('./roomLobby');
const RoomModeration = require('./roomModeration');
const { FeaturePolicy } = require('./featurePolicy');
const { resolveGeoLocationMode, getCountry, GeoLocationRequests } = require('./geoLocation');
const { parseGuestPermissions } = require('./guestPermissions');
const Ai = require('./aiAccess');
const RoomFollowMe = require('./roomFollowMe');
const RemoteControl = require('./remoteControl');
const RoomBans = require('./roomBans');
const HtmlInjector = require('./htmlInjector');
const { buildRobotsTxt, buildSitemapXml } = require('./seo');
const { isPwaEnabled, buildWebManifest, buildServiceWorker } = require('./pwa');
const Host = require('./host');
const Logs = require('./logs');
const { isSensitiveKey } = require('./logRedactor');
const { applyEmbedHeaders, embedAllowedOrigins, embedCsp } = require('./middleware/embedHeaders');
const log = new Logs('server');

// Pending batched quiz answer broadcasts: quiz id -> timeout
const quizBroadcastTimers = new Map();
const QUIZ_ANSWER_BATCH_MS = 150;

/**
 * @param {string} quizId
 */
function cancelQuizBroadcast(quizId) {
    const timer = quizBroadcastTimers.get(quizId);
    if (!timer) return;
    clearTimeout(timer);
    quizBroadcastTimers.delete(quizId);
}

// Central configuration (reads .env via dotenv internally)
const config = require('./config');

// Email alerts and notifications
const nodemailer = require('./lib/nodemailer');

const packageJson = require('../../package.json');

const { loginLimiter, createRoomTokenLimiter, waitingAlertLimiter } = require('./middleware/rateLimiter');
const { isOidcConfiguredPresenter } = require('./oidcPresenter');
const { parseHostUsers, isRoomAllowedForUser } = require('./hostUsers');

const port = config.server.port;
const host = config.server.host;

const authHost = new Host(); // Authenticated IP by Login

// Define paths to the SSL key and certificate files
const keyPath = path.join(__dirname, '../ssl/key.pem');
const certPath = path.join(__dirname, '../ssl/cert.pem');

// Read SSL key and certificate files securely
const options = {
    key: fs.readFileSync(keyPath, 'utf-8'),
    cert: fs.readFileSync(certPath, 'utf-8'),
};

// Server both http and https
const server = httpolyglot.createServer(options, app);

// Handle client errors (malformed/incomplete HTTP requests) gracefully
server.on('clientError', (err, socket) => {
    err.code === 'HPE_HEADER_OVERFLOW' || err.message === 'Parse Error'
        ? log.warn('Client HTTP parse error', { error: err.message, code: err.code })
        : log.warn('Client connection error', { error: err.message, code: err.code });
    if (socket && !socket.destroyed) {
        socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    }
});

// Trust Proxy
const trustProxy = resolveTrustProxy(config);
if (config?.server?.trustProxy === true) {
    log.warn(
        'TRUST_PROXY=true counts as 1 proxy. With more proxies in front of the server (e.g. Cloudflare + nginx) set their number ' +
            '(TRUST_PROXY=2), or clients share the IP of a proxy.'
    );
}

// Cors
const corsOptions = {
    origin: config.cors.origin,
    methods: config.cors.methods,
};

/*  
    Set maxHttpBufferSize from 1e6 (1MB) to 1e7 (10MB)
*/
const io = new Server({
    maxHttpBufferSize: 1e7,
    transports: ['websocket'],
    cors: corsOptions,
    // Enforce the IP allow-list on every Engine.IO handshake (all namespaces), before any socket event is handled
    allowRequest: (req, callback) => {
        if (!ipWhitelist.enabled) return callback(null, true);
        const clientIP = getRequestIP(req);
        if (isIPWhitelisted(clientIP)) return callback(null, true);
        log.info('Forbidden: Socket access denied from this IP address', { clientIP: clientIP });
        callback('Access denied from this IP address.', false);
    },
}).listen(server);

// Keep the same peer id (socket.id) when a client reconnects, so the peers recognize it and keep their peer connection
io.use((socket, next) => {
    const peer_id = PeerSession.getPeerId(socket.handshake.auth);
    if (peer_id) {
        const previousSocket = sockets[peer_id];
        if (previousSocket) {
            // The client is back before its old connection timed out
            previousSocket.replaced = true;
            previousSocket.disconnect(true);
        }
        socket.id = peer_id;
    }
    next();
});

// console.log(io);

// Host protection (disabled by default)
const hostCfg = {
    protected: config.host.protected,
    user_auth: config.host.userAuth,
    // Normalized here too, so an older config.js (raw JSON users) still gets displayname/allowed_rooms defaults
    users: parseHostUsers(
        Array.isArray(config.host.users) && config.host.users.length ? config.host.users : process.env.HOST_USERS
    ),
    authenticated: !config.host.protected,
    maxRoomParticipants: config.host.maxRoomParticipants,
    showActiveRooms: config.host.showActiveRooms,
};

// Validate host user passwords if host protection or user authentication is enabled
if (
    (hostCfg.protected || hostCfg.user_auth) &&
    (!Array.isArray(hostCfg.users) || hostCfg.users.some((user) => !user || !Validate.isValidPassword(user.password)))
) {
    throw new Error('HOST_USERS passwords must contain between 1 and 36 characters');
}

// Fail closed: refuse to start host protection with publicly known credentials
const PUBLIC_DEFAULT_CREDENTIALS = [
    { username: 'admin', password: 'admin' },
    { username: 'guest', password: 'guest' },
    { username: 'MiroTalk', password: 'P2P' },
];
if (
    (hostCfg.protected || hostCfg.user_auth) &&
    hostCfg.users.some((u) =>
        PUBLIC_DEFAULT_CREDENTIALS.some((d) => u.username === d.username && u.password === d.password)
    )
) {
    log.error(
        'HOST_USERS contains publicly known default credentials (admin/admin, guest/guest, MiroTalk/P2P). Set your own in .env'
    );
    process.exit(1);
}

// JWT config - fail closed: refuse to start with a missing, weak or publicly known JWT key
let jwtKeys;
try {
    jwtKeys = getJwtKeys(config.jwt.key);
} catch (err) {
    log.error('Invalid JWT configuration', err.message);
    process.exit(1);
}

const jwtCfg = {
    JWT_EXP: config.jwt.exp,
};

const JWT_VERIFY_OPTIONS = { algorithms: ['HS256'] };

// Short-lived token bound to a room, issued by GET /createRoomToken only to requesters the HTTP
// policy allows to create rooms. The Socket.IO `join` event requires it to open a new room when
// OIDC is enabled, because the socket carries no OIDC session of its own.
const CREATE_ROOM_TOKEN_EXP = '2m';

/**
 * Creates a short-lived JWT token for creating a room.
 * @param {string} roomId
 * @returns {string} JWT token for creating a room
 */
function createCreateRoomToken(roomId) {
    return jwt.sign({ scope: 'create-room', roomId: String(roomId) }, jwtKeys.createRoom, {
        expiresIn: CREATE_ROOM_TOKEN_EXP,
    });
}

/**
 * Validates a short-lived JWT token for creating a room.
 * @param {string} token JWT token to validate
 * @param {string} roomId Room ID to check against the token
 * @returns {boolean} True if the token is valid for the given room ID, false otherwise
 */
// Short-lived token carrying the display name verified by the OIDC provider, issued by
// GET /oidcIdentity when OIDC_LOCK_USERNAME is enabled. The Socket.IO `join` event trusts the
// name inside it instead of the client-supplied one.
const IDENTITY_TOKEN_EXP = '2m';

function createIdentityToken(name) {
    return jwt.sign({ scope: 'oidc-identity', name }, jwtKeys.identity, { expiresIn: IDENTITY_TOKEN_EXP });
}

function getVerifiedIdentityName(token) {
    if (!OIDC.enabled || !OIDC.lockUsername || !token || typeof token !== 'string') return null;
    try {
        const decoded = jwt.verify(token, jwtKeys.identity, JWT_VERIFY_OPTIONS);
        return decoded?.scope === 'oidc-identity' && decoded.name ? String(decoded.name) : null;
    } catch {
        return null;
    }
}

function isCreateRoomTokenValid(token, roomId) {
    if (!token || typeof token !== 'string') return false;
    try {
        const decoded = jwt.verify(token, jwtKeys.createRoom, JWT_VERIFY_OPTIONS);
        return decoded?.scope === 'create-room' && decoded.roomId === String(roomId);
    } catch {
        return false;
    }
}

// Room presenters
const roomPresenters = config.presenters;

// Short-lived token bound to a room, issued by GET /oidcPresenterToken only to an OIDC session whose
// verified email or sub is in PRESENTERS. The socket carries no OIDC session, so it proves it at join.
const OIDC_PRESENTER_TOKEN_EXP = '2m';

function createOidcPresenterToken(roomId) {
    return jwt.sign({ scope: 'oidc-presenter', roomId: String(roomId) }, jwtKeys.oidcPresenter, {
        expiresIn: OIDC_PRESENTER_TOKEN_EXP,
    });
}

function isOidcPresenterTokenValid(token, roomId) {
    if (!OIDC.enabled || !token || typeof token !== 'string') return false;
    try {
        const decoded = jwt.verify(token, jwtKeys.oidcPresenter, JWT_VERIFY_OPTIONS);
        return decoded?.scope === 'oidc-presenter' && decoded.roomId === String(roomId);
    } catch {
        return false;
    }
}

// Same for the logged-in OIDC user, whoever it is: lets features restricted to some users recognize it
function createOidcUserToken(roomId, { sub, email, email_verified }) {
    const user = { sub, email, email_verified };
    return jwt.sign({ scope: 'oidc-user', roomId: String(roomId), user }, jwtKeys.oidcUser, {
        expiresIn: OIDC_PRESENTER_TOKEN_EXP,
    });
}

function getOidcTokenUser(token, roomId) {
    if (!OIDC.enabled || !token || typeof token !== 'string') return null;
    try {
        const decoded = jwt.verify(token, jwtKeys.oidcUser, JWT_VERIFY_OPTIONS);
        return decoded?.scope === 'oidc-user' && decoded.roomId === String(roomId) ? decoded.user : null;
    } catch {
        return null;
    }
}

// True when every route requires an OIDC login. The OIDC middleware covers only Express, so the Socket.IO events
// available before the join must ask for the user token. Like express-openid-connect, authRequired defaults to true.
function isOidcLoginRequired() {
    return Boolean(OIDC.enabled) && String(OIDC.config?.authRequired).toLowerCase() !== 'false';
}

// Breakout rooms (disabled by default): when disabled every breakout request is ignored.
// Config files created before this option fall back to the env variable.
const breakoutRoomsEnabled = (config.breakoutRooms?.enabled ?? process.env.BREAKOUT_ROOMS_ENABLED === 'true') === true;

// Room ban (enabled by default): presenters can keep an ejected participant out of the room.
// Config files created before this option fall back to the env variable.
const banEnabled = (config.ban?.enabled ?? process.env.ROOM_BAN_ENABLED !== 'false') === true;

// Lobby: default state of new rooms (presenters toggle it per room).
// Config files created before this option fall back to the env variable.
const lobbyEnabled = (config.lobby?.enabled ?? process.env.LOBBY_ENABLED === 'true') === true;

// Presenter handover (enabled by default): when no presenter is left in a room, a participant takes over.
// The delay lets a presenter who reloads the page or loses the connection come back first.
// Config files created before this option fall back to the env variables.
const presenterHandoverEnabled =
    (config.presenterHandover?.enabled ?? process.env.PRESENTER_HANDOVER_ENABLED !== 'false') === true;
const presenterHandoverDelay = Number(
    config.presenterHandover?.delaySeconds ?? (process.env.PRESENTER_HANDOVER_DELAY || 30)
);
const PRESENTER_HANDOVER_DELAY_MS = (presenterHandoverDelay > 0 ? presenterHandoverDelay : 30) * 1000;

// Remote control with RustDesk (disabled by default): presenters ask, participants accept or decline.
// Config files created before this option fall back to the env variables.
const remoteControl = RemoteControl.resolveSettings(config.remoteControl ?? RemoteControl.fromEnv());

// Moderation: same text as public/js/roomModeration.js, translated by the client
const POLLS_NOT_ALLOWED = 'The presenter does not allow participants to create polls or quizzes';

// Breakout rooms: ticket issued by the server with each move order, proving at join time that
// the peer was sent to this room (bypasses room creation/lock checks and carries the presenter role).
// A ticket is honored while its session is open; a ticket back to the main room also stays valid
// for a short time after the session is closed, so the last peers can still return.
// Tickets are tracked by id, so moving a peer again or kicking it out revokes them.
const BREAKOUT_TICKET_EXP = '12h';
const BREAKOUT_RETURN_WINDOW_MS = RoomBreakouts.ORPHAN_STATE_TTL_MS;
// Close a session when all its rooms stayed empty for this long (moves reload the page, so rooms are briefly empty)
const BREAKOUT_IDLE_MS = 60 * 1000;

function createBreakoutToken({ room, main, sid, uuid, presenter, granted }) {
    const jti = uuidV4();
    const token = jwt.sign(
        {
            scope: 'breakout',
            room: String(room),
            main: String(main),
            sid: String(sid),
            uuid: String(uuid || ''),
            presenter: presenter === true,
            granted: granted === true,
        },
        jwtKeys.breakout,
        { expiresIn: BREAKOUT_TICKET_EXP, jwtid: jti }
    );
    return { token, jti };
}

/**
 * @param {string} token
 * @param {string} roomId room being joined
 * @param {string} peerUuid peer_uuid sent with the join
 * @returns {{ main: string, presenter: boolean, granted: boolean, jti: string }|null} valid ticket for this room and peer
 */
function getBreakoutTicket(token, roomId, peerUuid) {
    if (!breakoutRoomsEnabled || !token || typeof token !== 'string') return null;
    try {
        const decoded = jwt.verify(token, jwtKeys.breakout, JWT_VERIFY_OPTIONS);
        if (decoded?.scope !== 'breakout' || decoded.room !== String(roomId)) return null;
        if (decoded.uuid !== String(peerUuid || '')) return null;
        if (!RoomBreakouts.isTicketValid(decoded)) return null;
        return {
            main: decoded.main,
            presenter: decoded.presenter === true,
            granted: decoded.granted === true,
            jti: decoded.jti,
        };
    } catch {
        return null;
    }
}

// Swagger config
const yaml = require('js-yaml');
const swaggerDocument = yaml.load(fs.readFileSync(path.join(__dirname, '/../api/swagger.yaml'), 'utf8'));

// Api config
const { v4: uuidV4 } = require('uuid');
const apiBasePath = '/api/v1'; // api endpoint path
const api_docs = host + apiBasePath + '/docs'; // api docs
const api_key_secret = config.api.keySecret;
const api_disabled = config.api.disabled;
const api_manage_meetings = config.api.manageMeetings === true;

// Ngrok config
const ngrok = require('@ngrok/ngrok');
const ngrokEnabled = config.ngrok.enabled;
const ngrokAuthToken = config.ngrok.authToken;

// Handle WebHook
const webhook = {
    enabled: config.webhook?.enabled || false,
    url: config.webhook?.url || 'http://localhost:8888/webhook-endpoint',
};

// Stun (https://bloggeek.me/webrtcglossary/stun/)
// Turn (https://bloggeek.me/webrtcglossary/turn/)
const turnServerEnabled = config.webrtc.turn.enabled;

// Test Stun and Turn connection with query params
// const testStunTurn = host + '/icetest?iceServers=' + JSON.stringify(getIceServers(config.webrtc));
const testStunTurn = host + '/icetest';

// IP Lookup
const IPLookupEnabled = config.ipLookup.enabled;

// Location shared by the participants when a presenter asks for it
const geoLocationMode = resolveGeoLocationMode(config.geoLocation?.mode);
const geoLocationRequests = new GeoLocationRequests();

// Survey URL
const surveyEnabled = config.survey.enabled;
const surveyURL = config.survey.url;

// Redirect URL
const redirectEnabled = config.redirect.enabled;
const redirectURL = config.redirect.url;

// Sentry config
const Sentry = require('@sentry/node');
const sentryEnabled = config.sentry.enabled;
const sentryDSN = config.sentry.dsn;
const sentryTracesSampleRate = config.sentry.tracesSampleRate;

// Slack API
const nodeCrypto = require('crypto');
const slackEnabled = config.slack.enabled;
const slackSigningSecret = config.slack.signingSecret;

function safeCompareSecret(provided, expected) {
    const a = Buffer.from(String(provided));
    const b = Buffer.from(String(expected));
    if (a.length !== b.length) return false;
    return nodeCrypto.timingSafeEqual(a, b);
}

// Setup sentry client
if (sentryEnabled && typeof sentryDSN === 'string' && sentryDSN.trim()) {
    log.info('Sentry monitoring started...');

    Sentry.init({
        dsn: sentryDSN,
        tracesSampleRate: sentryTracesSampleRate,
    });

    const logLevels = config.sentry.logLevels;

    const stripAnsi = (str) => (typeof str === 'string' ? str.replace(/\u001b\[[0-9;]*m/g, '') : str);

    const originalConsole = {};
    logLevels.forEach((level) => {
        originalConsole[level] = console[level];
        console[level] = function (...args) {
            const cleanArgs = args.map(stripAnsi);
            switch (level) {
                case 'warn':
                    Sentry.captureMessage(cleanArgs.join(' '), 'warning');
                    break;
                case 'error':
                    args[0] instanceof Error
                        ? Sentry.captureException(args[0])
                        : Sentry.captureException(new Error(cleanArgs.join(' ')));
                    break;
            }
            originalConsole[level].apply(console, args);
        };
    });

    // log.error('Sentry error', { foo: 'bar' });
    // log.warn('Sentry warning');
}

// OpenAI/ChatGPT
let chatGPT;
const configChatGPT = config.chatGPT || {};
if (configChatGPT.enabled) {
    if (configChatGPT.apiKey) {
        const { OpenAI } = require('openai');
        const configuration = {
            baseURL: configChatGPT.basePath || undefined,
            apiKey: configChatGPT.apiKey,
            timeout: configChatGPT.timeout || 120000,
        };
        chatGPT = new OpenAI(configuration);
    } else {
        log.warning('ChatGPT seems enabled, but you missing the apiKey!');
    }
}

// Who can use the AI assistants, and how much
// What the server owner locks for every room (POLICY_*)
const featurePolicy = new FeaturePolicy(config.featurePolicy);
RoomModeration.setPolicy(featurePolicy);
for (const { env, value } of featurePolicy.invalid) {
    log.warn(`${env}: unknown value, only presenters can use the feature. Use host, on, presenters or off`, { value });
}

const aiAccess = new Ai.AiAccess(Ai.resolveAllowedUsers(config), featurePolicy.getAiMode());
const aiLimits = Ai.resolveLimits(config.aiLimits);
const aiUsageLimiter = Ai.createUsageLimiter(aiLimits);

function getChatGPTParams(messages) {
    const reasoningEffort = configChatGPT.reasoning_effort ?? 'none';
    const params = {
        model: configChatGPT.model || 'gpt-6-luna',
        messages,
        max_completion_tokens: configChatGPT.max_tokens || 1000,
    };
    if (reasoningEffort) params.reasoning_effort = reasoningEffort;
    // Reasoning models reject temperature unless reasoning effort is 'none'
    if (!reasoningEffort || reasoningEffort === 'none') {
        params.temperature = Number.isFinite(configChatGPT.temperature) ? configChatGPT.temperature : 0;
    }
    return params;
}

// Chat translation (OpenAI-compatible). The API key never leaves the server.
const chatTranslationLib = require('./lib/chatTranslation');
const configChatTranslation = config.chatTranslation || {};
let chatTranslationClient = null;
let chatTranslationLimiter = null;
if (configChatTranslation.enabled) {
    if (configChatTranslation.apiKey) {
        const { OpenAI } = require('openai');
        chatTranslationClient = new OpenAI({
            baseURL: configChatTranslation.basePath || undefined,
            apiKey: configChatTranslation.apiKey,
        });
        chatTranslationLimiter = chatTranslationLib.createRateLimiter(configChatTranslation.rateLimit || 20, 60 * 1000);
        log.info('Chat translation enabled', { model: configChatTranslation.model });
    } else {
        log.warning('Chat translation seems enabled, but you missing the apiKey!');
    }
}
const chatTranslationClientConfig = chatTranslationClient
    ? {
          enabled: true,
          maxChars: configChatTranslation.maxChars || 1000,
          languages: chatTranslationLib.getPublicLanguages(),
      }
    : { enabled: false };

// GIF search (KLIPY)
const GIF_CONTENT_FILTERS = ['off', 'low', 'medium', 'high'];
const configGifSearch = config.gifSearch || {};
const gifSearchClientConfig =
    configGifSearch.enabled && configGifSearch.apiKey
        ? {
              enabled: true,
              apiKey: String(configGifSearch.apiKey).trim(),
              contentFilter: GIF_CONTENT_FILTERS.includes(configGifSearch.contentFilter)
                  ? configGifSearch.contentFilter
                  : 'high',
          }
        : false;
if (configGifSearch.enabled && !configGifSearch.apiKey) {
    log.warning('GIF search (KLIPY) seems enabled, but you missing the apiKey!');
}

// Whisper Speech-to-Text (OpenAI-compatible, server-side transcription).
// Whisper is an asynchronous SIDE-CHANNEL: it transcribes short audio segments
// sent by the browser and returns text. It is intentionally NOT part of the
// WebRTC media path, so it can never block, delay or modify peer audio/video.
const configWhisper = config.whisper || {};
const whisperLib = require('./lib/whisper');
if (configWhisper.enabled) {
    log.info('Whisper transcription enabled', {
        basePath: configWhisper.basePath,
        model: configWhisper.model,
        language: configWhisper.language || 'auto',
        segmentSeconds: configWhisper.segmentSeconds,
    });
}

// IP Whitelist
const ipWhitelist = config.ipWhitelist;

// OIDC - Open ID Connect
const OIDC = config.oidc;

// Fail closed: with a missing or publicly known secret anyone can forge the OIDC session of any user
if (OIDC.enabled) {
    const problem = getOidcSecretProblem(OIDC.config?.secret);
    if (problem) {
        log.error(`${problem}. Set a strong secret (e.g. "openssl rand -hex 32") in SESSION_SECRET.`);
        process.exit(1);
    }
    if (isOidcSecretShort(OIDC.config.secret)) {
        log.warn(`SESSION_SECRET is weak: use at least ${MIN_SECRET_LENGTH} characters (e.g. "openssl rand -hex 32")`);
    }
}

// Custom middleware function for OIDC authentication
function OIDCAuth(req, res, next) {
    if (OIDC.enabled) {
        function handleHostProtected(req) {
            if (!hostCfg.protected) return;

            const ip = authHost.getIP(req);
            hostCfg.authenticated = true;
            authHost.setAuthorizedIP(ip, true);
            // Check...
            log.debug('OIDC ------> Host protected', {
                authenticated: hostCfg.authenticated,
                authorizedIPs: authHost.getAuthorizedIPs(),
            });
        }

        if (req.oidc.isAuthenticated()) {
            log.debug('OIDC ------> User already Authenticated');
            handleHostProtected(req);
            return next();
        }

        // Apply requiresAuth() middleware conditionally
        requiresAuth()(req, res, function () {
            log.debug('OIDC ------> requiresAuth');
            // Check if user is authenticated
            if (req.oidc.isAuthenticated()) {
                log.debug('[OIDC] ------> User isAuthenticated');
                handleHostProtected(req);
                next();
            } else {
                // User is not authenticated
                res.status(401).send('Unauthorized');
            }
        });
    } else {
        next();
    }
}

// Mattermost config
const mattermostCfg = {
    enabled: config.mattermost.enabled,
    server_url: config.mattermost.serverUrl,
    username: config.mattermost.username,
    password: config.mattermost.password,
    token: config.mattermost.token,
    roomTokenExpire: config.mattermost.roomTokenExpire,
    encryptionKey: jwtKeys.mattermost,
    security: hostCfg.protected || OIDC.enabled,
    api_disabled: api_disabled,
};

// stats configuration
const statsData = config.stats;

// directory
const dir = {
    public: path.join(__dirname, '../../', 'public'),
};
// html views
const views = {
    client: path.join(__dirname, '../../', 'public/views/client.html'),
    landing: path.join(__dirname, '../../', 'public/views/landing.html'),
    login: path.join(__dirname, '../../', 'public/views/login.html'),
    newCall: path.join(__dirname, '../../', 'public/views/newcall.html'),
    notFound: path.join(__dirname, '../../', 'public/views/404.html'),
    privacy: path.join(__dirname, '../../', 'public/views/privacy.html'),
    activeRooms: path.join(__dirname, '../../', 'public/views/activeRooms.html'),
    customizeRoom: path.join(__dirname, '../../', 'public/views/customizeRoom.html'),
    stunTurn: path.join(__dirname, '../../', 'public/views/testStunTurn.html'),
    waitingRoom: path.join(__dirname, '../../', 'public/views/waitingRoom.html'),
};

// Branding configuration
const brandHtmlInjection = config.brand?.htmlInjection ?? true;

// File to cache and inject custom HTML data like OG tags and any other elements.
const filesPath = [
    views.landing,
    views.newCall,
    views.client,
    views.login,
    views.activeRooms,
    views.customizeRoom,
    views.waitingRoom,
];
const htmlInjector = new HtmlInjector(filesPath, config.brand || null);

// No prototype: the keys are room names chosen by the clients
const channels = Object.create(null); // collect channels
const sockets = Object.create(null); // collect sockets
const peers = Object.create(null); // collect peers info grp by channels
const presenters = Object.create(null); // collect presenters grp by channels
const presenterHandoverTimers = Object.create(null); // pending presenter handover by channel
const callIds = Object.create(null); // unique id of the running call grp by channels, a new one once everybody left
const wbLocks = Object.create(null); // server-authoritative whiteboard lock state grp by channels
const wbParticipantNames = Object.create(null); // presenter-controlled whiteboard participant attribution state grp by channels
const videoTextAnnotations = Object.create(null); // persistent screen text annotation state grp by channels
const videoDrawingAnnotations = Object.create(null); // persistent screen drawing annotation state grp by channels
const videoDrawingPermissions = Object.create(null);

const roomMetaKeys = new Set(['lock', 'password', 'joinLock']);

function getPeerCount(roomId) {
    if (!peers[roomId]) return 0;
    return Object.keys(peers[roomId]).filter((k) => !roomMetaKeys.has(k)).length;
}

app.set('trust proxy', trustProxy); // Enables trust for proxy headers (e.g., X-Forwarded-For) based on the trustProxy setting

// Guardrail: IP_WHITELIST_ENABLED=true without TRUST_PROXY is almost always a
// misconfiguration. Refuse to start unless explicitly acknowledged via
// IP_WHITELIST_ALLOW_UNTRUSTED_PROXY=true (then only the direct socket IP is matched).
if (ipWhitelist.enabled && !trustProxy) {
    const optIn = String(process.env.IP_WHITELIST_ALLOW_UNTRUSTED_PROXY || '').toLowerCase() === 'true';
    if (!optIn) {
        log.error(
            'IP_WHITELIST_ENABLED=true requires TRUST_PROXY (number of proxies in front, e.g. 1) so that the real client IP can be resolved from a trusted reverse proxy. ' +
                'Without it, X-Forwarded-For is attacker-controlled and the allow-list can be bypassed. ' +
                'If this instance has no proxy in front and you understand that only direct socket addresses will be evaluated, ' +
                'set IP_WHITELIST_ALLOW_UNTRUSTED_PROXY=true to acknowledge.',
            { trustProxy, ipWhitelist }
        );
        process.exit(1);
    }
    log.warn(
        'IP_WHITELIST_ENABLED=true with TRUST_PROXY=false (acknowledged): X-Forwarded-For will be ignored and only the direct socket address is checked.'
    );
}

// Restrict access to specified IP: must be the first middleware so it also covers static files (incl. /views/*.html)
app.use((req, res, next) => {
    if (!ipWhitelist.enabled) return next();
    const clientIP = getIP(req);
    log.debug('Check IP', clientIP);
    if (isIPWhitelisted(clientIP)) {
        next();
    } else {
        log.info('Forbidden: Access denied from this IP address', { clientIP: clientIP });
        res.status(403).json({ error: 'Forbidden', message: 'Access denied from this IP address.' });
    }
});

app.use(helmet.noSniff()); // Enable content type sniffing prevention
app.use(applyEmbedHeaders); // Apply iframe embedding restrictions (CSP frame-ancestors / X-Frame-Options)

// Compress all HTTP responses (including static files) using GZip; must be registered before express.static
app.use(compression());

// Crawler files generated from the configured public URL (OG_URL); must precede express.static
const seoBaseUrl = config.brand?.og?.url || 'https://p2p.mirotalk.com';
app.get('/robots.txt', (req, res) => {
    const blockAll = OIDC.enabled || hostCfg.protected;
    res.type('text/plain').send(buildRobotsTxt(seoBaseUrl, { blockAll }));
});
app.get('/sitemap.xml', (req, res) => {
    if (OIDC.enabled || hostCfg.protected) return res.status(404).sendFile(views.notFound);
    res.type('application/xml').send(buildSitemapXml(seoBaseUrl));
});

// Installable app (PWA): public like other static assets, browsers fetch the manifest without credentials
app.get('/manifest.webmanifest', (req, res) => {
    if (!isPwaEnabled(config.brand)) return res.status(404).sendFile(views.notFound);
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/manifest+json').send(JSON.stringify(buildWebManifest(config.brand)));
});
app.get('/sw.js', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.type('application/javascript').send(buildServiceWorker(config.brand));
});

// Use all static files from the public folder
const soundsDir = path.join(dir.public, 'sounds') + path.sep;
// Camera background clips and posters never change in place (a changed clip gets a new file name):
// browsers keep them for 30 days without revalidating, so selecting one again costs no request
const cameraBackgroundDir = path.join(dir.public, 'images', 'camera-background') + path.sep;
const cameraBackgroundCacheControl = 'public, max-age=2592000, immutable';

function isCameraBackgroundAsset(filePath) {
    return filePath.startsWith(cameraBackgroundDir) && /\.(?:mp4|webm|jpe?g|png|webp)$/i.test(filePath);
}

const staticOptions = {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('.js')) {
            res.setHeader('Content-Type', 'application/javascript');
        }
        // Let browsers reuse notification sounds without revalidating on every play (1 day)
        if (filePath.startsWith(soundsDir) && filePath.endsWith('.mp3')) {
            res.setHeader('Cache-Control', 'public, max-age=86400');
        }
        if (isCameraBackgroundAsset(filePath)) {
            res.setHeader('Cache-Control', cameraBackgroundCacheControl);
            // Express serves .mp4 as application/mp4
            if (filePath.endsWith('.mp4')) res.setHeader('Content-Type', 'video/mp4');
        }
        // Add other headers if needed...
    },
};

// Serve static files from root (/)
app.use(express.static(dir.public, staticOptions));

// Also serve the same files under /mattermost
app.use('/mattermost', express.static(dir.public, staticOptions));

app.use(cors(corsOptions)); // Enable CORS with options
app.use(express.json()); // Parse JSON bodies
app.use(
    express.urlencoded({
        extended: false,
        // Keep the exact bytes received, needed to verify the Slack request signature
        verify: (req, res, buf) => {
            req.rawBody = buf;
        },
    })
); // Parse URL-encoded bodies
// API docs (Scalar), generated from app/api/swagger.yaml
app.get(apiBasePath + '/docs/openapi.json', (req, res) => res.json(swaggerDocument));
app.use(apiBasePath + '/docs', express.static(path.join(__dirname, '../api/docs')));

app.use((req, res, next) => {
    const ipAddress = getIP(req);
    log.debug('New request:', {
        ip: ipAddress,
        method: req.method,
        path: req.originalUrl,
        body: req.body,
        //headers: req.headers,
    });
    next();
});

// Mattermost
const mattermost = new MattermostController(app, mattermostCfg, htmlInjector, views.client);

// Remove trailing slashes in url handle bad requests
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        log.error('Request Error', {
            header: req.headers,
            body: req.body,
            error: err.message,
        });
        return res.status(400).send({ status: 400, message: 'Invalid JSON' }); // Bad request
    }
    if (req.path.substr(-1) === '/' && req.path.length > 1) {
        let query = req.url.slice(req.path.length);
        res.redirect(301, req.path.slice(0, -1) + query);
    } else {
        next();
    }
});

// OpenID Connect - Cache auth() middleware instead of re-creating per request
if (OIDC.enabled) {
    if (OIDC.baseUrlDynamic) {
        // Build an allowlist of origins permitted to be used as the OIDC baseURL.
        // This prevents Host-header injection from rewriting the redirect_uri
        // (see: https://portswigger.net/web-security/host-header).
        // Sources, in order of precedence:
        //   1. config.oidc.allowedDynamicBaseURLs (string[] of full origins)
        //   2. config.oidc.config.baseURL (always trusted)
        const configuredAllowlist = Array.isArray(OIDC.allowedDynamicBaseURLs) ? OIDC.allowedDynamicBaseURLs : [];
        const allowedOrigins = new Set(
            [OIDC.config?.baseURL, ...configuredAllowlist]
                .filter(Boolean)
                .map((u) => {
                    try {
                        return new URL(u).origin;
                    } catch {
                        return null;
                    }
                })
                .filter(Boolean)
        );

        // Cache a middleware instance per host
        const authMiddlewareCache = new Map();

        app.use((req, res, next) => {
            const host = req.headers.host;
            const protocol = req.protocol === 'https' ? 'https' : 'http';
            const cacheKey = `${protocol}://${host}`;

            // Reject Host headers that are not in the configured allowlist.
            // Without this, an attacker can force the OIDC library to emit a
            // redirect_uri pointing to an attacker-controlled domain.
            if (!allowedOrigins.has(cacheKey)) {
                log.warn('OIDC Host header not in allowlist - rejecting request', {
                    host,
                    origin: cacheKey,
                    allowed: [...allowedOrigins],
                });
                return res.status(400).send('Bad Request: invalid Host header');
            }

            if (!authMiddlewareCache.has(cacheKey)) {
                const config = { ...OIDC.config, baseURL: cacheKey };
                authMiddlewareCache.set(cacheKey, auth(config));
            }

            try {
                authMiddlewareCache.get(cacheKey)(req, res, next);
            } catch (err) {
                log.error('OIDC Auth Middleware Error', err);
                process.exit(1);
            }
        });
    } else {
        // Static baseURL: create the middleware once
        app.use(auth(OIDC.config));
    }
}

// Route to display user information
app.get('/profile', OIDCAuth, (req, res) => {
    if (OIDC.enabled) {
        log.debug('OIDC User profile requested', req.oidc.user);
        return res.json(req.oidc.user); // Send user information as JSON
    }
    return res.json({ profile: false });
});

// Authentication Callback Route
app.get('/auth/callback', (req, res, next) => {
    next(); // Let express-openid-connect handle this route
});

// Logout Route
app.get('/logout', (req, res) => {
    if (OIDC.enabled) {
        //
        if (hostCfg.protected) {
            const ip = authHost.getIP(req);
            if (authHost.isAuthorizedIP(ip)) {
                authHost.deleteIP(ip);
            }
            updateHostAuthenticatedFlag();
            //
            log.debug('[OIDC] ------> Logout', {
                authenticated: hostCfg.authenticated,
                authorizedIPs: authHost.getAuthorizedIPs(),
            });
        }
        req.logout(); // Logout user
    }
    res.redirect('/'); // Redirect to the home page after logout
});

// main page
app.get('/', OIDCAuth, (req, res) => {
    if (!OIDC.enabled && hostCfg.protected) {
        updateHostAuthenticatedFlag();
        res.redirect('/login');
    } else {
        return htmlInjector.injectHtml(views.landing, res);
    }
});

// set new room name and join
app.get('/newcall', OIDCAuth, (req, res) => {
    if (!OIDC.enabled && hostCfg.protected) {
        updateHostAuthenticatedFlag();
        res.redirect('/login');
    } else {
        htmlInjector.injectHtml(views.newCall, res);
    }
});

// Get Active rooms
app.get('/activeRooms', OIDCAuth, (req, res) => {
    htmlInjector.injectHtml(views.activeRooms, res);
});

// Get Custom room
app.get('/customizeRoom', OIDCAuth, (req, res) => {
    htmlInjector.injectHtml(views.customizeRoom, res);
});

// Get stats endpoint
app.get('/stats', (req, res) => {
    //log.debug('Send stats', statsData);
    res.send(statsData);
});

// MiroTalk P2P documentation
app.get(['/about'], (req, res) => {
    res.redirect(301, 'https://docs.mirotalk.com/mirotalk-p2p/');
});

// privacy policy
app.get(['/privacy'], (req, res) => {
    res.sendFile(views.privacy);
});

// RustDesk setup page: needs remote control + a self-hosted RustDesk server, and the token of a request unless public
app.get(RemoteControl.SETUP_PATH, (req, res) => {
    const { enabled, setup, isSetupPublic } = remoteControl;
    if (!enabled || !setup || !(isSetupPublic || RemoteControl.isSetupTokenValid(jwtKeys.remoteControl, req.query.t))) {
        return res.status(404).sendFile(views.notFound);
    }
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    res.type('html').send(RemoteControl.renderSetupPage(setup, { appName: config.brand?.app?.name || undefined }));
});

// test Stun and Turn connections
app.get(['/icetest'], (req, res) => {
    if (Object.keys(req.query).length > 0) {
        log.debug('Request Query', req.query);
    }
    res.sendFile(views.stunTurn);
});

// Check if room active (exists)
app.post('/isRoomActive', (req, res) => {
    const { roomId } = checkXSS(req.body);

    if (roomId && (hostCfg.protected || hostCfg.user_auth || OIDC.enabled)) {
        const roomActive = Object.prototype.hasOwnProperty.call(peers, roomId);
        if (roomActive) log.debug('isRoomActive', { roomId, roomActive });
        res.status(200).json({ message: roomActive });
    } else {
        res.status(400).json({ message: 'Unauthorized' });
    }
});

// A guest is still on the "Waiting for host" page: let the host know by email
app.post('/waitingAlert', waitingAlertLimiter, (req, res) => {
    const { roomId } = checkXSS(req.body) || {};

    if (!(hostCfg.protected || hostCfg.user_auth || OIDC.enabled)) {
        return res.status(400).json({ message: 'Unauthorized' });
    }
    if (!Validate.isValidRoomName(roomId) || roomId.length > 256) {
        return res.status(400).json({ message: 'Invalid room' });
    }

    const roomActive = Object.prototype.hasOwnProperty.call(peers, roomId);
    if (!roomActive) nodemailer.sendWaitingAlert({ room_id: roomId });

    // Same answer whether the email was sent or not: the page is public
    res.status(200).json({ message: true });
});

// Check if Widget room active (exists)
app.post('/isWidgetRoomActive', (req, res) => {
    const { roomId } = checkXSS(req.body);
    const roomWidgetActive =
        roomId && roomId === config.brand?.widget?.roomId && Object.prototype.hasOwnProperty.call(peers, roomId);
    log.debug('isWidgetRoomActive', { roomId, roomWidgetActive });
    res.status(200).json({ message: roomWidgetActive });
});

// Issue a short-lived token that authorizes the Socket.IO `join` event to open this room.
// It applies the same room creation policy as the HTTP join routes (OIDC session).
app.get('/createRoomToken', createRoomTokenLimiter, (req, res) => {
    const { room } = checkXSS(req.query);
    const hostRequesterAuthenticated = isHostRequesterAuthenticated(req);

    if (!room || !Validate.isValidRoomName(room)) {
        return res.status(400).json({ message: 'Invalid room' });
    }

    res.set('Cache-Control', 'no-store');

    if (!OIDC.enabled) {
        return res.json({ required: false, token: null });
    }

    // Creation policy only: ignore whether the room currently exists
    const creationPeers = Object.fromEntries(Object.entries(peers).filter(([id]) => id !== room));
    const creationHostCfg = hostCfg.protected
        ? {
              ...hostCfg,
              authenticated: hostRequesterAuthenticated,
          }
        : hostCfg;

    if (!isAllowedRoomAccess('/createRoomToken', req, creationHostCfg, creationPeers, room)) {
        log.warn('Room creation token denied', { room });
        return res.status(403).json({ required: true, token: null });
    }

    return res.json({ required: true, token: createCreateRoomToken(room) });
});

// Issue a short-lived token proving the OIDC session is a configured presenter (PRESENTERS matched
// against the verified email or sub, or '*' for any authenticated OIDC user). The Socket.IO `join` event validates it for this room.
app.get('/oidcPresenterToken', (req, res) => {
    const { room } = checkXSS(req.query);

    if (!room || !Validate.isValidRoomName(room)) {
        return res.status(400).json({ message: 'Invalid room' });
    }

    res.set('Cache-Control', 'no-store');

    if (!OIDC.enabled || !req.oidc?.isAuthenticated?.()) {
        return res.json({ token: null });
    }

    const userToken = createOidcUserToken(room, req.oidc.user || {});

    if (!isOidcConfiguredPresenter(req.oidc.user, roomPresenters)) {
        return res.json({ token: null, userToken });
    }

    return res.json({ token: createOidcPresenterToken(room), userToken });
});

// Issue a short-lived token with the display name verified by the OIDC provider, so the client
// can show it read-only and the Socket.IO `join` event can enforce it (OIDC_LOCK_USERNAME).
app.get('/oidcIdentity', (req, res) => {
    res.set('Cache-Control', 'no-store');

    if (!OIDC.enabled || !OIDC.lockUsername || !req.oidc?.isAuthenticated()) {
        return res.json({ locked: false });
    }

    const user = req.oidc.user || {};
    const rawName = [user.name, user.nickname, user.email].find((v) => typeof v === 'string' && v.trim());
    const name = rawName ? String(checkXSS(rawName.trim())).slice(0, 254) : '';

    if (!name) return res.json({ locked: false });

    return res.json({ locked: true, name, token: createIdentityToken(name) });
});

// Display name configured for the HOST_USERS login in the Bearer peer token. The Socket.IO `join` event
// enforces it from the token itself; this only lets the client show it read-only.
app.get('/hostIdentity', async (req, res) => {
    res.set('Cache-Control', 'no-store');

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (!token || !(await isValidToken(token))) return res.json({ locked: false });

    try {
        const { username, password } = checkXSS(decodeToken(token));
        const hostUser = getAuthPeer(username, password);
        if (!hostUser?.displayname) return res.json({ locked: false });
        return res.json({ locked: true, name: String(checkXSS(hostUser.displayname)).slice(0, 254) });
    } catch {
        return res.json({ locked: false });
    }
});

// Handle Direct join room with params
app.get('/join/', async (req, res) => {
    if (Object.keys(req.query).length > 0) {
        log.debug('Request Query', req.query);
        /* 
            http://localhost:3000/join?room=test&name=mirotalk&audio=1&video=1&screen=0&chat=1&notify=0&hide=0
            https://p2p.mirotalk.com/join?room=test&name=mirotalk&audio=1&video=1&screen=0&chat=1&notify=0&hide=0&duration=00:00:30
            https://mirotalk.up.railway.app/join?room=test&name=mirotalk&audio=1&video=1&screen=0&chat=1&notify=0&hide=0
        */
        const { room, name, audio, video, screen, chat, notify, hide, duration, token } = checkXSS(req.query);

        if (!room) {
            log.warn('/join/params room empty', room);
            return res.status(401).json({ message: 'Direct Room Join: Missing mandatory room parameter!' });
        }

        if (!Validate.isValidRoomName(room)) {
            return res.status(400).json({
                message: 'Invalid Room name!\nPath traversal pattern detected!',
            });
        }

        const allowRoomAccess = isAllowedRoomAccess('/join/params', req, getRequesterHostCfg(req), peers, room);

        if (!allowRoomAccess && !token) {
            return res.status(401).json({ message: 'Direct Room Join Unauthorized' });
        }

        let peerUsername,
            peerPassword = '';
        let isPeerValid = false;
        let isPeerPresenter = false;

        if (token) {
            try {
                // Check if valid JWT token
                const validToken = await isValidToken(token);

                // Not valid token
                if (!validToken) {
                    return res.status(401).json({ message: 'Invalid Token' });
                }

                const { username, password, presenter } = checkXSS(decodeToken(token));
                // Peer credentials
                peerUsername = username;
                peerPassword = password;
                // Check if valid peer
                const hostUser = getAuthPeer(username, password);
                isPeerValid = !!hostUser;
                // Check if presenter
                isPeerPresenter = presenter === '1' || presenter === 'true';
                // HOST_USERS allowed_rooms: this login can't be used for this room
                if (hostUser && !isRoomAllowedForUser(hostUser, room)) {
                    log.warn('Direct Room Join not allowed for this user', { username, room });
                    return res.status(403).json({ message: 'Room not allowed for this user' });
                }
            } catch (err) {
                // Invalid token
                log.error('Direct Join JWT error', err.message);
                return hostCfg.protected || hostCfg.user_auth
                    ? htmlInjector.injectHtml(views.login, res)
                    : htmlInjector.injectHtml(views.landing, res);
            }
        }

        const OIDCUserAuthenticated = OIDC.enabled && req.oidc.isAuthenticated();

        // Peer valid going to auth as host
        if ((hostCfg.protected && isPeerValid && isPeerPresenter) || OIDCUserAuthenticated) {
            const ip = getIP(req);
            hostCfg.authenticated = true;
            authHost.setAuthorizedIP(ip, true);
            log.debug('Direct Join user auth as host done', {
                ip: ip,
                username: peerUsername,
                password: peerPassword,
            });
        }

        // Check if peer authenticated or valid
        if (room && (hostCfg.authenticated || isPeerValid)) {
            // only room mandatory
            return htmlInjector.injectHtml(views.client, res);
        } else {
            return htmlInjector.injectHtml(views.login, res);
        }
    }
    // No room specified
    res.redirect('/');
});

// Join Room by id
app.get('/join/:roomId', function (req, res) {
    //
    const { roomId } = req.params;

    if (!roomId) {
        log.warn('/join/:roomId empty', roomId);
        return res.redirect('/');
    }

    if (!Validate.isValidRoomName(roomId)) {
        log.warn('/join/:roomId invalid', roomId);
        return res.redirect('/');
    }

    const allowRoomAccess = isAllowedRoomAccess('/join/:roomId', req, getRequesterHostCfg(req), peers, roomId);

    if (allowRoomAccess) {
        htmlInjector.injectHtml(views.client, res);
    } else if (OIDC.enabled || hostCfg.protected) {
        // Guest arrived before host opened the room — show waiting page
        htmlInjector.injectHtml(views.waitingRoom, res);
    } else {
        res.redirect('/');
    }
});

// Not specified correctly the room id
app.get('/join/\\*', function (req, res) {
    res.redirect('/');
});

// Login
app.get(['/login'], (req, res) => {
    if (hostCfg.protected || hostCfg.user_auth) {
        return htmlInjector.injectHtml(views.login, res);
    }
    res.redirect('/');
});

// Logged
app.get('/logged', (req, res) => {
    if (!OIDC.enabled && hostCfg.protected) {
        const ip = getIP(req);
        updateHostAuthenticatedFlag();
        if (allowedIP(ip)) {
            res.redirect('/');
        } else {
            res.redirect('/login');
        }
    } else {
        res.redirect('/');
    }
});

/* AXIOS */

// handle login on host protected
app.post('/login', loginLimiter, (req, res) => {
    //
    const ip = getIP(req);
    log.debug(`Request login to host from: ${ip}`, req.body);

    const safeBody = checkXSS(req.body) || {};
    const { username, password } = safeBody;

    if (!username || !password) {
        log.warn('Login failed: missing username or password', req.body);
        return res.status(400).json({ message: 'Missing username or password' });
    }

    if (!Validate.isValidPassword(password)) {
        log.warn('Login failed: invalid password length', { ip });
        return res.status(400).json({ message: 'Invalid password' });
    }

    const hostUser = getAuthPeer(username, password);
    const isPeerValid = !!hostUser;
    const displayname = hostUser?.displayname || username;
    const allowedRooms = hostUser?.allowed_rooms || [];

    // Peer valid going to auth as host
    if (hostCfg.protected && isPeerValid) {
        hostCfg.authenticated = true;
        authHost.setAuthorizedIP(ip, true);
        log.debug('HOST LOGIN OK', {
            ip: ip,
            authorized: authHost.isAuthorizedIP(ip),
            authorizedIps: authHost.getAuthorizedIPs(),
        });
        const token = encodeToken({ username: username, password: password, presenter: true });
        return res.status(200).json({ message: token, displayname, allowedRooms });
    }

    // Peer auth valid
    if (isPeerValid) {
        log.debug('PEER LOGIN OK', { ip: ip, authorized: true });
        const isPresenter = roomPresenters && roomPresenters.includes(username).toString();
        const token = encodeToken({ username: username, password: password, presenter: isPresenter });
        return res.status(200).json({ message: token, displayname, allowedRooms });
    } else {
        return res.status(401).json({ message: 'unauthorized' });
    }
});

// UI buttons configuration (+ conference layout/media defaults, see config.conference)
app.get('/buttons', (req, res) => {
    res.status(200).json({ message: config.buttons ? config.buttons : false, conference: config.conference || null });
});

// UI themes configuration
app.get('/themes', (req, res) => {
    res.status(200).json({ message: config.themes ? config.themes : false });
});

// UI brand configuration
app.get('/brand', (req, res) => {
    res.status(200).json({ message: config.brand && brandHtmlInjection ? config.brand : false });
});

// Join roomId redirect to /join/roomId
app.get('/:roomId', (req, res) => {
    const { roomId } = checkXSS(req.params);

    if (!roomId) {
        log.warn('/:roomId empty', roomId);
        return res.redirect('/');
    }

    // req.params is decoded: re-encode so # ? / % in the name survive the redirect
    let roomPath;
    try {
        roomPath = encodeURIComponent(roomId);
    } catch (err) {
        log.warn('/:roomId not encodable', roomId);
        return res.redirect('/');
    }

    log.debug('Detected roomId --> redirect to /join/roomId');
    res.redirect(`/join/${roomPath}`);
});

/**
    MiroTalk API v1
    For api docs we use: https://github.com/scalar/scalar
*/

// request stats list
app.get(`${apiBasePath}/stats`, (req, res) => {
    // Check if endpoint allowed
    if (api_disabled.includes('stats')) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    // check if user was authorized for the api call
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug('MiroTalk get stats - Unauthorized', {
            header: req.headers,
            body: req.body,
        });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    // Get stats
    const { timestamp, totalRooms, totalPeers } = api.getStats(peers);
    res.json({
        success: true,
        timestamp,
        totalRooms,
        totalPeers,
    });
    // log.debug the output if all done
    log.debug('MiroTalk get stats - Authorized', {
        header: req.headers,
        body: req.body,
        timestamp,
        totalRooms,
        totalPeers,
    });
});

// request token endpoint
app.post(`${apiBasePath}/token`, (req, res) => {
    // Check if endpoint allowed
    if (api_disabled.includes('token')) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    // check if user was authorized for the api call
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug('MiroTalk get token - Unauthorized', {
            header: req.headers,
            body: req.body,
        });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    const { error } = parseTokenPermissions(req.body);
    if (error) return res.status(400).json({ error });
    // Get Token
    const token = api.getToken(req.body);
    res.json({ token: token });
    // log.debug the output if all done
    log.debug('MiroTalk get token - Authorized', {
        header: req.headers,
        body: req.body,
        token: token,
    });
});

// request meetings list
app.get(`${apiBasePath}/meetings`, (req, res) => {
    // Check if endpoint allowed
    if (api_disabled.includes('meetings')) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    // check if user was authorized for the api call
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug('MiroTalk get meetings - Unauthorized', {
            header: req.headers,
            body: req.body,
        });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    // Get meetings
    const meetings = api.getMeetings(peers);
    res.json({ meetings: meetings });
    // log.debug the output if all done
    log.debug('MiroTalk get meetings - Authorized', {
        header: req.headers,
        body: req.body,
        meetings: meetings,
    });
});

// API request meeting room endpoint
app.post(`${apiBasePath}/meeting`, (req, res) => {
    // Check if endpoint allowed
    if (api_disabled.includes('meeting')) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug('MiroTalk get meeting - Unauthorized', {
            header: req.headers,
            body: req.body,
        });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    const meetingURL = api.getMeetingURL();
    res.json({ meeting: meetingURL });
    log.debug('MiroTalk get meeting - Authorized', {
        header: req.headers,
        body: req.body,
        meeting: meetingURL,
    });
});

// API request join room endpoint
app.post(`${apiBasePath}/join`, (req, res) => {
    // Check if endpoint allowed
    if (api_disabled.includes('join')) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug('MiroTalk get join - Unauthorized', {
            header: req.headers,
            body: req.body,
        });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    const { error } = parseTokenPermissions(req.body?.token);
    if (error) return res.status(400).json({ error });
    const joinURL = api.getJoinURL(req.body);
    res.json({ join: joinURL });
    log.debug('MiroTalk get join - Authorized', {
        header: req.headers,
        body: req.body,
        join: joinURL,
    });
});

// request meeting details endpoint
app.get(`${apiBasePath}/meeting/:room`, (req, res) => {
    handleMeetingRequest(req, res, 'get meeting', !api_disabled.includes('meetings'), (api) =>
        api.getMeeting(peers, req.params.room)
    );
});

// request end meeting endpoint
app.delete(`${apiBasePath}/meeting/:room`, (req, res) => {
    const { room } = req.params;
    handleMeetingRequest(req, res, 'end meeting', api_manage_meetings, (api) =>
        api.endMeeting(peers, room, req.body?.message, { rooms: getRoomFamily(room), kickPeer: kickPeerByApi })
    );
});

// request remove participant endpoint
app.delete(`${apiBasePath}/meeting/:room/peer/:peerId`, (req, res) => {
    const { room, peerId } = req.params;
    handleMeetingRequest(req, res, 'remove participant', api_manage_meetings, (api) =>
        api.removePeer(peers, room, peerId, req.body?.message, { kickPeer: kickPeerByApi })
    );
});

// request participant action endpoint
app.post(`${apiBasePath}/meeting/:room/peer/:peerId/action`, (req, res) => {
    const { room, peerId } = req.params;
    handleMeetingRequest(req, res, 'participant action', api_manage_meetings, (api) =>
        api.peerAction(peers, room, peerId, req.body?.action, {
            sendAction: (peer_id, peer_action) =>
                sockets[peer_id]?.emit('peerAction', { peer_id, peer_name: 'API', peer_action }),
        })
    );
});

function handleMeetingRequest(req, res, name, allowed, run) {
    if (!allowed) {
        return res.status(403).json({
            success: false,
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    const { host, authorization } = req.headers;
    const api = new ServerApi(host, authorization, api_key_secret);
    if (!api.isAuthorized()) {
        log.debug(`MiroTalk ${name} - Unauthorized`, { header: req.headers, body: req.body });
        return res.status(403).json({ error: api.getUnauthorizedError() });
    }
    const { status = 200, ...result } = run(api);
    res.status(status).json(result);
    log.debug(`MiroTalk ${name} - Authorized`, { header: req.headers, params: req.params, result });
}

function kickPeerByApi(room_id, peer_id, reason) {
    kickPeer(room_id, peer_id, { peer_name: 'API', peer_kicked_reason: reason, banned: false });
}

/*
    MiroTalk Slack app v1
    https://api.slack.com/authentication/verifying-requests-from-slack
*/

// Slack request meeting room endpoint
app.post('/slack', (req, res) => {
    if (!slackEnabled) return res.end('`Under maintenance` - Please check back soon.');

    // Check if endpoint allowed
    if (api_disabled.includes('slack')) {
        return res.end('`This endpoint has been disabled`. Please contact the administrator for further information.');
    }

    log.debug('Slack', req.headers);

    if (!slackSigningSecret) return res.end('`Slack Signing Secret is empty!`');

    const slackSignature = req.headers['x-slack-signature'];
    const timeStamp = req.headers['x-slack-request-timestamp'];
    const time = Math.floor(new Date().getTime() / 1000);

    // The request timestamp is more than five minutes from local time. It could be a replay attack, so let's ignore it.
    if (Math.abs(time - timeStamp) > 300) return res.end('`Wrong timestamp` - Ignore this request.');

    // Slack always sends URL-encoded bodies, anything else has no raw body to verify
    if (!req.rawBody) return res.end('`Wrong signature` - Verification failed!');

    // Get Signature to compare it later
    const mySignature =
        'v0=' +
        nodeCrypto
            .createHmac('sha256', slackSigningSecret)
            .update('v0:' + timeStamp + ':')
            .update(req.rawBody)
            .digest('hex');

    // Valid Signature return a meetingURL
    if (slackSignature && safeCompareSecret(slackSignature, mySignature)) {
        const host = req.headers.host;
        const meetingURL = getMeetingURL(host);
        log.debug('Slack', { meeting: meetingURL });
        return res.end(meetingURL);
    }
    // Something wrong
    return res.end('`Wrong signature` - Verification failed!');
});

/**
 * Request meeting room endpoint
 * @returns  entrypoint / Room URL for your meeting.
 */
function getMeetingURL(host) {
    return 'http' + (host.includes('localhost') ? '' : 's') + '://' + host + '/join/' + uuidV4();
}

// request active rooms endpoint
app.get(`${apiBasePath}/activeRooms`, (req, res) => {
    // Check if endpoint allowed
    if (!hostCfg.showActiveRooms) {
        return res.status(403).json({
            error: 'This endpoint has been disabled. Please contact the administrator for further information.',
        });
    }
    // Public endpoint gated only by config.ui.rooms.showActive: when enabled it
    // intentionally returns the active rooms list without authorization so the
    // event-zone dashboard (/activeRooms) can display it.
    const { host } = req.headers;
    const api = new ServerApi(host);

    // Get active rooms
    const activeRooms = api.getActiveRooms(peers);
    res.json({ activeRooms: activeRooms });

    // log.debug the output if all done
    log.debug('MiroTalk get active rooms - Authorized', {
        header: req.headers,
        body: req.body,
        activeRooms: activeRooms,
    });
});

// end of MiroTalk API v1

// not match any of page before, so 404 not found
app.use((req, res) => {
    res.sendFile(views.notFound);
});

// Global error handler for URIError and other errors
app.use((err, req, res, next) => {
    if (err instanceof URIError) {
        log.warn('Malformed URI detected', {
            url: req.url,
            ip: getIP(req),
            error: err.message,
        });
        return res.status(400).send({ status: 400, message: 'Invalid URL encoding' });
    }
    // Handle other errors
    log.error('Unhandled error', {
        url: req.url,
        error: err.message,
        stack: err.stack,
    });
    res.status(500).send({ status: 500, message: 'Internal server error' });
});

/**
 * Get Server config
 * @param {string} tunnel
 * @returns server config
 */
function getServerConfig(tunnel = false) {
    return {
        // General Server Information
        server: host,
        server_tunnel: tunnel,
        trust_proxy: trustProxy,
        api_docs: api_docs,

        // Core Configurations
        jwtCfg: jwtCfg,
        cors: corsOptions,
        embed: {
            allowedOrigins: embedAllowedOrigins.length ? embedAllowedOrigins : 'any',
            csp: embedCsp ? embedCsp.csp : 'not set (embedding allowed from any origin)',
        },
        iceServers: getIceServers(config.webrtc),
        test_ice_servers: testStunTurn,
        email: nodemailer.emailCfg.alert ? nodemailer.emailCfg : false,

        // Security, Authorization, and User Management
        oidc: OIDC.enabled ? OIDC : false,
        host_protected: hostCfg.protected || hostCfg.user_auth ? hostCfg : false,
        presenters: roomPresenters,
        ip_whitelist: ipWhitelist.enabled ? ipWhitelist : false,
        api_key_secret: api_key_secret,

        // Media and Connection Settings
        turn_enabled: turnServerEnabled,
        ip_lookup_enabled: IPLookupEnabled,

        // Integrations
        chatGPT_enabled: configChatGPT.enabled ? configChatGPT : false,
        slack_enabled: slackEnabled,
        mattermost_enabled: mattermostCfg.enabled ? mattermostCfg : false,
        webhook: webhook.enabled ? webhook : false,

        // Monitoring and Logging
        sentry_enabled: sentryEnabled,
        stats: statsData.enabled ? statsData : false,

        // Ngrok Configuration
        ngrok: ngrokEnabled
            ? {
                  enabled: ngrokEnabled,
                  token: ngrokAuthToken,
              }
            : false,

        // URLs for Redirection and Survey
        survey: surveyEnabled ? surveyURL : false,
        redirect: redirectEnabled ? redirectURL : false,

        // Widget Configuration
        widget: config.brand?.widget?.enabled ? config.brand.widget : false,

        // Versions and environment information
        environment: config.server.environment,
        app_version: packageJson.version,
        node_version: process.versions.node,
    };
}

/**
 * Expose server to external with https tunnel using ngrok
 * https://ngrok.com
 */
async function ngrokStart() {
    try {
        await ngrok.authtoken(ngrokAuthToken);
        const listener = await ngrok.forward({ addr: port });
        const tunnelUrl = listener.url();
        log.info('Server config', getServerConfig(tunnelUrl));
    } catch (err) {
        log.warn('[Error] ngrokStart', err);
        await ngrok.kill();
        process.exit(1);
    }
}

/**
 * Start Local Server with ngrok https tunnel (optional)
 */
server.listen(port, null, async () => {
    log.debug(
        `%c

	███████╗██╗ ██████╗ ███╗   ██╗      ███████╗███████╗██████╗ ██╗   ██╗███████╗██████╗ 
	██╔════╝██║██╔════╝ ████╗  ██║      ██╔════╝██╔════╝██╔══██╗██║   ██║██╔════╝██╔══██╗
	███████╗██║██║  ███╗██╔██╗ ██║█████╗███████╗█████╗  ██████╔╝██║   ██║█████╗  ██████╔╝
	╚════██║██║██║   ██║██║╚██╗██║╚════╝╚════██║██╔══╝  ██╔══██╗╚██╗ ██╔╝██╔══╝  ██╔══██╗
	███████║██║╚██████╔╝██║ ╚████║      ███████║███████╗██║  ██║ ╚████╔╝ ███████╗██║  ██║
	╚══════╝╚═╝ ╚═════╝ ╚═╝  ╚═══╝      ╚══════╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝ started...

	`,
        'font-family:monospace'
    );

    // https tunnel
    if (ngrokEnabled) {
        await ngrokStart();
    } else {
        log.info('Server config', getServerConfig());
    }

    // Warn if secrets are missing or still the published defaults
    if (!ServerApi.isOwnSecret(api_key_secret)) {
        log.warn(
            'WARNING: API_KEY_SECRET is unset or set to the default value. REST API requests will be rejected until you set your own (e.g. "openssl rand -hex 32")'
        );
    }
    if ((hostCfg.protected || hostCfg.user_auth) && !hostCfg.users.length && !OIDC.enabled) {
        log.warn('WARNING: HOST_USERS is empty, nobody will be able to log in. Set HOST_USERS in .env');
    }
});

/**
 * On peer connected
 * Users will connect to the signaling server, after which they'll issue a "join"
 * to join a particular channel. The signaling server keeps track of all sockets
 * who are in a channel, and on join will send out 'addPeer' events to each pair
 * of users in a channel. When clients receive the 'addPeer' even they'll begin
 * setting up an RTCPeerConnection with one another. During this process they'll
 * need to relay ICECandidate information to one another, as well as SessionDescription
 * information. After all of that happens, they'll finally be able to complete
 * the peer connection and will be in streaming audio/video between eachother.
 */
io.sockets.on('connect', async (socket) => {
    // Security: a malformed packet (missing payload, wrong types) must never take the process down.
    // Socket.IO does not catch listener errors, so every listener is wrapped and failures are contained.
    const registerListener = socket.on.bind(socket);
    socket.on = (event, listener) =>
        registerListener(event, async (...args) => {
            try {
                await listener(...args);
            } catch (err) {
                log.warn('[' + socket.id + '] Socket event handler error', { event, error: err?.message });
                const ack = args[args.length - 1];
                if (event !== 'disconnect' && typeof ack === 'function') ack({ error: 'Invalid request' });
            }
        });

    log.debug('[' + socket.id + '] connection accepted', {
        host: socket.handshake.headers.host?.split(':')[0] || '',
        time: socket.handshake.time,
    });

    socket.channels = Object.create(null);
    sockets[socket.id] = socket;

    const transport = socket.conn.transport.name; // in most cases, "polling"
    log.debug('[' + socket.id + '] Connection transport', transport);

    /**
     * Check upgrade transport
     */
    socket.conn.on('upgrade', () => {
        const upgradedTransport = socket.conn.transport.name; // in most cases, "websocket"
        log.debug('[' + socket.id + '] Connection upgraded transport', upgradedTransport);
    });

    /**
     * On peer disconnected
     */
    socket.on('disconnect', async (reason) => {
        removeIP(socket);
        chatTranslationLimiter?.remove(socket.id);
        aiUsageLimiter.removePeer(socket.id);
        geoLocationRequests.removePeer(socket.id);
        const lobbyRoom = RoomLobby.removePeer(socket.id);
        if (lobbyRoom) notifyLobbyPresenters(lobbyRoom);
        for (let channel in socket.channels) {
            await removePeerFrom(channel, socket, reason);
        }
        log.debug('[' + socket.id + '] disconnected', { reason: reason });
        if (sockets[socket.id] === socket) delete sockets[socket.id];
    });

    /**
     * Messages the peers exchange directly over the DataChannels, relayed here to who can't be reached that way.
     * Same payload and checks for both: { id, ts, to } comes after the payload, old clients don't send it.
     * @param {string} event
     * @param {function} handler (cfg, relay) => Promise, relay is null when the message is for the whole room
     */
    function onPeerMessage(event, handler) {
        socket.on(event, async (cfg, meta, ack) => {
            const relay = PeerRelay.parse(socket.id, meta, ack);
            await handler(cfg, relay);
            await relay?.confirm();
        });
    }

    /**
     * Handle incoming data, res with a callback
     */
    socket.on('data', async (dataObj, ack) => {
        // Socket.IO passes no callback when the client omits the ack id
        const cb = typeof ack === 'function' ? ack : () => {};

        const data = checkXSS(dataObj);

        log.debug('Socket Promise', data);

        if (!Validate.isValidData(data)) return;

        //...
        const { room_id, peer_id, method, params } = data;
        const peer_name = Validate.sanitizePeerName(data.peer_name);

        switch (method) {
            case 'checkPeerName':
                log.debug('Check if peer name exists', { peer_name: peer_name, room_id: room_id });
                // Security: same login as the join, otherwise the names in use are not revealed
                if (
                    isOidcLoginRequired() &&
                    !isPeerInRoom(room_id, socket.id) &&
                    !getOidcTokenUser(data.oidc_user_token, room_id)
                ) {
                    break;
                }
                for (let id in peers[room_id]) {
                    if (peer_id != id && peers[room_id][id]['peer_name'] == peer_name) {
                        log.debug('Peer name found', { peer_name: peer_name, room_id: room_id });
                        cb(true);
                        break;
                    }
                }
                break;
            case 'getChatGPT':
                // https://platform.openai.com/docs/introduction
                // Security: only a joined peer of the room may use the ChatGPT proxy.
                if (!isPeerInRoom(room_id, socket.id)) return cb({ message: 'Room not found' });
                if (!configChatGPT.enabled) return cb({ message: 'ChatGPT seems disabled, try later!' });
                const denial = getAiDenial(room_id, socket.id, 'chatGPT');
                if (denial) return cb({ message: denial });
                // https://platform.openai.com/docs/api-reference/completions/create
                try {
                    const { time } = params || {};
                    // As typed: checkXSS decodes %2F and drops List<String>, and only the sender gets the answer
                    const { prompt, context: history } = dataObj.params || {};
                    const { error: refused, context } = prepareAiRequest(room_id, socket, prompt, history);
                    if (refused) return cb({ message: refused });

                    // Call OpenAI's API to generate response (with retry on transient 5xx errors)
                    const MAX_RETRIES = 3;
                    let completion;
                    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
                        try {
                            completion = await chatGPT.chat.completions.create(getChatGPTParams(context));
                            break; // success
                        } catch (retryError) {
                            const isTransient = retryError.status >= 500 && retryError.status < 600;
                            if (isTransient && attempt < MAX_RETRIES) {
                                const delay = Math.pow(2, attempt) * 500; // 1s, 2s backoff
                                log.warn(
                                    `ChatGPT transient error (attempt ${attempt}/${MAX_RETRIES}), retrying in ${delay}ms`,
                                    {
                                        status: retryError.status,
                                        message: retryError.message,
                                    }
                                );
                                await new Promise((resolve) => setTimeout(resolve, delay));
                            } else {
                                throw retryError;
                            }
                        }
                    }
                    // Extract message from completion
                    const message = completion.choices[0].message.content.trim();
                    // Add response to context
                    context.push({ role: 'assistant', content: message });
                    // Log conversation details
                    log.debug('ChatGPT', {
                        time: time,
                        room: room_id,
                        name: peer_name,
                        context: context,
                        contextLength: context.length,
                    });
                    // Callback response to client
                    cb({ message: message, context: context });
                } catch (error) {
                    if (error.name === 'APIError') {
                        log.error('ChatGPT', {
                            name: error.name,
                            status: error.status,
                            message: error.message,
                            code: error.code,
                            type: error.type,
                        });
                        cb({ message: error.message });
                    } else {
                        // Non-API error
                        log.error('ChatGPT', error);
                        cb({ message: error.message });
                    }
                }
                break;
            //....
            default:
                cb(false);
                break;
        }
        cb(false);
    });

    /**
     * On peer join
     */
    socket.on('join', async (cfg) => {
        await joinRoom(cfg);
    });

    /**
     * Join a room
     * @param {object} cfg join data sent by the peer
     * @param {boolean} [lobbyAdmitted] admitted from the lobby by a presenter
     */
    async function joinRoom(cfg, lobbyAdmitted = false) {
        if (!Validate.isValidData(cfg) || Array.isArray(cfg)) return;

        // Get peer IPv4 (::1 Its the loopback address in ipv6, equal to 127.0.0.1 in ipv4)
        const peer_ip = getSocketIP(socket);

        // Get peer Geo Location
        if (IPLookupEnabled && peer_ip != '::1') {
            cfg.peer_geo = await getPeerGeoLocation(peer_ip);
        }

        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('Join room', config);
        log.debug('[' + socket.id + '] join ', config);

        const {
            channel,
            channel_password,
            peer_uuid,
            peer_name: requested_peer_name,
            peer_avatar: requested_peer_avatar,
            peer_token,
            create_room_token,
            identity_token,
            oidc_presenter_token,
            oidc_user_token,
            peer_video,
            peer_audio,
            peer_video_status,
            peer_audio_status,
            peer_screen_status,
            peer_hand_status,
            peer_rec_status,
            peer_privacy_status,
            room_duration,
            breakout_token,
        } = config;

        // Security: resolved before any room structure is created, a malformed value must not fail a half-done join
        const peer_info = config.peer_info && typeof config.peer_info === 'object' ? config.peer_info : {};
        const { extras } = peer_info;
        const peer_os = joinInfoText(peer_info.osName, peer_info.osVersion);
        const peer_browser = joinInfoText(peer_info.browserName, peer_info.browserVersion);

        // Security: the avatar is rendered by every room member, keep only normalized http(s) URLs
        const peer_avatar = Validate.sanitizeAvatarURL(requested_peer_avatar);

        if (!Validate.isValidRoomName(channel)) {
            log.warn('[' + socket.id + '] - Invalid room name', channel);
            return socket.emit('unauthorized');
        }

        if (channel in socket.channels) {
            return log.debug('[' + socket.id + '] [Warning] already joined', channel);
        }

        // Breakout rooms: proof that the server moved this peer to this room
        const breakoutTicket = getBreakoutTicket(breakout_token, channel, peer_uuid);
        // Already in the room before losing the connection: the room access is not checked again
        const isReturning = PeerSession.isReturningMember(channel, socket.id);

        // Security: a peer_token does not replace the OIDC login, same as the HTTP routes. Already verified for
        // the guests admitted from the lobby, the peers moved by a ticket and the members coming back.
        if (
            isOidcLoginRequired() &&
            !lobbyAdmitted &&
            !breakoutTicket &&
            !isReturning &&
            !getOidcTokenUser(oidc_user_token, channel)
        ) {
            log.warn('[' + socket.id + '] OIDC login required', { ip: peer_ip, channel });
            return socket.emit('unauthorized', { oidc: true });
        }

        // In the rooms of an open breakout session, and for peers moved by a ticket, the presenter role
        // is never granted to the first peer joining (rooms are briefly empty while peers move),
        // only by the ticket or the config.
        const grantsFirstJoinPresenter = !breakoutTicket && !RoomBreakouts.isSessionRoom(channel);

        // Security: an OIDC-authenticated peer joins with the name verified by the identity provider
        const verifiedPeerName = getVerifiedIdentityName(identity_token);
        let peer_name = verifiedPeerName || requested_peer_name;
        if (verifiedPeerName) {
            socket.verifiedPeerName = verifiedPeerName;
            config.peer_name = verifiedPeerName;
        }

        let is_presenter = true;
        let tokenPresenter = false;
        let authenticatedUsername = null;
        let authenticatedHostUser = null;
        let startingRules = null;

        // Is this join opening a brand new room (no presenter/host yet)? Computed from
        // current state BEFORE any room structure is created, so a rejected join never
        // leaves an empty room behind (which would otherwise make roomExist true and let
        // guests bypass host protection over the HTTP /join layer).
        const isRoomNew = !(channel in presenters) || Object.keys(presenters[channel]).length === 0;

        // Auth is required when global user auth is enabled, when a token is supplied
        // (always validate it), or when host protection is on and this join would open
        // a new room. The last case stops unauthenticated Socket.IO clients from creating
        // protected rooms and becoming presenter, bypassing the HTTP login/waiting-room.
        const authRequired = hostCfg.user_auth || peer_token || (hostCfg.protected && isRoomNew);

        // Security: enforce the OIDC room creation policy that the HTTP routes apply. A valid
        // peer_token is validated below, otherwise opening a new room needs a create-room token.
        if (
            OIDC.enabled &&
            isRoomNew &&
            !peer_token &&
            !breakoutTicket &&
            !isCreateRoomTokenValid(create_room_token, channel)
        ) {
            log.warn('[' + socket.id + '] Room creation not authorized', { ip: peer_ip, channel });
            return socket.emit('unauthorized');
        }

        // User Auth required, we check if peer valid
        if (authRequired) {
            // Check JWT
            if (peer_token) {
                try {
                    const validToken = await isValidToken(peer_token);

                    if (!validToken) {
                        // redirect peer to login page
                        return socket.emit('unauthorized');
                    }

                    const { username, password, presenter, permissions } = checkXSS(decodeToken(peer_token));
                    if (permissions) startingRules = parseGuestPermissions(permissions).rules || null;

                    const hostUser = getAuthPeer(username, password);
                    const isPeerValid = !!hostUser;

                    if (!isPeerValid) {
                        // redirect peer to login page
                        return socket.emit('unauthorized');
                    }

                    // HOST_USERS allowed_rooms: this login can't be used for this room
                    // (a breakout ticket is only issued to peers already in the main room)
                    if (!breakoutTicket && !isRoomAllowedForUser(hostUser, channel)) {
                        log.warn('[' + socket.id + '] Room not allowed for this user', { username, channel });
                        return socket.emit('roomNotAllowed');
                    }

                    // Presenter if token 'presenter' is '1'/'true' or first to join room
                    authenticatedUsername = username;
                    authenticatedHostUser = hostUser;
                    tokenPresenter = presenter === '1' || presenter === 'true';
                    is_presenter = tokenPresenter || (isRoomNew && grantsFirstJoinPresenter);

                    log.debug('[' + socket.id + '] JOIN ROOM - USER AUTH check peer', {
                        ip: peer_ip,
                        peer_username: username,
                        peer_password: password,
                        peer_valid: isPeerValid,
                        peer_presenter: is_presenter,
                    });
                } catch (err) {
                    // redirect peer to login page
                    log.error('[' + socket.id + '] [Warning] Join Room JWT error', err.message);
                    return socket.emit('unauthorized');
                }
            } else if (!breakoutTicket) {
                // redirect peer to login page
                return socket.emit('unauthorized');
            }
        }

        if (breakoutTicket?.presenter) is_presenter = true;

        if (RoomTimeLimit.isReached(channel)) {
            log.debug('[' + socket.id + '] [Warning] Room has reached its time limit', channel);
            return socket.emit('roomTimeLimitReached');
        }

        // A banned peer can't join the room again (configured presenters are never banned)
        if (
            banEnabled &&
            RoomBans.isBanned(channel, { peer_uuid, identity: authenticatedUsername || verifiedPeerName }) &&
            !isOidcPresenterTokenValid(oidc_presenter_token, channel) &&
            !breakoutTicket?.presenter &&
            !(authenticatedUsername && roomPresenters && roomPresenters.includes(authenticatedUsername))
        ) {
            log.warn('[' + socket.id + '] Banned peer tried to join', { ip: peer_ip, channel });
            return socket.emit('roomBanned');
        }

        // Auth passed — safe to create the room structures now
        if (!(channel in channels)) channels[channel] = {};
        if (!(channel in peers)) {
            // A main room emptied by its breakout rooms gets back its state (lock, password, join lock) and keeps its lobby state
            const mainState = RoomBreakouts.takeMainState(channel);
            peers[channel] = { ...(mainState || {}) };
            if (!mainState) RoomLobby.setEnabled(channel, lobbyEnabled);
        }
        if (!(channel in presenters)) presenters[channel] = {};
        if (!(channel in callIds)) callIds[channel] = uuidV4();

        // Security: a host user with a configured displayname joins with it (OIDC verified name wins)
        if (!verifiedPeerName && authenticatedHostUser?.displayname) {
            peer_name = String(checkXSS(authenticatedHostUser.displayname)).slice(0, 254);
            socket.verifiedPeerName = peer_name;
            config.peer_name = peer_name;
        }

        // Security: the name is shown to every peer, sometimes as HTML (toasts, dialogs): plain text only
        peer_name = Validate.sanitizePeerName(peer_name);
        config.peer_name = peer_name;

        // Proof of an OIDC session listed in PRESENTERS (verified email or sub), bound to this room
        const oidcPresenter = isOidcPresenterTokenValid(oidc_presenter_token, channel);
        if (oidcPresenter) is_presenter = true;

        // Logged-in OIDC user, bound to this room. A guest admitted from the lobby may have waited longer than its token lasts
        const lobbyOidcUser = lobbyAdmitted && socket.lobbyOidcUser?.channel === channel && socket.lobbyOidcUser.user;
        const oidcUser = getOidcTokenUser(oidc_user_token, channel) || lobbyOidcUser || null;

        // room locked by the participants can't join (peers moved by a breakout ticket were already in)
        if (peers[channel]['lock'] === true && !breakoutTicket && !isReturning) {
            if (RoomPassword.isBlocked(peer_ip, channel)) {
                log.warn('[' + socket.id + '] [Warning] Room password attempts blocked', { ip: peer_ip, channel });
                return socket.emit('roomIsLocked');
            }
            if (!RoomPassword.passwordMatches(channel_password, peers[channel]['password'])) {
                RoomPassword.recordFailure(peer_ip, channel);
                log.debug('[' + socket.id + '] [Warning] Room Is Locked', channel);
                return socket.emit('roomIsLocked');
            }
            RoomPassword.recordSuccess(peer_ip, channel);
        }

        // Set the presenters
        const presenter = {
            peer_ip: peer_ip,
            peer_name: peer_name,
            peer_uuid: peer_uuid,
            is_presenter: is_presenter,
            // Role given during the meeting: the other presenters can take it back
            granted: breakoutTicket?.presenter === true && breakoutTicket.granted,
        };

        // Recover presenter status only from a disconnected socket. A live
        // presenter must never lose the role to another connection.
        // The same peer id proves it is the same page, whose name can have changed while it was offline.
        for (const [existingPeerID, existingPresenter] of Object.entries(presenters[channel])) {
            const isSamePeer = existingPeerID === socket.id;
            if (
                (isSamePeer || !sockets[existingPeerID]?.connected) &&
                existingPresenter &&
                existingPresenter.is_presenter === true &&
                (isSamePeer || existingPresenter.peer_name === peer_name) &&
                existingPresenter.peer_uuid === peer_uuid
            ) {
                delete presenters[channel][existingPeerID];
                is_presenter = true;
                presenter.is_presenter = true;
                presenter.granted = existingPresenter.granted === true;
                presenters[channel][socket.id] = presenter;
                log.debug('[' + socket.id + '] Presenter recovered on reconnect', {
                    previous_peer_id: existingPeerID,
                    peer_name: peer_name,
                });
                break;
            }
        }

        // Match configured presenters against authenticated account names or the OIDC
        // verified email/sub, never client-selected display names.
        const configuredPresenter =
            oidcPresenter ||
            tokenPresenter ||
            !!(authenticatedUsername && roomPresenters && roomPresenters.includes(authenticatedUsername));
        if (configuredPresenter) presenter.granted = false;

        if (configuredPresenter || breakoutTicket?.presenter) {
            presenters[channel][socket.id] = presenter;
        } else {
            // if not match the presenters username, the first one join room is the presenter
            if (grantsFirstJoinPresenter && Object.keys(presenters[channel]).length === 0) {
                presenters[channel][socket.id] = presenter;
            }
        }

        // Check if peer is presenter, if token check the presenter key
        const isPresenter = peer_token ? is_presenter : isPeerPresenter(channel, socket.id, peer_name, peer_uuid);

        // Room locked by the host for new participants, only presenters (or peers they admitted from the lobby) can still join
        if (peers[channel]['joinLock'] === true && !isPresenter && !breakoutTicket && !lobbyAdmitted && !isReturning) {
            log.debug('[' + socket.id + '] [Warning] Room Is Locked for new participants', channel);
            delete presenters[channel][socket.id];
            return socket.emit('roomIsJoinLocked');
        }

        // Lobby: guests wait until a presenter admits them, presenters and authenticated users skip it
        if (
            RoomLobby.isEnabled(channel) &&
            !isPresenter &&
            !breakoutTicket &&
            !lobbyAdmitted &&
            !isReturning &&
            !authenticatedUsername &&
            !verifiedPeerName
        ) {
            delete presenters[channel][socket.id];
            socket.lobbyOidcUser = { channel, user: oidcUser };
            holdInLobby(channel, cfg, peer_name, peer_avatar);
            nodemailer.sendWaitingAlert({
                room_id: channel,
                peer_name: peer_name,
                os: peer_os,
                browser: peer_browser,
            }); // .env EMAIL_WAITING_ALERT=true
            return;
        }

        // Security: only a presenter can start the room-wide time limit (first one wins, can't be changed later)
        if (
            isPresenter &&
            RoomTimeLimit.start(channel, room_duration, {
                onReached: () => endRoomTimeLimit(channel),
                onGraceEnd: () => disconnectRoomPeers(channel),
            })
        ) {
            log.info('[' + socket.id + '] Room time limit started', { channel, duration: room_duration });
            await sendToRoom(channel, socket.id, 'roomTimeLimit', { action: 'start', ...RoomTimeLimit.get(channel) });
        }

        // collect peers info grp by channels
        peers[channel][socket.id] = {
            peer_name: peer_name,
            peer_avatar: peer_avatar,
            peer_presenter: isPresenter,
            peer_presenter_granted: isGrantedPresenter(channel, socket.id),
            peer_video: peer_video,
            peer_audio: peer_audio,
            peer_video_status: peer_video_status,
            peer_audio_status: peer_audio_status,
            peer_screen_status: peer_screen_status,
            peer_hand_status: peer_hand_status,
            peer_rec_status: peer_rec_status,
            peer_privacy_status: peer_privacy_status,
            os: peer_os,
            browser: peer_browser,
            extras: extras,
        };

        const activeRooms = getActiveRooms();

        log.debug('[Join] - active rooms and peers count', activeRooms);

        log.debug('[Join] - connected presenters grp by roomId', presenters);

        log.debug('[Join] - connected peers grp by roomId', peers);

        await addPeerTo(channel);

        // Server-bound poll voter identity, never broadcast. peer_uuid is per browser (localStorage), so the
        // join-time name separates participants sharing a browser while a refresh/reconnect keeps the same vote.
        socket.pollVoterKey =
            typeof peer_uuid === 'string' && peer_uuid.length > 0 && peer_uuid.length <= 100
                ? 'u:' + JSON.stringify([peer_uuid, String(peer_name)])
                : 's:' + socket.id;

        // Permissions in the API token: the rules the room starts with (breakout rooms follow their main room)
        if (startingRules && !RoomBreakouts.isBreakoutRoom(channel) && RoomModeration.start(channel, startingRules)) {
            log.debug('[' + socket.id + '] Starting rules from the token', { channel, rules: startingRules });
            await notifyModeration(channel);
        }

        channels[channel][socket.id] = socket;
        socket.channels[channel] = channel;
        // Breakout tickets are bound to it, and revoked with the socket (kick out)
        socket.peerUuid = typeof peer_uuid === 'string' ? peer_uuid : '';
        socket.authIdentity = authenticatedUsername || verifiedPeerName || '';
        socket.aiIdentity = Ai.createIdentity({ username: authenticatedUsername, oidcUser });
        socket.breakoutTicketIds = new Set(breakoutTicket ? [breakoutTicket.jti] : []);

        const peerCounts = getPeerCount(channel);
        const breakoutSession = RoomBreakouts.getByRoom(channel);

        if (isBlockedByModeration(channel, socket.id, 'hand_cant_raise'))
            peers[channel][socket.id].peer_hand_status = false;

        // Send some server info to joined peer
        await sendToPeer(socket.id, sockets, 'serverInfo', {
            peers_count: peerCounts,
            call_id: callIds[channel],
            host_protected: hostCfg.protected,
            user_auth: hostCfg.user_auth,
            is_presenter: isPresenter,
            join_locked: peers[channel]['joinLock'] === true,
            lobby: RoomLobby.isEnabled(channel),
            moderation: RoomModeration.get(channel),
            moderation_policy: featurePolicy.rules,
            ai_access: getAiAccessState(channel, socket.id),
            follow_me: RoomFollowMe.get(channel),
            geo_location_mode: geoLocationMode,
            // Who joins checks by itself the drawings received directly from the peers
            whiteboard_locked: wbLocks[channel] === true,
            data_transport: getClientConfig(config.dataTransport),
            remote_control: { enabled: remoteControl.enabled, download_url: remoteControl.downloadUrl },
            ban: banEnabled,
            survey: {
                active: surveyEnabled,
                url: surveyURL,
            },
            redirect: {
                active: redirectEnabled,
                url: redirectURL,
            },
            maxRoomParticipants: hostCfg.maxRoomParticipants,
            // Breakout rooms run within the main room time limit
            time_limit:
                RoomTimeLimit.get(channel) || (breakoutSession ? RoomTimeLimit.get(breakoutSession.mainRoom) : null),
            // Whisper is exposed as a capability flag + segment length only.
            // The API key/basePath are server-side secrets and are never sent.
            whisper: {
                enabled: configWhisper.enabled,
                segmentSeconds: configWhisper.segmentSeconds,
            },
            // KLIPY requires searches to originate from the browser, so only joined peers get the app key.
            gifSearch: gifSearchClientConfig,
            // Chat translation: capability flag, limits and the language list only (no credentials).
            chatTranslation: chatTranslationClientConfig,
        });

        // Room polls and quizzes snapshot (also replaces stale client state after a reconnect)
        sendPolls(channel, socket.id);

        // Breakout rooms: state to the joined peer, and live room members to the presenters managing them
        if (breakoutSession) {
            RoomBreakouts.clearTimer(breakoutSession, 'idle');
            if (!isBreakoutManager(channel, socket.id)) {
                await sendToPeer(socket.id, sockets, 'breakout', buildBreakoutState(channel, false));
            }
            settleBreakoutHelp(channel, socket.id);
        }
        notifyBreakoutManagers(channel);

        // Lobby: a room without lobby lets the waiting guests in, presenters get the waiting list
        if (RoomLobby.count(channel) > 0) {
            if (!RoomLobby.isEnabled(channel)) {
                await admitAllFromLobby(channel);
            } else if (isRoomPresenter(channel, socket.id)) {
                await sendToPeer(socket.id, sockets, 'lobby', { action: 'list', peers: RoomLobby.list(channel) });
            }
        }

        // AI assistants: a new person to choose from for the presenters picking who can use them
        if (aiAccess.hasSelectedMode(getMainRoom(channel))) {
            const managers = Object.keys(channels[channel]).filter(
                (id) => id !== socket.id && isRoomPresenter(channel, id)
            );
            notifyAiAccess(channel, managers, true);
        }

        schedulePresenterHandover(channel);

        // SCENARIO: Notify when the first user join room and is awaiting assistance...
        if (peerCounts === 1) {
            nodemailer.sendEmailAlert('join', {
                room_id: channel,
                peer_name: peer_name,
                os: peer_os,
                browser: peer_browser,
            }); // .env EMAIL_ALERT=true
        }

        // Handle WebHook
        if (webhook.enabled) {
            // Security: never forward the peer's bearer credentials (peer_token, identity/presenter/breakout tokens, room password)
            const data = Object.fromEntries(Object.entries(config).filter(([key]) => !isSensitiveKey(key)));
            data.timestamp = log.getDateTime(false);
            // Trigger a POST request when a user joins
            axios
                .post(webhook.url, { event: 'join', data }, { timeout: 5000 }) // 5 second timeout
                .then((response) => log.debug('Join event tracked:', response.data))
                .catch((error) => log.error('Error tracking join event:', error.message));
        }
    }

    /**
     * Keep a guest in the room lobby until a presenter admits or rejects it
     * @param {string} channel room id
     * @param {object} cfg join data, replayed on admission
     * @param {string} peer_name
     * @param {string} peer_avatar
     */
    function holdInLobby(channel, cfg, peer_name, peer_avatar) {
        const previousRoom = RoomLobby.add(channel, socket.id, {
            peer_name,
            peer_avatar,
            admit: () => joinRoom(cfg, true),
        });
        log.debug('[' + socket.id + '] Waiting in the lobby', { channel, peer_name });
        socket.emit('lobby', { action: 'waiting' });
        if (previousRoom) notifyLobbyPresenters(previousRoom);
        notifyLobbyPresenters(channel);
    }

    /**
     * Presenters admit or reject the guests waiting in the room lobby
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} cfg.action - 'accept' | 'reject' | 'acceptAll' | 'rejectAll'
     * @param {string} [cfg.peer_id] - Waiting peer (accept, reject).
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('lobby', async (cfg) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_id, peer_name, peer_uuid, action } = config;

        if (!isPeerInRoom(room_id, socket.id) || !isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)) {
            log.warn('[' + socket.id + '] Lobby action not allowed', { room_id, action });
            return;
        }

        try {
            switch (action) {
                case 'accept':
                    await admitFromLobby(room_id, peer_id);
                    break;
                case 'reject':
                    rejectFromLobby(room_id, peer_id);
                    break;
                case 'acceptAll':
                    await admitAllFromLobby(room_id);
                    break;
                case 'rejectAll':
                    for (const id of RoomLobby.ids(room_id)) rejectFromLobby(room_id, id);
                    break;
                default:
                    return;
            }
        } catch (err) {
            log.error('Lobby action', toJson(err));
        }
        notifyLobbyPresenters(room_id);
    });

    /**
     * Presenters set the room moderation rules, one or many at once (presets)
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} [cfg.rule] - One of RoomModeration.RULES.
     * @param {boolean} [cfg.status] - true to activate the rule.
     * @param {Object} [cfg.rules] - Without rule: { rule: boolean }.
     * @param {boolean} [cfg.initial] - Rules saved by a presenter that joins: ignored once the room has its own.
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('moderation', async (cfg) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_name, peer_uuid, rule, status, rules } = config;
        const initial = config.initial === true;

        if (!isPeerInRoom(room_id, socket.id)) return;

        const applyRules = () => {
            // Breakout rooms follow their main room
            if (initial) return !RoomBreakouts.isBreakoutRoom(room_id) && RoomModeration.start(room_id, rules);
            return rules !== undefined
                ? RoomModeration.setAll(room_id, rules)
                : RoomModeration.set(room_id, rule, status);
        };

        if (!isPeerPresenter(room_id, socket.id, peer_name, peer_uuid) || !applyRules()) {
            if (!initial) log.warn('[' + socket.id + '] Moderation rule not allowed', { room_id, rule });
            // Not applied: the sender goes back to the current rules
            return socket.emit('moderation', { rules: RoomModeration.get(room_id) });
        }

        log.debug('[' + socket.id + '] Moderation rules', { room_id, rule, status, rules, initial });

        if (initial) return await notifyModeration(room_id);
        await notifyModeration(room_id, rules !== undefined ? { preset: true } : { rule, status });
    });

    /**
     * Presenters choose who can use an AI assistant in the room (and in its breakout rooms)
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} cfg.provider - One of Ai.PROVIDERS.
     * @param {string} [cfg.mode] - 'everyone' | 'presenters' | 'selected' | 'nobody'
     * @param {boolean} [cfg.initial] - Mode saved by a presenter that joins: ignored once the room has its own.
     * @param {string} [cfg.peer_id] - Without mode: participant to allow, or not, in the 'selected' mode.
     * @param {boolean} [cfg.allowed]
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('aiAccess', async (cfg) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_name, peer_uuid, provider, mode, peer_id, allowed } = config;
        const initial = config.initial === true;

        if (!isPeerInRoom(room_id, socket.id)) return;

        const mainRoom = getMainRoom(room_id);
        const applied =
            isPeerPresenter(room_id, socket.id, peer_name, peer_uuid) &&
            Ai.isProvider(provider) &&
            !(initial && RoomBreakouts.isBreakoutRoom(room_id)) &&
            aiAccess.canManage(provider, getAiPeer(room_id, socket.id)) &&
            (mode !== undefined
                ? aiAccess.setMode(mainRoom, provider, mode, initial)
                : isPeerInRoom(room_id, peer_id) &&
                  aiAccess.setSelected(mainRoom, provider, getAiPeer(room_id, peer_id), allowed === true));

        if (!applied) {
            if (!initial)
                log.warn('[' + socket.id + '] AI access change not allowed', { room_id, provider, mode, peer_id });
            // Not applied: the sender goes back to the current access
            return notifyAiAccess(room_id, [socket.id], true);
        }

        log.debug('[' + socket.id + '] AI access', { room_id, provider, mode, peer_id, allowed });

        // Sender included
        for (const roomId of getRoomFamily(mainRoom)) notifyAiAccess(roomId, undefined, initial);
    });

    /**
     * Presenters ask a participant to control its device with RustDesk.
     * Only the request goes through the server: the participant answers over the data channel.
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} cfg.peer_id - Target participant.
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('remoteControl', async (cfg) => {
        if (!remoteControl.enabled) return;

        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_id, peer_name, peer_uuid } = config;

        if (
            peer_id === socket.id ||
            !isPeerInSameRoom(socket, peer_id, room_id) ||
            !isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)
        ) {
            log.warn('[' + socket.id + '] Remote control request not allowed', { room_id, peer_id });
            return;
        }

        // Every request opens a dialog on the other side
        const now = Date.now();
        if (now - (socket.lastRemoteControlAt || 0) < 1000) return;
        socket.lastRemoteControlAt = now;

        log.debug('[' + socket.id + '] Remote control request', { room_id, peer_id });

        await sendToPeer(peer_id, sockets, 'remoteControl', {
            peer_id: socket.id,
            peer_name: peers[room_id][socket.id].peer_name,
            // Lets the participant open the setup page
            setup_token: remoteControl.setup ? RemoteControl.createSetupToken(jwtKeys.remoteControl, room_id) : null,
        });
    });

    /**
     * A presenter leads the view of the participants
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} cfg.action - 'start' (replaces the current leader), 'target' or 'stop' (leader only).
     * @param {Object} [cfg.target] - What the leader pinned or focused { type, kind, peer_id }, or null.
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('followMe', async (cfg) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_name, peer_uuid, action } = config;
        if (!isPeerInRoom(room_id, socket.id)) return;

        const target = RoomFollowMe.parseTarget(config.target, (peer_id) => isPeerInRoom(room_id, peer_id));
        let changed = false;
        if (isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)) {
            switch (action) {
                case 'start':
                    RoomFollowMe.start(room_id, socket.id, peers[room_id][socket.id].peer_name, target);
                    changed = true;
                    break;
                case 'target':
                    changed = RoomFollowMe.setTarget(room_id, socket.id, target);
                    break;
                case 'stop':
                    changed = RoomFollowMe.stop(room_id, socket.id);
                    break;
                default:
                    break;
            }
        }

        // Not applied: the sender goes back to the current state
        if (!changed) return socket.emit('followMe', RoomFollowMe.get(room_id));

        log.debug('[' + socket.id + '] Follow me', { room_id, action, target });
        await sendToRoom(room_id, null, 'followMe', RoomFollowMe.get(room_id));
    });

    /**
     * Presenters give the presenter role to a participant, or take back a role given during the meeting
     * @param {Object} cfg
     * @param {string} cfg.room_id
     * @param {string} cfg.peer_id - Target participant.
     * @param {boolean} cfg.grant - true to give the role, false to take it back.
     * @param {string} cfg.peer_name - Used with peer_uuid for the presenter check.
     * @param {string} cfg.peer_uuid - Used with peer_name for the presenter check.
     */
    socket.on('presenterRole', async (cfg) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const { room_id, peer_id, peer_name, peer_uuid, grant } = config;

        if (
            typeof grant !== 'boolean' ||
            peer_id === socket.id ||
            !isPeerInRoom(room_id, socket.id) ||
            !isPeerInRoom(room_id, peer_id) ||
            !isPeerPresenter(room_id, socket.id, peer_name, peer_uuid) ||
            !setPresenterRole(room_id, peer_id, grant, peers[room_id][socket.id].peer_name)
        ) {
            log.warn('[' + socket.id + '] Presenter role change not allowed', { room_id, peer_id, grant });
        }
    });

    /**
     * Relay ICE to peers
     */
    socket.on('relayICE', async (config) => {
        if (!Validate.isValidData(config)) return;
        const { peer_id, ice_candidate } = config;

        // Security: sender and target must be joined peers of the same room.
        if (!isPeerInSameRoom(socket, peer_id)) {
            log.debug('relayICE blocked: peers do not share a room', { from: socket.id, to: peer_id });
            return;
        }

        // log.debug('[' + socket.id + '] relay ICE-candidate to [' + peer_id + '] ', {
        //     address: config.ice_candidate,
        // });

        await sendToPeer(peer_id, sockets, 'iceCandidate', {
            peer_id: socket.id,
            ice_candidate: ice_candidate,
        });
    });

    /**
     * Relay SDP to peers
     */
    socket.on('relaySDP', async (config) => {
        if (!Validate.isValidData(config)) return;
        const { peer_id, session_description } = config;

        // Security: sender and target must be joined peers of the same room.
        if (!isPeerInSameRoom(socket, peer_id) || !session_description || typeof session_description !== 'object') {
            log.debug('relaySDP blocked: peers do not share a room', { from: socket.id, to: peer_id });
            return;
        }

        log.debug('[' + socket.id + '] relay SessionDescription to [' + peer_id + '] ', {
            type: session_description.type,
        });

        await sendToPeer(peer_id, sockets, 'sessionDescription', {
            peer_id: socket.id,
            session_description: session_description,
        });
    });

    /**
     * Handle Room action
     */
    socket.on('roomAction', async (cfg) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) {
            log.warn('Room action invalid data', { peer_id: socket.id, room_id: socket.room_id });
            return;
        }

        //log.debug('[' + socket.id + '] Room action:', config);
        const { room_id, peer_uuid, password, action } = config;
        // Plain text name (same normalization as at join): once the presenter check passes it equals the stored one
        const peer_name = Validate.sanitizePeerName(config.peer_name);

        if (!peers[room_id]) {
            log.warn('Room action room not found', { peer_id: socket.id, room_id });
            return;
        }

        // Check if peer is presenter using the server-controlled socket.id
        // (NOT the client-supplied peer_id) to prevent role spoofing.
        const isPresenter = isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);

        let room_is_locked = false;
        //
        try {
            switch (action) {
                case 'lock':
                    if (!isPresenter) return;
                    peers[room_id]['lock'] = true;
                    peers[room_id]['password'] = password;
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    room_is_locked = true;
                    break;
                case 'unlock':
                    if (!isPresenter) return;
                    delete peers[room_id]['lock'];
                    delete peers[room_id]['password'];
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    break;
                case 'joinLockOn':
                    if (!isPresenter) return;
                    peers[room_id]['joinLock'] = true;
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    break;
                case 'joinLockOff':
                    if (!isPresenter) return;
                    delete peers[room_id]['joinLock'];
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    break;
                case 'lobbyOn':
                    if (!isPresenter) return;
                    RoomLobby.setEnabled(room_id, true);
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    break;
                case 'lobbyOff':
                    if (!isPresenter) return;
                    RoomLobby.setEnabled(room_id, false);
                    await sendToRoom(room_id, socket.id, 'roomAction', {
                        peer_name: peer_name,
                        action: action,
                    });
                    // Without lobby, everyone waiting is let in
                    await admitAllFromLobby(room_id);
                    break;
                case 'checkPassword': {
                    // Pre-join check, so the sender is not a room member: throttle guesses per IP + room
                    const ip = getSocketIP(socket);
                    const locked = peers[room_id]['lock'] === true;
                    let result = 'OK';
                    if (locked) {
                        if (RoomPassword.isBlocked(ip, room_id)) {
                            result = 'KO';
                        } else if (RoomPassword.passwordMatches(password, peers[room_id]['password'])) {
                            RoomPassword.recordSuccess(ip, room_id);
                        } else {
                            RoomPassword.recordFailure(ip, room_id);
                            result = 'KO';
                        }
                    }
                    const data = {
                        peer_name: peer_name,
                        action: action,
                        password: result,
                    };
                    await sendToPeer(socket.id, sockets, 'roomAction', data);
                    break;
                }
                default:
                    break;
            }
        } catch (err) {
            log.error('Room action', toJson(err));
        }
        log.debug('[' + socket.id + '] Room ' + room_id, { locked: room_is_locked });
    });

    /**
     * Handle room polls (server-authoritative state)
     * @param {Object} cfg
     * @param {string} cfg.room_id - The ID of the room.
     * @param {string} cfg.action - 'create' | 'vote' | 'close' | 'delete'.
     * @param {string} [cfg.poll_id] - Target poll (vote, close, delete).
     * @param {string} [cfg.question] - Poll question (create).
     * @param {string[]} [cfg.options] - Poll options (create).
     * @param {boolean} [cfg.anonymous] - Hide voter names (create).
     * @param {number} [cfg.option] - Option index, -1 to retract the vote (vote).
     * @param {string} [cfg.peer_name] - Used with peer_uuid for the presenter check (close, delete).
     * @param {string} [cfg.peer_uuid] - Used with peer_name for the presenter check (close, delete).
     */
    socket.on('poll', async (cfg) => {
        // Poll texts are plain text (rendered with textContent), normalized by RoomPolls instead of checkXSS
        if (!Validate.isValidData(cfg) || Array.isArray(cfg)) return;

        const { room_id, action, poll_id } = cfg;
        // Same sanitization as at join time, so the presenter check compares like with like
        const peer_name = checkXSS(cfg.peer_name);
        const peer_uuid = checkXSS(cfg.peer_uuid);

        // Security: only a joined peer of the room may read or change its polls.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('poll blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        // Throttle: every accepted action is broadcast to the whole room
        const now = Date.now();
        if (now - (socket.lastPollActionAt || 0) < 100) return;
        socket.lastPollActionAt = now;

        const voter = {
            key: socket.pollVoterKey || 's:' + socket.id,
            name: peers[room_id][socket.id].peer_name,
        };
        const replyError = (message) => sendToPeer(socket.id, sockets, 'poll', { action: 'error', message });
        const canManage = (poll) =>
            RoomPolls.isCreator(poll, voter.key) || isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);

        try {
            if (isBlockedByModeration(room_id, socket.id, 'polls_cant_use')) return await replyError(POLLS_NOT_ALLOWED);
            switch (action) {
                case 'create': {
                    if (isBlockedByModeration(room_id, socket.id, 'polls_cant_create')) {
                        return await replyError(POLLS_NOT_ALLOWED);
                    }
                    const { poll, error } = RoomPolls.create(room_id, cfg, voter);
                    if (error) return await replyError(error);
                    log.debug('[' + socket.id + '] Poll created', { room_id, poll_id: poll.id });
                    await broadcastPoll(room_id, poll, { created_by: socket.id });
                    break;
                }
                case 'vote': {
                    const { poll, error } = RoomPolls.vote(room_id, poll_id, voter, cfg.option);
                    if (error) return await replyError(error);
                    await broadcastPoll(room_id, poll);
                    break;
                }
                case 'close': {
                    const poll = RoomPolls.get(room_id, poll_id);
                    if (!poll) return await replyError('Poll not found');
                    if (!canManage(poll)) return;
                    RoomPolls.close(room_id, poll_id);
                    await broadcastPoll(room_id, poll, { closed_by: socket.id });
                    break;
                }
                case 'delete': {
                    const poll = RoomPolls.get(room_id, poll_id);
                    if (!poll) return await replyError('Poll not found');
                    if (!canManage(poll)) return;
                    RoomPolls.remove(room_id, poll_id);
                    for (const id in channels[room_id]) {
                        await channels[room_id][id].emit('poll', { action: 'delete', poll_id, deleted_by: socket.id });
                    }
                    break;
                }
                default:
                    break;
            }
        } catch (err) {
            log.error('Poll', toJson(err));
        }
    });

    /**
     * Send a poll update to every peer of the room (sender included), serialized per recipient
     * so each one only learns its own vote and ownership.
     * @param {string} room_id
     * @param {object} poll internal poll
     * @param {object} [extra] extra fields
     */
    async function broadcastPoll(room_id, poll, extra = {}) {
        for (const id in channels[room_id]) {
            if (isBlockedByModeration(room_id, id, 'polls_cant_use')) continue;
            const peerSocket = channels[room_id][id];
            await peerSocket.emit('poll', {
                action: 'update',
                poll: RoomPolls.toPublic(poll, peerSocket.pollVoterKey),
                ...extra,
            });
        }
    }

    /**
     * Handle room quizzes (server-authoritative state)
     * @param {Object} cfg
     * @param {string} cfg.room_id - The ID of the room.
     * @param {string} cfg.action - 'create' | 'start' | 'answer' | 'reveal' | 'next' | 'finish' | 'delete'.
     * @param {string} [cfg.quiz_id] - Target quiz (every action but create).
     * @param {string} [cfg.title] - Quiz title (create).
     * @param {string} [cfg.mode] - 'step' (one question at a time) | 'all' (create).
     * @param {boolean} [cfg.anonymous] - Hide the names from the participants (create).
     * @param {Object[]} [cfg.questions] - [{ question, options, correct }] (create).
     * @param {number} [cfg.question] - Question index (answer).
     * @param {number} [cfg.option] - Option index, -1 to retract the answer (answer).
     * @param {string} [cfg.peer_name] - Used with peer_uuid for the presenter check (manage actions).
     * @param {string} [cfg.peer_uuid] - Used with peer_name for the presenter check (manage actions).
     */
    socket.on('quiz', async (cfg) => {
        // Quiz texts are plain text (rendered with textContent), normalized by RoomQuizzes instead of checkXSS
        if (!Validate.isValidData(cfg) || Array.isArray(cfg)) return;

        const { room_id, action, quiz_id } = cfg;
        // Same sanitization as at join time, so the presenter check compares like with like
        const peer_name = checkXSS(cfg.peer_name);
        const peer_uuid = checkXSS(cfg.peer_uuid);

        // Security: only a joined peer of the room may read or change its quizzes.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('quiz blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        // Throttle: every accepted action is broadcast to the whole room
        const now = Date.now();
        if (now - (socket.lastQuizActionAt || 0) < 100) return;
        socket.lastQuizActionAt = now;

        const voter = {
            key: socket.pollVoterKey || 's:' + socket.id,
            name: peers[room_id][socket.id].peer_name,
            // Sanitized at join / profile update, already shared with the room
            avatar: peers[room_id][socket.id].peer_avatar,
        };
        const replyError = (message) => sendToPeer(socket.id, sockets, 'quiz', { action: 'error', message });
        const canManage = (quiz) =>
            RoomQuizzes.isCreator(quiz, voter.key) || isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);

        try {
            if (isBlockedByModeration(room_id, socket.id, 'polls_cant_use')) return await replyError(POLLS_NOT_ALLOWED);
            switch (action) {
                case 'create': {
                    if (isBlockedByModeration(room_id, socket.id, 'polls_cant_create')) {
                        return await replyError(POLLS_NOT_ALLOWED);
                    }
                    const { quiz, error } = RoomQuizzes.create(room_id, cfg, voter);
                    if (error) return await replyError(error);
                    log.debug('[' + socket.id + '] Quiz created', { room_id, quiz_id: quiz.id });
                    await broadcastQuiz(room_id, quiz, { created_by: socket.id });
                    break;
                }
                case 'answer': {
                    // Managers see the correct options live: only the participants answer
                    if (isRoomPresenter(room_id, socket.id)) return await replyError('Invalid request');
                    const { quiz, error } = RoomQuizzes.answer(room_id, quiz_id, voter, cfg.question, cfg.option);
                    if (error) return await replyError(error);
                    scheduleQuizBroadcast(room_id, quiz);
                    break;
                }
                case 'start':
                case 'reveal':
                case 'next':
                case 'finish': {
                    const quiz = RoomQuizzes.get(room_id, quiz_id);
                    if (!quiz) return await replyError('Quiz not found');
                    if (!canManage(quiz)) return;
                    const { error } = RoomQuizzes[action](quiz);
                    if (error) return await replyError(error);
                    log.debug('[' + socket.id + '] Quiz ' + action, { room_id, quiz_id });
                    await broadcastQuiz(room_id, quiz, { event: action, by: socket.id });
                    break;
                }
                case 'delete': {
                    const quiz = RoomQuizzes.get(room_id, quiz_id);
                    if (!quiz) return await replyError('Quiz not found');
                    if (!canManage(quiz)) return;
                    RoomQuizzes.remove(room_id, quiz_id);
                    cancelQuizBroadcast(quiz_id);
                    for (const id in channels[room_id]) {
                        await channels[room_id][id].emit('quiz', { action: 'delete', quiz_id, deleted_by: socket.id });
                    }
                    break;
                }
                default:
                    break;
            }
        } catch (err) {
            log.error('Quiz', toJson(err));
        }
    });

    /**
     * Send a quiz update to every peer of the room (sender included), serialized per recipient:
     * the managers (creator or presenter) get the answers, the others only what was revealed.
     * @param {string} room_id
     * @param {object} quiz internal quiz
     * @param {object} [extra] extra fields
     */
    async function broadcastQuiz(room_id, quiz, extra = {}) {
        // This update carries the latest state: a pending batched one is no longer needed
        cancelQuizBroadcast(quiz.id);
        // Results computed once for the whole room, then serialized per recipient
        const summary = RoomQuizzes.summarize(quiz);
        for (const id in channels[room_id]) {
            if (isBlockedByModeration(room_id, id, 'polls_cant_use')) continue;
            const peerSocket = channels[room_id][id];
            await peerSocket.emit('quiz', {
                action: 'update',
                quiz: RoomQuizzes.toPublic(quiz, peerSocket.pollVoterKey, isRoomPresenter(room_id, id), summary),
                ...extra,
            });
        }
    }

    /**
     * Answers are sent to the whole room: a burst of answers (everyone answering at once) is
     * batched into one update per quiz instead of one room broadcast per answer.
     * @param {string} room_id
     * @param {object} quiz internal quiz
     */
    function scheduleQuizBroadcast(room_id, quiz) {
        if (quizBroadcastTimers.has(quiz.id)) return;
        const timer = setTimeout(() => {
            quizBroadcastTimers.delete(quiz.id);
            // Deleted or room closed meanwhile
            if (RoomQuizzes.get(room_id, quiz.id) !== quiz) return;
            broadcastQuiz(room_id, quiz).catch((err) => log.error('Quiz broadcast', toJson(err)));
        }, QUIZ_ANSWER_BATCH_MS);
        timer.unref?.();
        quizBroadcastTimers.set(quiz.id, timer);
    }

    /**
     * Handle breakout rooms (server-authoritative state)
     * @param {Object} cfg
     * @param {string} cfg.room_id - The room of the sender.
     * @param {string} cfg.action - 'state' | 'open' | 'move' | 'join' | 'return' | 'broadcast' | 'close'.
     * @param {string[]} [cfg.rooms] - Breakout room names (open).
     * @param {number} [cfg.duration] - Minutes, 0 for no limit (open).
     * @param {boolean} [cfg.allow_return] - Participants may return to the main room by themselves (open).
     * @param {Object} [cfg.assignments] - { peer_id: room_index } for peers of the main room (open).
     * @param {string} [cfg.peer_id] - Peer to move (move).
     * @param {number} [cfg.room_index] - Target room, -1 for the main room (move, join, broadcast: omit for all rooms).
     * @param {string} [cfg.message] - Plain-text message for one or all the rooms (broadcast).
     * @param {string} [cfg.peer_name] - Used with peer_uuid for the presenter check.
     * @param {string} [cfg.peer_uuid] - Used with peer_name for the presenter check.
     */
    socket.on('breakout', async (cfg) => {
        if (!breakoutRoomsEnabled) return;

        // Texts are plain text (rendered with textContent), normalized by RoomBreakouts instead of checkXSS
        if (!Validate.isValidData(cfg) || Array.isArray(cfg)) return;

        const { room_id, action } = cfg;
        // Same sanitization as at join time, so the presenter check compares like with like
        const peer_name = checkXSS(cfg.peer_name);
        const peer_uuid = checkXSS(cfg.peer_uuid);

        // Security: only a joined peer of the room may read or change its breakout rooms
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('breakout blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        const now = Date.now();
        if (now - (socket.lastBreakoutActionAt || 0) < 100) return;
        socket.lastBreakoutActionAt = now;

        const isManager = isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);
        const session = RoomBreakouts.getByRoom(room_id);
        const replyError = (message) => sendToPeer(socket.id, sockets, 'breakout', { action: 'error', message });

        try {
            switch (action) {
                case 'state':
                    await sendToPeer(socket.id, sockets, 'breakout', buildBreakoutState(room_id, isManager));
                    break;
                case 'open': {
                    if (!isManager) return;
                    const { session: created, error } = RoomBreakouts.create(room_id, cfg);
                    if (error) return await replyError(error);
                    log.info('[' + socket.id + '] Breakout rooms opened', {
                        room_id,
                        rooms: created.rooms.length,
                        duration_ms: created.endsAt ? created.endsAt - created.createdAt : 0,
                    });
                    if (created.endsAt) {
                        RoomBreakouts.setTimer(created, 'end', created.endsAt - Date.now(), () =>
                            closeBreakoutSession(room_id, 'timeout')
                        );
                    }
                    const assignments =
                        cfg.assignments && typeof cfg.assignments === 'object' && !Array.isArray(cfg.assignments)
                            ? Object.entries(cfg.assignments)
                            : [];
                    const moved = new Set();
                    for (const [peerId, index] of assignments) {
                        const target = RoomBreakouts.getRoomByIndex(created, Number(index));
                        if (!target || target.index < 0 || !isPeerInRoom(room_id, peerId)) continue;
                        sendBreakoutMove(channels[room_id][peerId], target, created, room_id, 'host');
                        moved.add(peerId);
                    }
                    // The main room may empty while the peers staying in it reload: let them back in with their role
                    const main = RoomBreakouts.getRoomByIndex(created, -1);
                    for (const [peerId, peerSocket] of Object.entries(channels[room_id] || {})) {
                        if (!moved.has(peerId)) sendBreakoutTicket(peerSocket, main, created, room_id);
                    }
                    notifyBreakoutRooms(created, 'opened');
                    break;
                }
                case 'move': {
                    if (!isManager || !session) return;
                    const target = RoomBreakouts.getRoomByIndex(session, Number(cfg.room_index));
                    if (!target) return await replyError('Room not found');
                    const fromRoom = findBreakoutPeerRoom(session, cfg.peer_id);
                    if (!fromRoom || fromRoom === target.id) return;
                    sendBreakoutMove(channels[fromRoom][cfg.peer_id], target, session, fromRoom, 'host');
                    break;
                }
                case 'join': {
                    if (!isManager || !session) return;
                    const target = RoomBreakouts.getRoomByIndex(session, Number(cfg.room_index));
                    if (!target) return await replyError('Room not found');
                    if (target.id === room_id) return;
                    sendBreakoutMove(socket, target, session, room_id, 'self');
                    break;
                }
                case 'return': {
                    if (!session || !RoomBreakouts.isBreakoutRoom(room_id)) return;
                    if (!session.allowReturn && !isManager) return await replyError('Not allowed');
                    sendBreakoutMove(socket, RoomBreakouts.getRoomByIndex(session, -1), session, room_id, 'self');
                    break;
                }
                case 'broadcast': {
                    if (!isManager || !session) return;
                    const message = RoomBreakouts.cleanMessage(cfg.message);
                    if (!message) return await replyError('The message is required');
                    // One room when room_index is given, else every room of the session
                    const toAll = cfg.room_index === undefined || cfg.room_index === null;
                    const target = toAll ? null : RoomBreakouts.getRoomByIndex(session, Number(cfg.room_index));
                    if (!toAll && !target) return await replyError('Room not found');
                    const from = RoomPolls.cleanName(peers[room_id][socket.id].peer_name);
                    for (const roomId of target ? [target.id] : RoomBreakouts.roomIds(session)) {
                        for (const peerSocket of Object.values(channels[roomId] || {})) {
                            peerSocket.emit('breakout', { action: 'message', message, peer_name: from });
                        }
                    }
                    break;
                }
                case 'help': {
                    if (isManager || !session || !RoomBreakouts.isBreakoutRoom(room_id)) return;
                    const presenterHere = Object.keys(channels[room_id] || {}).some((peerId) =>
                        isBreakoutManager(room_id, peerId)
                    );
                    if (presenterHere) return await replyError('A presenter is already in this room');
                    if (countBreakoutManagers(session) === 0) return await replyError('No presenter is available');
                    const name = RoomPolls.cleanName(peers[room_id][socket.id].peer_name);
                    const { request, pending, error } = RoomBreakouts.requestHelp(room_id, name);
                    if (error) return await replyError(error);
                    if (pending) return;
                    const room = RoomBreakouts.getRoom(session, room_id);
                    log.info('[' + socket.id + '] Breakout help requested', { room_id: session.mainRoom });
                    notifyBreakoutManagers(room_id);
                    notifyBreakoutRoom(room_id);
                    sendToBreakoutManagers(session, {
                        action: 'help',
                        room_index: room.index,
                        room_name: room.name,
                        peer_name: request.peer_name,
                    });
                    break;
                }
                case 'close':
                    if (!isManager || !session) return;
                    log.info('[' + socket.id + '] Breakout rooms closed', { room_id: session.mainRoom });
                    closeBreakoutSession(session.mainRoom, 'closed');
                    break;
                default:
                    break;
            }
        } catch (err) {
            log.error('Breakout', toJson(err));
        }
    });

    /**
     * Relay NAME to peers
     */
    socket.on('peerName', async (cfg) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('Peer name', config);
        const { room_id, peer_name_old } = config;
        // Security: plain text name, same normalization as at join time
        const peer_name_new = Validate.sanitizePeerName(config.peer_name_new);
        // Security: normalize so the value stored and relayed to other peers is the sanitized one
        const peer_avatar = Validate.sanitizeAvatarURL(config.peer_avatar);

        if (socket.verifiedPeerName) {
            return log.debug('[' + socket.id + '] peerName change blocked: name is verified (OIDC or HOST_USERS)');
        }

        let peer_id_to_update = null;

        for (let peer_id in peers[room_id]) {
            if (peer_id == socket.id) {
                peers[room_id][peer_id]['peer_name'] = peer_name_new;
                peers[room_id][peer_id]['peer_avatar'] = peer_avatar;
                // presenter
                if (presenters && presenters[room_id] && presenters[room_id][peer_id]) {
                    presenters[room_id][peer_id]['peer_name'] = peer_name_new;
                }
                peer_id_to_update = peer_id;
                log.debug('[' + socket.id + '] Peer profile changed', {
                    peer_name_old: peer_name_old,
                    peer_name_new: peer_name_new,
                });
                break;
            }
        }

        if (peer_id_to_update) {
            const data = {
                peer_id: peer_id_to_update,
                peer_name: peer_name_new,
                peer_avatar: peer_avatar,
            };
            log.debug('[' + socket.id + '] emit peerName to [room_id: ' + room_id + ']', data);

            await sendToRoom(room_id, socket.id, 'peerName', data);
        }
    });

    /**
     * Handle messages
     */
    onPeerMessage('message', async (message, relay) => {
        const data = checkXSS(message);

        log.debug('Got message', data);

        if (!Validate.isValidData(data)) return;

        // Security: only a joined peer of the room may broadcast into it.
        if (!isPeerInRoom(data.room_id, socket.id)) {
            log.debug('message blocked: sender is not a joined peer', {
                room_id: data.room_id,
                socket_id: socket.id,
            });
            return;
        }

        // Bind the sender identity to the sending connection: never trust client supplied identity
        data.peer_name = peers[data.room_id][socket.id].peer_name;

        if (
            ['roomEmoji', 'roomGif'].includes(data.type) &&
            isBlockedByModeration(data.room_id, socket.id, 'reactions_cant_send')
        ) {
            return;
        }

        if (data.type === 'roomGif') {
            // GIF reaction overlaid on the sender tile: only KLIPY-enabled servers, https media, real sender
            if (!gifSearchClientConfig || !Validate.isValidRoomGifUrl(data.gif)) return;
            data.peer_id = socket.id;
        }

        await sendToRoom(data.room_id, socket.id, 'message', data, relay);
    });

    /**
     * Relay commands to peers or specific peer in the same room
     * @param {Object} cfg - The configuration object containing command details.
     * @param {string} cfg.action - The action to be performed (e.g., 'geoLocation').
     * @param {boolean} cfg.send_to_all - Whether to send the command to all peers in the room.
     * @param {Object} cfg.data - The data associated with the command.
     */
    socket.on('cmd', async (cfg) => {
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        const { action, send_to_all, data } = config;

        if (!Validate.isValidData(data)) return;

        const { room_id, peer_name, peer_uuid, to_peer_id } = data;

        log.debug('cmd', config);

        // Security: only a joined peer of the room may relay commands into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('cmd blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        // Requester/responder identity must be the real sender (relayed to the peers as is)
        data.peer_id = socket.id;
        data.peer_name = peers[room_id][socket.id].peer_name;
        if (!send_to_all && to_peer_id === socket.id) return;

        // Only the presenter can do this actions
        const presenterActions = ['geoLocation'];
        if (presenterActions.some((v) => action === v)) {
            // Authorize using the server-controlled socket.id, not the
            // client-supplied peer_id, to prevent role spoofing.
            const isPresenter = isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);
            // if not presenter do nothing
            if (!isPresenter) return;
        }

        if (geoLocationMode === 'country' && ['geoLocation', 'geoLocationOK', 'geoLocationKO'].includes(action)) {
            if (send_to_all || !isPeerInRoom(room_id, to_peer_id)) return;
            if (action === 'geoLocation') {
                geoLocationRequests.add(room_id, socket.id, to_peer_id);
            } else {
                const isRequested = geoLocationRequests.take(room_id, to_peer_id, socket.id);
                if (action === 'geoLocationOK') {
                    if (!isRequested) return;
                    // Never relay a position sent by the client: only the country, null when unknown
                    data.geoLocation = await getPeerCountry(getSocketIP(socket));
                }
            }
        }

        if (send_to_all) {
            log.debug('[' + socket.id + '] emit cmd to [room_id: ' + room_id + ']', config);

            await sendToRoom(room_id, socket.id, 'cmd', omitPeerUuid(config));
        } else {
            if (!isPeerInRoom(room_id, to_peer_id)) return;
            log.debug('[' + socket.id + '] emit cmd to [' + to_peer_id + '] from room_id [' + room_id + ']');

            await sendToPeer(to_peer_id, sockets, 'cmd', omitPeerUuid(config));
        }
    });

    /**
     * Relay Audio Video Hand ... Status to peers
     */
    socket.on('peerStatus', async (cfg) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('Peer status', config);
        const { room_id, element, status, extras } = config;

        // Security: only a joined peer of the room may broadcast status into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('peerStatus blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        if (element === 'hand' && status && isBlockedByModeration(room_id, socket.id, 'hand_cant_raise')) return;

        // Bind the status owner to the sending connection: never trust client supplied identity
        const peer_id = socket.id;
        const peer_name = peers[room_id][socket.id].peer_name;

        const data = {
            peer_id: peer_id,
            peer_name: peer_name,
            element: element,
            status: status,
            extras: extras,
        };

        try {
            for (let peer_id in peers[room_id]) {
                if (peers[room_id][peer_id]['peer_name'] == peer_name && peer_id == socket.id) {
                    switch (element) {
                        case 'video':
                            peers[room_id][peer_id]['peer_video_status'] = status;
                            break;
                        case 'audio':
                            peers[room_id][peer_id]['peer_audio_status'] = status;
                            break;
                        case 'screen':
                            peers[room_id][peer_id]['peer_screen_status'] = status;
                            if (extras) peers[room_id][peer_id]['extras'] = extras;
                            if (!status) {
                                videoDrawingPermissions[room_id]?.delete(socket.id);
                                for (const [key, annotation] of videoTextAnnotations[room_id]?.entries() || []) {
                                    if (annotation.screenOwnerId === socket.id)
                                        videoTextAnnotations[room_id].delete(key);
                                }
                                for (const [key, annotation] of videoDrawingAnnotations[room_id]?.entries() || []) {
                                    if (annotation.screenOwnerId === socket.id) {
                                        videoDrawingAnnotations[room_id].delete(key);
                                    }
                                }
                            }
                            break;
                        case 'hand':
                            peers[room_id][peer_id]['peer_hand_status'] = status;
                            break;
                        case 'rec':
                            peers[room_id][peer_id]['peer_rec_status'] = status;
                            break;
                        case 'privacy':
                            peers[room_id][peer_id]['peer_privacy_status'] = status;
                            break;
                        default:
                            break;
                    }
                }
            }

            log.debug('[' + socket.id + '] emit peerStatus to [room_id: ' + room_id + ']', data);

            await sendToRoom(room_id, socket.id, 'peerStatus', data);
        } catch (err) {
            log.error('Peer Status', toJson(err));
        }
    });

    /**
     * Relay actions to peers or specific peer in the same room
     */
    socket.on('peerAction', async (cfg) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('Peer action', config);
        const { room_id, peer_id, peer_uuid, peer_name, peer_use_video, peer_action, extras, send_to_all } = config;

        // Security: only a joined peer of the room may relay actions into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('peerAction blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        // Only the presenter can do this actions
        const presenterActions = [
            'muteAudio',
            'hideVideo',
            'noiseSuppressionOn',
            'noiseSuppressionOff',
            'ejectAll',
            'stopScreen',
            'recStart',
            'recStop',
        ];
        if (presenterActions.some((v) => peer_action === v)) {
            // Authorize using the server-controlled socket.id, not the
            // client-supplied peer_id, to prevent role spoofing.
            const isPresenter = isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);
            // if not presenter do nothing
            if (!isPresenter) return;
        }

        // Ejected peers cannot use their breakout tickets to get past the room lock
        if (peer_action === 'ejectAll' && send_to_all) {
            for (const [id, peerSocket] of Object.entries(channels[room_id] || {})) {
                if (id !== socket.id) revokeBreakoutTickets(peerSocket);
            }
        }

        // The actor identity is the real sender, a targeted action only keeps the target as the destination
        const sender = peers[room_id][socket.id];
        const data = {
            peer_id: send_to_all ? socket.id : peer_id,
            peer_name: sender.peer_name,
            peer_avatar: sender.peer_avatar,
            peer_action: peer_action,
            peer_use_video: peer_use_video,
            extras: extras,
        };

        if (send_to_all) {
            log.debug('[' + socket.id + '] emit peerAction to [room_id: ' + room_id + ']', data);

            await sendToRoom(room_id, socket.id, 'peerAction', data);

            if (peer_action === 'ejectAll') {
                scheduleForcedDisconnect(room_id, Object.keys(channels[room_id] || {}), socket.id);
            }
        } else {
            if (!isPeerInRoom(room_id, peer_id)) return;
            log.debug('[' + socket.id + '] emit peerAction to [' + peer_id + '] from room_id [' + room_id + ']');

            await sendToPeer(peer_id, sockets, 'peerAction', data);
        }
    });

    /**
     * Start caption
     */
    onPeerMessage('caption', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        const { room_id } = config;

        // Security: only a joined peer of the room may broadcast captions into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('caption blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        if (isBlockedByModeration(room_id, socket.id, 'transcription_cant_use')) return;

        config.peer_name = peers[room_id][socket.id].peer_name;

        await sendToRoom(room_id, socket.id, 'caption', config, relay);
    });

    /**
     * Whisper speech-to-text (OpenAI API or any OpenAI-compatible self-hosted server).
     *
     * This is an ASYNC SIDE-CHANNEL and is completely independent from the WebRTC
     * media path: the browser records a short segment from a SECONDARY copy of the
     * local microphone, sends it here for transcription, and distributes the
     * resulting text to peers over the WebRTC DataChannel. Peer audio/video is never
     * routed through Whisper, so call latency does not depend on Whisper latency.
     *
     * The Whisper API key lives only in server config and is NEVER sent to the browser.
     * https://platform.openai.com/docs/api-reference/audio/createTranscription
     */
    socket.on('getWhisperTranscription', async (payload, cb) => {
        if (typeof cb !== 'function') return;

        // Destructuring defaults don't apply to null, guard to avoid crashing the process
        const { room_id, audio, mimeType, language } = payload && typeof payload === 'object' ? payload : {};

        // Security: only a joined peer of the room may use the transcription proxy.
        if (!isPeerInRoom(room_id, socket.id)) {
            return cb({ error: 'Room not found' });
        }

        if (isBlockedByModeration(room_id, socket.id, 'transcription_cant_use')) {
            return cb({ error: 'Transcription is not allowed in this room' });
        }

        if (!configWhisper.enabled) {
            return cb({ error: 'Whisper transcription is disabled. Please try again later!' });
        }

        try {
            // 1. Validate + decode the base64 audio payload and enforce the
            //    configured max size (defense against oversized uploads).
            const buffer = whisperLib.decodeAudioPayload(audio, configWhisper.maxAudioBytes);

            // 2. Restrict to a small allow-list of audio MIME types and map to a file extension.
            const type = typeof mimeType === 'string' && mimeType.startsWith('audio/') ? mimeType : 'audio/webm';
            const ext = whisperLib.resolveAudioExtension(type);

            // 3. Build the multipart/form-data request expected by the OpenAI-compatible /audio/transcriptions endpoint
            const FormData = require('form-data');
            const form = new FormData();
            form.append('file', buffer, { filename: `segment.${ext}`, contentType: type });
            form.append('model', configWhisper.model || 'whisper-1');
            form.append('response_format', 'verbose_json');

            // Per-request language hint wins over the server default; empty = auto-detect.
            const lang = typeof language === 'string' && language ? language : configWhisper.language;
            if (lang) form.append('language', lang);

            const headers = { ...form.getHeaders() };
            // Only attach auth when configured (self-hosted servers may not require it).
            if (configWhisper.apiKey) headers['Authorization'] = `Bearer ${configWhisper.apiKey}`;

            // basePath comes from trusted server config only; we just append the fixed path.
            const base = (configWhisper.basePath || 'https://api.openai.com/v1/').replace(/\/?$/, '/');
            const url = `${base}audio/transcriptions`;

            const response = await axios.post(url, form, {
                headers,
                timeout: 30000,
                maxBodyLength: Infinity,
                maxContentLength: Infinity,
            });

            // Support both the OpenAI shape ({ text }) and plain-string/verbose responses.
            const raw = response.data && typeof response.data === 'object' ? response.data.text : response.data;
            const detectedLanguage =
                (response.data && typeof response.data === 'object' && response.data.language) || lang || '';

            // 4. Filter Whisper hallucinations + low-confidence/no-speech output on
            //    silent/near-silent audio.
            const segments = Array.isArray(response.data?.segments) ? response.data.segments : [];
            const text = whisperLib.filterTranscript(typeof raw === 'string' ? raw : '', segments);

            // Do NOT log raw audio, API keys, or full transcripts. Metadata only.
            log.debug('Whisper transcription', {
                room_id,
                language: detectedLanguage || 'auto',
                bytes: buffer.length,
                chars: text.length,
            });

            cb({ text, language: detectedLanguage });
        } catch (error) {
            // Never leak API credentials or upstream URLs to the client.
            const safeMessage = error?.response?.status
                ? `Whisper request failed (HTTP ${error.response.status})`
                : error?.code === 'ECONNABORTED'
                  ? 'Whisper request timed out'
                  : error?.message || 'Whisper transcription failed';
            log.error('Whisper transcription error', {
                room_id,
                status: error?.response?.status,
                message: error?.message,
            });
            cb({ error: safeMessage });
        }
    });

    /**
     * Translate an outgoing chat message into the language picked by the sender.
     * Only a joined peer of the room may use it; the API key stays on the server.
     */
    socket.on('translateChatMessage', async (payload, cb) => {
        if (typeof cb !== 'function') return;

        const { room_id, text, language } = payload && typeof payload === 'object' ? payload : {};

        if (!isPeerInRoom(room_id, socket.id)) return cb({ error: 'Room not found' });
        if (!chatTranslationClient) return cb({ error: 'Chat translation is disabled' });

        const languageName = chatTranslationLib.resolveLanguage(language);
        if (!languageName) return cb({ error: 'Unsupported language' });

        const input = chatTranslationLib.cleanText(text, configChatTranslation.maxChars || 1000);
        if (!input) return cb({ error: 'Nothing to translate' });

        if (!chatTranslationLimiter.allow(socket.id)) {
            return cb({ error: 'Too many translation requests, please slow down' });
        }

        try {
            const completion = await chatTranslationClient.chat.completions.create(
                chatTranslationLib.buildParams(
                    configChatTranslation,
                    chatTranslationLib.buildMessages(input, languageName)
                )
            );
            const translation = (completion.choices?.[0]?.message?.content || '').trim();
            if (!translation) return cb({ error: 'Translation failed' });

            // Never log message content, metadata only.
            log.debug('Chat translation', { room_id, language, chars: input.length });
            cb({ text: translation, language });
        } catch (error) {
            log.error('Chat translation error', { room_id, status: error?.status, message: error?.message });
            cb({ error: 'Translation failed' });
        }
    });

    /**
     * Relay Kick out peer from room
     */
    socket.on('kickOut', async (cfg) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // peer_id here is the TARGET to kick; the caller's identity is the
        // server-controlled socket.id, not anything the client supplies.
        const { room_id, peer_id, peer_uuid, peer_name, peer_kicked_reason, ban } = config;

        // Authorize the caller using socket.id to prevent role spoofing.
        const isPresenter = isPeerPresenter(room_id, socket.id, peer_name, peer_uuid);

        // Only the presenter can kickOut others
        if (isPresenter && isPeerInRoom(room_id, peer_id)) {
            log.debug('[' + socket.id + '] kick out peer [' + peer_id + '] from room_id [' + room_id + ']');

            // Presenters can't be banned
            const banned =
                ban === true &&
                banEnabled &&
                peers[room_id][peer_id]?.peer_presenter !== true &&
                RoomBans.ban(room_id, {
                    peer_uuid: sockets[peer_id]?.peerUuid,
                    identity: sockets[peer_id]?.authIdentity,
                });

            const sender_name = peers[room_id][socket.id].peer_name;
            kickPeer(room_id, peer_id, { peer_name: sender_name, peer_kicked_reason, banned }, socket.id);
        }
    });

    /**
     * Relay File info
     */
    onPeerMessage('fileInfo', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('File info', config);
        const { room_id, peer_id, broadcast, file } = config;

        // Security: only a joined peer of the room may share file info into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('fileInfo blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        // Without the file info the receivers ignore the file data
        if (isBlockedByModeration(room_id, socket.id, 'files_cant_share')) {
            log.debug('fileInfo blocked by moderation', { room_id, socket_id: socket.id });
            return;
        }

        // Bind the sender identity to the sending connection: never trust client supplied identity
        const { peer_name, peer_avatar } = peers[room_id][socket.id];
        config.peer_name = peer_name;
        config.peer_avatar = peer_avatar;

        if (!Validate.isValidData(file)) return;

        // check if valid fileName
        if (!isValidFileName(file.fileName)) {
            log.debug('[' + socket.id + '] File name not valid', config);
            return;
        }

        function bytesToSize(bytes) {
            let sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
            if (bytes == 0) return '0 Byte';
            let i = parseInt(Math.floor(Math.log(bytes) / Math.log(1024)));
            return Math.round(bytes / Math.pow(1024, i), 2) + ' ' + sizes[i];
        }

        log.debug('[' + socket.id + '] Peer [' + peer_name + '] send file to room_id [' + room_id + ']', {
            peerName: peer_name,
            peerAvatar: peer_avatar,
            fileName: file.fileName,
            fileSize: bytesToSize(file.fileSize),
            fileType: file.fileType,
            broadcast: broadcast,
        });

        if (broadcast) {
            await sendToRoom(room_id, socket.id, 'fileInfo', config, relay);
        } else {
            if (!isPeerInRoom(room_id, peer_id)) return;
            await sendToPeer(peer_id, sockets, 'fileInfo', config, relay && { relay, room_id });
        }
    });

    /**
     * Abort file sharing
     */
    onPeerMessage('fileAbort', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        const { room_id } = config;

        // Security: only a joined peer of the room may broadcast into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('fileAbort blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        const peer_name = peers[room_id][socket.id].peer_name;

        log.debug('[' + socket.id + '] Peer [' + peer_name + '] send fileAbort to room_id [' + room_id + ']');
        await sendToRoom(room_id, socket.id, 'fileAbort', {}, relay);
    });

    onPeerMessage('fileReceiveAbort', async (cfg, relay) => {
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        const { room_id } = config;

        // Security: only a joined peer of the room may broadcast into it.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('fileReceiveAbort blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        const peer_name = peers[room_id][socket.id].peer_name;
        config.peer_name = peer_name;

        log.debug('[' + socket.id + '] Peer [' + peer_name + '] send fileReceiveAbort to room_id [' + room_id + ']');
        await sendToRoom(room_id, socket.id, 'fileReceiveAbort', config, relay);
    });

    /**
     * Relay video player action
     */
    onPeerMessage('videoPlayer', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // log.debug('Video player', config);
        const { room_id, peer_id, video_action, video_src, broadcast } = config;

        // Security: only a joined peer of the room may drive the shared video player.
        if (!isPeerInRoom(room_id, socket.id)) {
            log.debug('videoPlayer blocked: sender is not a joined peer', { room_id, socket_id: socket.id });
            return;
        }

        if (video_action == 'open' && isBlockedByModeration(room_id, socket.id, 'media_cant_sharing')) {
            log.debug('videoPlayer blocked by moderation', { room_id, socket_id: socket.id });
            return;
        }

        const peer_name = peers[room_id][socket.id].peer_name;

        // Check if valid video src url
        if (video_action == 'open' && !isValidHttpURL(video_src)) {
            log.debug('[' + socket.id + '] Video src not valid', config);
            return;
        }

        // Play/pause/seek sync: only a boolean state and a sane position in seconds
        const { paused, time } = config;
        if (
            video_action == 'sync' &&
            (typeof paused !== 'boolean' ||
                typeof time !== 'number' ||
                !Number.isFinite(time) ||
                time < 0 ||
                time > 86400)
        ) {
            return;
        }

        const data = {
            peer_id: socket.id,
            peer_name: peer_name,
            video_action: video_action,
            video_src: video_src,
            broadcast: broadcast,
        };

        if (video_action == 'sync') {
            data.paused = paused;
            data.time = time;
        }

        if (peer_id) {
            if (!isPeerInRoom(room_id, peer_id)) return;
            log.debug('[' + socket.id + '] emit videoPlayer to [' + peer_id + '] from room_id [' + room_id + ']', data);

            await sendToPeer(peer_id, sockets, 'videoPlayer', data, relay && { relay, room_id });
        } else {
            log.debug('[' + socket.id + '] emit videoPlayer to [room_id: ' + room_id + ']', data);

            await sendToRoom(room_id, socket.id, 'videoPlayer', data, relay);
        }
    });

    /**
     * Whiteboard actions for all user in the same room
     */
    onPeerMessage('wbCanvasToJson', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        // Security: cap payload size. A joined peer could otherwise spam
        // huge canvas JSONs to chew CPU on every other peer's renderer.
        // 2 MB is far above any realistic whiteboard state (a few hundred
        // strokes + several base64-encoded images), well below DoS range.
        if (typeof config.wbCanvasJson === 'string' && config.wbCanvasJson.length > 2_000_000) {
            log.debug('wbCanvasToJson blocked: payload too large', {
                size: config.wbCanvasJson.length,
            });
            return;
        }

        // log.debug('Whiteboard send canvas', config);
        const { room_id, peer_name, peer_uuid } = config;

        // Security: require the sender to be an actual joined peer of the room.
        // Without this, a socket that never joined could broadcast whiteboard
        // payloads to all real peers in the room.
        if (!peers[room_id] || !peers[room_id][socket.id]) {
            log.debug('wbCanvasToJson blocked: sender is not a joined peer', {
                room_id,
                socket_id: socket.id,
            });
            return;
        }

        // Security: when the whiteboard is locked, only the presenter may
        // overwrite the shared canvas. The lock state is server-authoritative
        // and does not depend on the client toggling its local wbIsLock flag.
        if (wbLocks[room_id] && !isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)) {
            log.debug('wbCanvasToJson blocked: whiteboard is locked and sender is not presenter', {
                peer_name,
            });
            return;
        }

        if (isBlockedByModeration(room_id, socket.id, 'whiteboard_cant_use')) return;

        // Security: strip fabric image objects whose `src` would force
        // recipients' browsers to make outbound requests to attacker-chosen
        // URLs (used as tracking beacons / internal-network probes). Only
        // https://, http:// to public hosts, and data:image/ are allowed.
        Validate.sanitizeWbCanvasJson(config, (msg, ctx) => log.debug(msg, ctx));

        await sendToRoom(room_id, socket.id, 'wbCanvasToJson', omitPeerUuid(config), relay);
    });

    /**
     * Handle whiteboard object updates (upsert/remove) from clients.
     * Validates the data, checks permissions, and broadcasts to the room.
     * @param {Object} cfg - The configuration object containing whiteboard object update data.
     * @param {string} cfg.room_id - The ID of the room.
     * @param {string} cfg.peer_name - The name of the peer sending the update.
     * @param {string} cfg.peer_uuid - The UUID of the peer sending the update.
     * @param {string} cfg.action - The action to perform ('upsert' or 'remove').
     * @param {string} cfg.object_id - The ID of the whiteboard object.
     * @param {Object} [cfg.object] - The whiteboard object data (required for 'upsert' action).
     */
    onPeerMessage('whiteboardObject', async (cfg, relay) => {
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        let rawSize;
        try {
            rawSize = JSON.stringify(config).length;
        } catch (_) {
            return;
        }
        if (rawSize > 2_000_000) return;

        const { room_id, peer_name, peer_uuid, action, object_id } = config;
        if (!peers[room_id] || !peers[room_id][socket.id]) return;
        if (wbLocks[room_id] && !isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)) return;
        if (isBlockedByModeration(room_id, socket.id, 'whiteboard_cant_use')) return;
        if (!['upsert', 'remove'].includes(action)) return;
        if (typeof object_id !== 'string' || object_id.length > 200) return;

        if (action === 'upsert') {
            if (!config.object || typeof config.object !== 'object') return;
            const canvas = { wbCanvasJson: { objects: [config.object] } };
            Validate.sanitizeWbCanvasJson(canvas, (msg, ctx) => log.debug(msg, ctx));
            if (canvas.wbCanvasJson.objects.length !== 1) return;
            config.object = canvas.wbCanvasJson.objects[0];
            config.object.wbId = object_id;
            config.object.wbAuthor = String(peers[room_id][socket.id].peer_name || 'Participant').slice(0, 40);
            config.object.wbAuthorId = socket.id;
        } else {
            delete config.object;
        }

        await sendToRoom(room_id, socket.id, 'whiteboardObject', omitPeerUuid(config), relay);
    });

    /**
     * Handle whiteboard pointer updates from clients.
     * Validates the data, checks permissions, and broadcasts to the room.
     * @param {Object} cfg - The configuration object containing pointer data.
     * @param {string} cfg.room_id - The ID of the room.
     * @param {number} cfg.x - The x-coordinate of the pointer.
     * @param {number} cfg.y - The y-coordinate of the pointer.
     * @param {boolean} cfg.active - Whether the pointer is active.
     */
    onPeerMessage('whiteboardPointer', async (cfg, relay) => {
        if (!cfg || typeof cfg !== 'object') return;

        const room_id = cfg.room_id;
        if (!wbParticipantNames[room_id] || !peers[room_id] || !peers[room_id][socket.id]) return;

        const now = Date.now();
        if (cfg.active && now - (socket.lastWhiteboardPointerAt || 0) < 25) return;
        socket.lastWhiteboardPointerAt = now;

        const x = Number(cfg.x);
        const y = Number(cfg.y);
        if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 100_000 || Math.abs(y) > 100_000) return;
        const peer = peers[room_id][socket.id];
        if (wbLocks[room_id] && !isPeerPresenter(room_id, socket.id, peer.peer_name, peer.peer_uuid)) return;
        if (isBlockedByModeration(room_id, socket.id, 'whiteboard_cant_use')) return;

        await sendToRoom(
            room_id,
            socket.id,
            'whiteboardPointer',
            {
                peer_id: socket.id,
                peer_name: String(peers[room_id][socket.id].peer_name || 'Participant').slice(0, 40),
                x,
                y,
                active: Boolean(cfg.active),
            },
            relay
        );
    });

    /**
     * Handle whiteboard actions from clients.
     * Validates the data, checks permissions, and broadcasts to the room.
     * @param {Object} cfg - The configuration object containing action data.
     * @param {string} cfg.room_id - The ID of the room.
     * @param {string} cfg.peer_name - The name of the peer.
     * @param {string} cfg.peer_uuid - The UUID of the peer.
     * @param {string} cfg.action - The action to perform (e.g., lock, unlock).
     */
    onPeerMessage('whiteboardAction', async (cfg, relay) => {
        // Prevent XSS injection
        const config = checkXSS(cfg);

        if (!Validate.isValidData(config)) return;

        const { room_id, peer_name, peer_uuid, action } = config;

        // Security: require the sender to be an actual joined peer of the room
        // (see wbCanvasToJson above for rationale).
        if (!peers[room_id] || !peers[room_id][socket.id]) {
            log.debug('whiteboardAction blocked: sender is not a joined peer', {
                room_id,
                socket_id: socket.id,
            });
            return;
        }

        // Security: whiteboardAction mutates global whiteboard state
        // (clear / undo / redo / bgcolor / lock / unlock / open / close) for
        // every other peer. Only the presenter is allowed to trigger these.
        // Verify against server-known peer identity, not client-supplied
        // peer_name / peer_uuid (which are attacker-controlled in the request
        // body).
        if (!isPeerPresenter(room_id, socket.id, peer_name, peer_uuid)) {
            log.debug('whiteboardAction blocked: sender is not presenter', {
                action,
                peer_name,
            });
            return;
        }

        if (isBlockedByModeration(room_id, socket.id, 'whiteboard_cant_use')) return;

        // Overwrite the broadcast peer_name with the server-known value so a
        // presenter can't be tricked into proxying an HTML payload supplied
        // in the request body (the client renders peer_name inside a
        // SweetAlert toast).
        const stored = peers[room_id][socket.id];
        if (stored && stored.peer_name) {
            config.peer_name = stored.peer_name;
        }

        // Track lock state server-side so late-joining peers / future
        // requests are gated even if the presenter never re-toggles the
        // button.
        if (action === 'lock') wbLocks[room_id] = true;
        if (action === 'unlock') delete wbLocks[room_id];
        if (action === 'participantNames') {
            config.status = Boolean(config.status);
            wbParticipantNames[room_id] = config.status;
        }

        log.debug('Whiteboard', config);
        await sendToRoom(room_id, socket.id, 'whiteboardAction', omitPeerUuid(config), relay);
    });

    /**
     * Handle video drawing updates from clients.
     * Validates the data, checks permissions, and broadcasts to the room.
     * @param {Object} cfg - The configuration object containing video drawing data.
     * @param {string} cfg.room_id - The ID of the room.
     * @param {string} cfg.screenOwnerId - The ID of the screen owner.
     * @param {'pen'|'text'|'annotation'} cfg.type - The annotation type.
     * @param {'create'|'restore'|'draft'|'move'|'delete'|'clear'} [cfg.action] - The annotation action.
     * @param {string} [cfg.annotationId] - The text annotation identifier.
     * @param {Array} [cfg.points] - The array of points representing a pen stroke.
     * @param {string} [cfg.text] - The text annotation content.
     * @param {boolean} cfg.end - Whether this is the end of the drawing.
     */
    onPeerMessage('videoDrawing', async (cfg, relay) => {
        const config = checkXSS(cfg);
        if (!Validate.isValidData(config)) return;

        const {
            room_id,
            screenOwnerId,
            type,
            action,
            annotationId,
            drawerId,
            points,
            text,
            x,
            y,
            end,
            tool,
            color,
            width,
            fontSize,
            bold,
            italic,
            boxWidth,
            underline,
            strikethrough,
            textAlign,
            backgroundColor,
            rotation,
        } = config;
        if (!isPeerInRoom(room_id, socket.id) || !peers[room_id]?.[screenOwnerId]) return;

        if (type === 'permissions') {
            if (
                socket.id !== screenOwnerId ||
                !peers[room_id][screenOwnerId].peer_screen_status ||
                typeof config.allowed !== 'boolean'
            ) {
                return;
            }
            const permissions = (videoDrawingPermissions[room_id] ||= new Map());
            if (config.allowed) permissions.delete(screenOwnerId);
            else permissions.set(screenOwnerId, false);
            const data = { type, screenOwnerId, allowed: config.allowed };
            socket.emit('videoDrawing', data);
            await sendToRoom(room_id, socket.id, 'videoDrawing', data);
            return;
        }
        if (socket.id !== screenOwnerId && videoDrawingPermissions[room_id]?.get(screenOwnerId) === false) return;

        if (type === 'annotation') {
            const roomAnnotations = (videoDrawingAnnotations[room_id] ||= new Map());
            if (action === 'clear') {
                const clearAll = socket.id === screenOwnerId;
                for (const [key, annotation] of roomAnnotations) {
                    if (annotation.screenOwnerId === screenOwnerId && (clearAll || annotation.drawerId === socket.id)) {
                        roomAnnotations.delete(key);
                    }
                }
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type,
                    action,
                    screenOwnerId,
                    drawerId: socket.id,
                    clearAll,
                });
                return;
            }

            const validId = typeof annotationId === 'string' && annotationId.length > 0 && annotationId.length <= 100;
            const validPoints =
                Array.isArray(points) &&
                points.length >= 2 &&
                points.length <= 2048 &&
                points.every(
                    (point) =>
                        point &&
                        Number.isFinite(point.x) &&
                        Number.isFinite(point.y) &&
                        point.x >= 0 &&
                        point.x <= 1 &&
                        point.y >= 0 &&
                        point.y <= 1
                );
            const annotationKey = `${screenOwnerId}:${annotationId}`;
            const annotation = roomAnnotations.get(annotationKey);
            if (action === 'move') {
                if (
                    !validId ||
                    !validPoints ||
                    !annotation ||
                    (socket.id !== annotation.drawerId && socket.id !== screenOwnerId)
                ) {
                    return;
                }
                annotation.points = points;
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type,
                    action,
                    screenOwnerId,
                    annotationId,
                    points,
                });
                return;
            }
            if (action === 'delete') {
                if (!validId || !annotation || (socket.id !== annotation.drawerId && socket.id !== screenOwnerId)) {
                    return;
                }
                roomAnnotations.delete(annotationKey);
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type,
                    action,
                    screenOwnerId,
                    annotationId,
                });
                return;
            }

            const validTool = ['pencil', 'highlighter', 'circle', 'rectangle', 'diamond', 'arrow'].includes(tool);
            const validColor = typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color);
            const validWidth = Number.isFinite(width) && width >= 0.001 && width <= 0.05;
            const restoring = action === 'restore';
            const validDrawerId = typeof drawerId === 'string' && drawerId.length > 0 && drawerId.length <= 100;
            if (
                (action !== 'create' && !restoring) ||
                (restoring && (socket.id !== screenOwnerId || !validDrawerId)) ||
                !validId ||
                !validTool ||
                !validColor ||
                !validWidth ||
                !validPoints ||
                roomAnnotations.has(annotationKey) ||
                roomAnnotations.size >= 500
            ) {
                return;
            }

            const newAnnotation = {
                annotationId,
                drawerId: restoring ? drawerId : socket.id,
                screenOwnerId,
                tool,
                color,
                width,
                points,
            };
            roomAnnotations.set(annotationKey, newAnnotation);
            await sendToRoom(room_id, socket.id, 'videoDrawing', { type, action: 'create', ...newAnnotation });
            return;
        }

        if (type === 'text') {
            if (typeof annotationId !== 'string' || annotationId.length === 0 || annotationId.length > 100) {
                if (action !== 'clear') return;
            }
            const roomAnnotations = (videoTextAnnotations[room_id] ||= new Map());
            const annotationKey = `${screenOwnerId}:${annotationId}`;
            const validPosition = Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 1 && y >= 0 && y <= 1;
            const getTextStyle = (fallback = {}) => {
                const style = {
                    color: color ?? fallback.color ?? '#ffffff',
                    fontSize: fontSize ?? fallback.fontSize ?? 16,
                    bold: bold ?? fallback.bold ?? false,
                    italic: italic ?? fallback.italic ?? false,
                    boxWidth: boxWidth ?? fallback.boxWidth ?? 0.35,
                    underline: underline ?? fallback.underline ?? false,
                    strikethrough: strikethrough ?? fallback.strikethrough ?? false,
                    textAlign: textAlign ?? fallback.textAlign ?? 'left',
                    backgroundColor: backgroundColor ?? fallback.backgroundColor ?? 'transparent',
                    rotation: rotation ?? fallback.rotation ?? 0,
                };
                return typeof style.color === 'string' &&
                    /^#[0-9a-f]{6}$/i.test(style.color) &&
                    [12, 16, 20, 24, 32].includes(style.fontSize) &&
                    typeof style.bold === 'boolean' &&
                    typeof style.italic === 'boolean' &&
                    Number.isFinite(style.boxWidth) &&
                    style.boxWidth >= 0.15 &&
                    style.boxWidth <= 0.8 &&
                    typeof style.underline === 'boolean' &&
                    typeof style.strikethrough === 'boolean' &&
                    ['left', 'center', 'right'].includes(style.textAlign) &&
                    (style.backgroundColor === 'transparent' || /^#[0-9a-f]{6}$/i.test(style.backgroundColor)) &&
                    [-45, -30, -15, 0, 15, 30, 45].includes(style.rotation)
                    ? style
                    : null;
            };

            if (action === 'draft') {
                // Live typing preview: relayed only, never stored
                const textStyle = getTextStyle();
                if (typeof text !== 'string' || text.length > 1000 || !textStyle || !validPosition) return;
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type: 'text',
                    action,
                    screenOwnerId,
                    drawerId: socket.id,
                    annotationId,
                    text,
                    x,
                    y,
                    ...textStyle,
                });
                return;
            }

            if (action === 'create' || action === 'restore') {
                const restoring = action === 'restore';
                const validDrawerId = typeof drawerId === 'string' && drawerId.length > 0 && drawerId.length <= 100;
                const textStyle = getTextStyle();
                if (
                    (restoring && (socket.id !== screenOwnerId || !validDrawerId)) ||
                    typeof text !== 'string' ||
                    text.length === 0 ||
                    text.length > 1000 ||
                    !textStyle ||
                    !validPosition ||
                    roomAnnotations.has(annotationKey) ||
                    roomAnnotations.size >= 200
                ) {
                    return;
                }
                const annotation = {
                    annotationId,
                    drawerId: restoring ? drawerId : socket.id,
                    screenOwnerId,
                    text,
                    x,
                    y,
                    ...textStyle,
                };
                roomAnnotations.set(annotationKey, annotation);
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type: 'text',
                    action: 'create',
                    ...annotation,
                });
                return;
            }

            if (action === 'clear') {
                if (socket.id !== screenOwnerId) return;
                for (const [key, annotation] of roomAnnotations) {
                    if (annotation.screenOwnerId === screenOwnerId) roomAnnotations.delete(key);
                }
                await sendToRoom(room_id, socket.id, 'videoDrawing', { type: 'text', action, screenOwnerId });
                return;
            }

            const annotation = roomAnnotations.get(annotationKey);
            if (!annotation || (socket.id !== annotation.drawerId && socket.id !== screenOwnerId)) return;
            if (action === 'update') {
                const textStyle = getTextStyle(annotation);
                if (typeof text !== 'string' || text.length === 0 || text.length > 1000 || !textStyle) return;
                Object.assign(annotation, { text, ...textStyle });
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type: 'text',
                    action,
                    screenOwnerId,
                    drawerId: socket.id,
                    annotationId,
                    text,
                    ...textStyle,
                });
                return;
            }
            if (action === 'move') {
                if (!validPosition) return;
                annotation.x = x;
                annotation.y = y;
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type: 'text',
                    action,
                    screenOwnerId,
                    annotationId,
                    x,
                    y,
                });
                return;
            }
            if (action === 'delete') {
                roomAnnotations.delete(annotationKey);
                await sendToRoom(room_id, socket.id, 'videoDrawing', {
                    type: 'text',
                    action,
                    screenOwnerId,
                    annotationId,
                });
            }
            return;
        }

        if (!Array.isArray(points) || points.length === 0 || points.length > 128) return;

        const validPoints = points.every(
            (point) =>
                point &&
                Number.isFinite(point.x) &&
                Number.isFinite(point.y) &&
                point.x >= 0 &&
                point.x <= 1 &&
                point.y >= 0 &&
                point.y <= 1
        );
        if (!validPoints) return;

        if (type === 'laser') {
            if (points.length !== 1) return;
            await sendToRoom(
                room_id,
                socket.id,
                'videoDrawing',
                {
                    type: 'laser',
                    drawerId: socket.id,
                    screenOwnerId,
                    points,
                    end: Boolean(end),
                },
                relay
            );
            return;
        }

        await sendToRoom(
            room_id,
            socket.id,
            'videoDrawing',
            {
                type: 'pen',
                drawerId: socket.id,
                screenOwnerId,
                points,
                end: Boolean(end),
            },
            relay
        );
    });

    /**
     * Add peers to channel
     * @param {string} channel room id
     */
    async function addPeerTo(channel) {
        const iceServers = getIceServers(config.webrtc);
        for (let id in channels[channel]) {
            // offer false
            await channels[channel][id].emit('addPeer', {
                peer_id: socket.id,
                peers: peers[channel],
                should_create_offer: false,
                iceServers: iceServers,
            });
            // offer true
            socket.emit('addPeer', {
                peer_id: id,
                peers: peers[channel],
                should_create_offer: true,
                iceServers: iceServers,
            });
            log.debug('[' + socket.id + '] emit addPeer [' + id + ']');
        }
        for (const [screenOwnerId, allowed] of videoDrawingPermissions[channel] || []) {
            socket.emit('videoDrawing', { type: 'permissions', screenOwnerId, allowed });
        }
        for (const annotation of videoTextAnnotations[channel]?.values() || []) {
            socket.emit('videoDrawing', { type: 'text', action: 'create', ...annotation });
        }
        for (const annotation of videoDrawingAnnotations[channel]?.values() || []) {
            socket.emit('videoDrawing', { type: 'annotation', action: 'create', ...annotation });
        }
    }

    /**
     * Remove peers from channel
     * @param {string} channel room id
     */
    async function removePeerFrom(channel, socket, reason = 'unknown') {
        if (!(channel in socket.channels)) {
            return log.debug('[' + socket.id + '] [Warning] not in ', channel);
        }
        const connectionLost = PeerSession.isConnectionLost(socket, reason);
        try {
            // Handle WebHook
            if (webhook.enabled) {
                const data = {
                    timestamp: log.getDateTime(false),
                    room_id: channel,
                    peer: socket.channels[channel],
                    reason: reason,
                };
                // Trigger a POST request when a user disconnects
                axios
                    .post(webhook.url, { event: 'disconnect', data }, { timeout: 5000 }) // 5 second timeout
                    .then((response) => log.debug('Disconnect event tracked:', response.data))
                    .catch((error) => log.error('Error tracking disconnect event:', error.message));
            }

            videoDrawingPermissions[channel]?.delete(socket.id);
            const roomAnnotations = videoTextAnnotations[channel];
            if (roomAnnotations) {
                for (const [key, annotation] of roomAnnotations) {
                    if (annotation.screenOwnerId === socket.id) {
                        roomAnnotations.delete(key);
                    } else if (annotation.drawerId === socket.id) {
                        roomAnnotations.delete(key);
                        await sendToRoom(channel, socket.id, 'videoDrawing', {
                            type: 'text',
                            action: 'delete',
                            screenOwnerId: annotation.screenOwnerId,
                            annotationId: annotation.annotationId,
                        });
                    }
                }
            }
            const roomDrawingAnnotations = videoDrawingAnnotations[channel];
            if (roomDrawingAnnotations) {
                for (const [key, annotation] of roomDrawingAnnotations) {
                    if (annotation.screenOwnerId === socket.id) {
                        roomDrawingAnnotations.delete(key);
                    }
                }
            }

            delete socket.channels[channel];
            delete channels[channel][socket.id];
            delete peers[channel][socket.id]; // delete peer data from the room

            if (connectionLost) PeerSession.rememberLostMember(channel, socket.id);
            else PeerSession.forgetMember(channel, socket.id);

            if (getPeerCount(channel) === 0) {
                PeerSession.clear(channel);
                // A main room emptied by its breakout rooms keeps its state for the returning peers
                const keepMainRoomState = !!RoomBreakouts.get(channel);
                if (keepMainRoomState) RoomBreakouts.saveMainState(channel, getRoomMeta(peers[channel]));
                delete peers[channel];
                delete presenters[channel];
                delete channels[channel]; // Clean up channels to prevent memory leak
                delete wbLocks[channel]; // Clean up whiteboard lock state
                delete wbParticipantNames[channel]; // Clean up whiteboard participant attribution state
                delete videoTextAnnotations[channel]; // Clean up persistent screen annotation state
                delete videoDrawingAnnotations[channel]; // Clean up persistent screen drawing state
                delete videoDrawingPermissions[channel];
                if (!keepMainRoomState) {
                    delete callIds[channel];
                    RoomTimeLimit.clear(channel);
                    RoomPolls.clear(channel); // Clean up room polls
                    RoomQuizzes.clear(channel); // Clean up room quizzes
                    RoomLobby.setEnabled(channel, false); // Waiting guests keep waiting for a presenter
                    RoomBans.clear(channel);
                    RoomModeration.clear(channel);
                    aiAccess.clear(channel);
                }
            }
        } catch (err) {
            log.error('Remove Peer', toJson(err));
        }

        const activeRooms = getActiveRooms();

        log.debug('[removePeerFrom] - active rooms and peers count', activeRooms);

        log.debug('[removePeerFrom] - connected presenters grp by roomId', presenters);

        log.debug('[removePeerFrom] - connected peers grp by roomId', peers);

        for (let id in channels[channel]) {
            // connection_lost: the peers keep the media flowing while it reconnects
            await channels[channel][id].emit('removePeer', { peer_id: socket.id, connection_lost: connectionLost });
            // On server shutdown it still reaches the peer: the transports are closed after the sockets
            socket.emit('removePeer', { peer_id: id, connection_lost: connectionLost });
            log.debug('[' + socket.id + '] emit removePeer [' + id + ']');
        }

        settleBreakoutHelp(channel);
        notifyBreakoutManagers(channel);
        scheduleBreakoutIdleCheck(channel);
        stopFollowMe(channel, socket.id);
        schedulePresenterHandover(channel);

        if (!OIDC.enabled && hostCfg.protected) {
            removeIP(socket);
        }
    }

    /**
     * Object to Json
     * @param {object} data object
     * @returns {json} indent 4 spaces
     */
    function toJson(data) {
        return JSON.stringify(data, null, 4); // "\t"
    }

    /**
     * Send async data to all peers in the same room except yourself
     * @param {string} room_id id of the room to send data
     * @param {string} socket_id socket id of peer that send data
     * @param {string} msg message to send to the peers in the same room
     * @param {object} config data to send to the peers in the same room
     * @param {PeerRelay} [relay] send only to the peers the sender can't reach directly
     */
    async function sendToRoom(room_id, socket_id, msg, config = {}, relay = null) {
        for (let peer_id in channels[room_id]) {
            // not send data to myself
            if (peer_id != socket_id) {
                if (relay) {
                    if (relay.isTarget(peer_id)) relay.emit(channels[room_id][peer_id], room_id, msg, config);
                    continue;
                }
                await channels[room_id][peer_id].emit(msg, config);
                //console.log('Send to room', { msg: msg, config: config });
            }
        }
    }

    /**
     * Send async data to specified peer
     * @param {string} peer_id id of the peer to send data
     * @param {object} sockets all peers connections
     * @param {string} msg message to send to the peer in the same room
     * @param {object} config data to send to the peer in the same room
     * @param {object} [relayed] { relay: PeerRelay, room_id } the sender can't reach the peer directly
     */
    async function sendToPeer(peer_id, sockets, msg, config = {}, relayed = null) {
        if (peer_id in sockets) {
            if (relayed) return relayed.relay.emit(sockets[peer_id], relayed.room_id, msg, config);
            await sockets[peer_id].emit(msg, config);
            //console.log('Send to peer', { msg: msg, config: config });
        }
    }
}); // end [sockets.on-connect]

/**
 * Room time limit reached: notify all the peers in the room (and in its breakout rooms)
 * @param {string} room_id
 */
function endRoomTimeLimit(room_id) {
    const roomSockets = getRoomFamily(room_id).flatMap((roomId) => Object.values(channels[roomId] || {}));
    log.info('Room time limit reached', { room_id, peers: roomSockets.length });
    for (const roomSocket of roomSockets) {
        roomSocket.emit('roomTimeLimit', { action: 'end' });
    }
}

/**
 * Room time limit grace period over: disconnect the peers still in the room (and in its breakout rooms)
 * @param {string} room_id
 */
function disconnectRoomPeers(room_id) {
    for (const roomId of getRoomFamily(room_id)) {
        for (const roomSocket of Object.values(channels[roomId] || {})) {
            roomSocket.disconnect(true);
        }
    }
}

/**
 * @param {string} room_id
 * @returns {string[]} the room plus its breakout rooms when it is the main room of an open session
 */
function getRoomFamily(room_id) {
    const session = RoomBreakouts.get(room_id);
    return session ? RoomBreakouts.roomIds(session) : [room_id];
}

/**
 * @param {string} room_id
 * @returns {string} main room of its breakout session, or the room itself
 */
function getMainRoom(room_id) {
    return RoomBreakouts.getByRoom(room_id)?.mainRoom || room_id;
}

/**
 * @param {string} room_id
 * @param {string} peer_id server-controlled socket.id
 * @returns {object} what decides if a peer can use the AI assistants, all bound to its socket
 */
function getAiPeer(room_id, peer_id) {
    const { aiIdentity = null, peerUuid = '' } = channels[room_id]?.[peer_id] || {};
    return {
        id: peer_id,
        identity: aiIdentity,
        browserId: peerUuid.length <= 100 ? peerUuid : '',
        isPresenter: isRoomPresenter(room_id, peer_id),
    };
}

/**
 * @param {string} room_id
 * @param {string} peer_id
 * @param {string} provider one of Ai.PROVIDERS
 * @returns {string|null} why the peer can't use the AI assistant, null when it can
 */
function getAiDenial(room_id, peer_id, provider) {
    if (isBlockedByModeration(room_id, peer_id, 'chat_cant_use')) return 'The chat is not allowed in this room';
    const denial = aiAccess.getDenial(getMainRoom(room_id), provider, getAiPeer(room_id, peer_id));
    if (!denial) return null;
    log.debug('[' + peer_id + '] AI request blocked', { room_id, provider, denied_by: denial });
    const { name } = Ai.PROVIDERS[provider];
    return denial === 'server'
        ? `You are not allowed to use ${name} on this server`
        : `The presenter does not allow you to use ${name}`;
}

/**
 * Size and usage limits, the last check before a paid AI request
 * @param {string} room_id
 * @param {object} socket
 * @param {string} prompt
 * @param {object[]} history previous messages, from the client
 * @returns {object} { context } to send to the provider, prompt included, or { error } for the user
 */
function prepareAiRequest(room_id, socket, prompt, history) {
    const conversation = Ai.prepareConversation(prompt, history, aiLimits);
    if (conversation.error) return conversation;
    if (!aiUsageLimiter.allow({ ...getAiPeer(room_id, socket.id), ip: getSocketIP(socket) })) {
        log.warn('[' + socket.id + '] AI usage limit reached', { room_id });
        return { error: 'You have reached the AI usage limit, please try again later' };
    }
    return conversation;
}

/**
 * @param {string} room_id
 * @param {string} peer_id
 * @returns {object} AI assistants access as seen by the peer
 */
function getAiAccessState(room_id, peer_id) {
    const members = Object.keys(channels[room_id] || {}).map((id) => getAiPeer(room_id, id));
    return aiAccess.getState(getMainRoom(room_id), getAiPeer(room_id, peer_id), members);
}

/**
 * Tell the peers their own AI assistants access
 * @param {string} room_id
 * @param {string[]} [peer_ids] all the peers in the room by default
 * @param {boolean} [silent] nothing changed for them, only refresh the UI
 */
function notifyAiAccess(room_id, peer_ids = Object.keys(channels[room_id] || {}), silent = false) {
    for (const peer_id of peer_ids) {
        channels[room_id]?.[peer_id]?.emit('aiAccess', {
            access: getAiAccessState(room_id, peer_id),
            silent,
        });
    }
}

/**
 * Room state kept by the server alongside the peers (lock, password, join lock)
 * @param {object} room peers[room_id]
 * @returns {object}
 */
function getRoomMeta(room) {
    const meta = {};
    for (const key of roomMetaKeys) {
        if (room && Object.hasOwn(room, key)) meta[key] = room[key];
    }
    return meta;
}

/**
 * @param {string} room_id
 * @returns {object[]} joined peers { peer_id, peer_name, presenter }, names as plain text
 */
function getBreakoutRoomMembers(room_id) {
    return Object.entries(peers[room_id] || {})
        .filter(([peer_id]) => !roomMetaKeys.has(peer_id))
        .map(([peer_id, peer]) => ({
            peer_id,
            peer_name: RoomPolls.cleanName(peer.peer_name),
            presenter: isBreakoutManager(room_id, peer_id),
        }));
}

/**
 * Presenter of the room: can manage the breakout rooms of its session
 * @param {string} room_id
 * @param {string} peer_id
 * @returns {boolean}
 */
function isBreakoutManager(room_id, peer_id) {
    return isRoomPresenter(room_id, peer_id);
}

/**
 * @param {string} room_id
 * @param {string} peer_id server-controlled socket.id
 * @returns {boolean} the peer holds the presenter role in the room
 */
function isRoomPresenter(room_id, peer_id) {
    return presenters[room_id]?.[peer_id]?.is_presenter === true;
}

/**
 * @param {string} room_id
 * @param {string} peer_id server-controlled socket.id
 * @returns {boolean} the peer got the presenter role during the meeting, so it can be taken back
 */
function isGrantedPresenter(room_id, peer_id) {
    return isRoomPresenter(room_id, peer_id) && presenters[room_id][peer_id].granted === true;
}

/**
 * Give the presenter role to a joined peer, or take back a role given during the meeting
 * @param {string} room_id
 * @param {string} peer_id
 * @param {boolean} grant
 * @param {string} [by] name of the presenter who did it, empty for the automatic handover
 * @returns {boolean} changed
 */
function setPresenterRole(room_id, peer_id, grant, by = '') {
    const peer = peers[room_id]?.[peer_id];
    const peerSocket = channels[room_id]?.[peer_id];
    if (!peer || !peerSocket) return false;
    if (grant ? isRoomPresenter(room_id, peer_id) : !isGrantedPresenter(room_id, peer_id)) return false;

    if (grant) {
        presenters[room_id] ??= {};
        presenters[room_id][peer_id] = {
            peer_ip: getSocketIP(peerSocket),
            peer_name: peer.peer_name,
            peer_uuid: peerSocket.peerUuid,
            is_presenter: true,
            granted: true,
        };
    } else {
        delete presenters[room_id][peer_id];
    }
    peer.peer_presenter = grant;
    peer.peer_presenter_granted = grant;

    log.info('Presenter role changed', { room_id, peer_id, peer_name: peer.peer_name, grant, by });

    for (const roomSocket of Object.values(channels[room_id])) {
        roomSocket.emit('presenterRole', {
            peer_id,
            peer_name: peer.peer_name,
            is_presenter: grant,
            by,
            whiteboard_locked: wbLocks[room_id] === true,
        });
    }

    notifyAiAccess(room_id, [peer_id]);

    // What only the presenters receive: quiz answers, breakout rooms and lobby waiting list
    sendPolls(room_id, peer_id);
    const session = RoomBreakouts.getByRoom(room_id);
    if (session) {
        // The ticket used to come back after a reload carries the role
        sendBreakoutTicket(peerSocket, RoomBreakouts.getRoom(session, room_id), session, room_id);
        if (grant) settleBreakoutHelp(room_id, peer_id);
    }
    if (breakoutRoomsEnabled && !grant) peerSocket.emit('breakout', buildBreakoutState(room_id, false));
    notifyBreakoutManagers(room_id);
    if (!grant) stopFollowMe(room_id, peer_id);
    if (grant && RoomLobby.count(room_id) > 0) {
        peerSocket.emit('lobby', { action: 'list', peers: RoomLobby.list(room_id) });
    }
    return true;
}

/**
 * The peer left the room or is no longer presenter: the participants stop following it
 * @param {string} room_id
 * @param {string} peer_id
 */
function stopFollowMe(room_id, peer_id) {
    if (!RoomFollowMe.stop(room_id, peer_id)) return;
    for (const roomSocket of Object.values(channels[room_id] || {})) {
        roomSocket.emit('followMe', RoomFollowMe.get(room_id));
    }
}

/**
 * No presenter left in the room (or in any room of its breakout session): give the role to the participant who
 * joined first, unless a presenter comes back in time. Called every time a peer joins or leaves.
 * The entry of the presenter who left is kept, so it gets its role back when it returns.
 * @param {string} room_id
 */
function schedulePresenterHandover(room_id) {
    if (!presenterHandoverEnabled) return;
    const mainRoom = RoomBreakouts.getByRoom(room_id)?.mainRoom || room_id;
    if (!isRoomWithoutPresenter(mainRoom)) {
        clearTimeout(presenterHandoverTimers[mainRoom]);
        delete presenterHandoverTimers[mainRoom];
        return;
    }
    if (presenterHandoverTimers[mainRoom]) return;
    presenterHandoverTimers[mainRoom] = setTimeout(() => {
        delete presenterHandoverTimers[mainRoom];
        if (!isRoomWithoutPresenter(mainRoom)) return;
        // Guests can't open a protected room, so they can't take it over either
        const authRequired = OIDC.enabled || hostCfg.protected || hostCfg.user_auth;
        for (const roomId of getRoomFamily(mainRoom)) {
            for (const [peer_id, peerSocket] of Object.entries(channels[roomId] || {})) {
                if (authRequired && !peerSocket.authIdentity) continue;
                setPresenterRole(roomId, peer_id, true);
                return;
            }
        }
    }, PRESENTER_HANDOVER_DELAY_MS);
    presenterHandoverTimers[mainRoom].unref?.();
}

/**
 * @param {string} room_id
 * @returns {boolean} peers are in the room, or in its breakout rooms, without any presenter
 */
function isRoomWithoutPresenter(room_id) {
    const members = getRoomFamily(room_id).flatMap((roomId) =>
        Object.keys(channels[roomId] || {}).map((peer_id) => isRoomPresenter(roomId, peer_id))
    );
    return members.length > 0 && !members.includes(true);
}

/**
 * @param {string} room_id
 * @param {string} peer_id server-controlled socket.id
 * @param {string} rule one of RoomModeration.RULES
 * @returns {boolean} the rule is active and the peer is not a presenter, or the server owner turned it off for everyone
 */
function isBlockedByModeration(room_id, peer_id, rule) {
    // Role told to the clients at join, so both sides exempt the same peers
    const isExempt = peers[room_id]?.[peer_id]?.peer_presenter === true && !RoomModeration.isOff(rule);
    return RoomModeration.isActive(room_id, rule) && !isExempt;
}

/**
 * Tell the peers the current moderation rules, in the breakout rooms of the session too
 * @param {string} room_id
 * @param {object} [change] { rule, status } or { preset: true } when a presenter just changed them
 */
async function notifyModeration(room_id, change = {}) {
    const { rule, preset } = change;
    const arePollsAffected = !rule || rule === 'polls_cant_use';
    for (const roomId of !rule || RoomModeration.isInherited(rule) ? getRoomFamily(room_id) : [room_id]) {
        const rules = RoomModeration.get(roomId);
        for (const [peer_id, peerSocket] of Object.entries(channels[roomId] || {})) {
            peerSocket.emit('moderation', { rules, ...change });
            if (arePollsAffected) sendPolls(roomId, peer_id);
        }
    }
}

/**
 * Room polls and quizzes for one peer: none while it can't use them, managers see the quiz answers
 * @param {string} room_id
 * @param {string} peer_id
 */
function sendPolls(room_id, peer_id) {
    const peerSocket = channels[room_id]?.[peer_id];
    if (!peerSocket) return;
    const isBlocked = isBlockedByModeration(room_id, peer_id, 'polls_cant_use');
    const polls = isBlocked ? [] : RoomPolls.list(room_id);
    const quizzes = isBlocked ? [] : RoomQuizzes.list(room_id);
    peerSocket.emit('poll', {
        action: 'list',
        polls: polls.map((poll) => RoomPolls.toPublic(poll, peerSocket.pollVoterKey)),
    });
    peerSocket.emit('quiz', {
        action: 'list',
        quizzes: quizzes.map((quiz) =>
            RoomQuizzes.toPublic(quiz, peerSocket.pollVoterKey, isRoomPresenter(room_id, peer_id))
        ),
    });
}

/**
 * Push the lobby waiting list to the presenters in the room
 * @param {string} room_id
 */
function notifyLobbyPresenters(room_id) {
    const data = { action: 'list', peers: RoomLobby.list(room_id) };
    for (const [peer_id, peerSocket] of Object.entries(channels[room_id] || {})) {
        if (isRoomPresenter(room_id, peer_id)) peerSocket.emit('lobby', data);
    }
}

/**
 * Let a waiting guest in: its join is replayed, so every other room check still applies
 * @param {string} room_id
 * @param {string} peer_id
 * @returns {Promise<boolean>} admitted
 */
async function admitFromLobby(room_id, peer_id) {
    const entry = RoomLobby.remove(room_id, peer_id);
    const peerSocket = sockets[peer_id];
    if (!entry || !peerSocket?.connected) return false;
    log.debug('[' + peer_id + '] Admitted from the lobby', { room_id });
    peerSocket.emit('lobby', { action: 'admitted' });
    try {
        await entry.admit();
    } catch (err) {
        log.error('Lobby admit', err);
        return false;
    }
    return true;
}

/**
 * @param {string} room_id
 * @param {string} peer_id
 * @returns {boolean} rejected
 */
function rejectFromLobby(room_id, peer_id) {
    if (!RoomLobby.remove(room_id, peer_id)) return false;
    log.debug('[' + peer_id + '] Rejected from the lobby', { room_id });
    sockets[peer_id]?.emit('lobby', { action: 'rejected' });
    return true;
}

/**
 * @param {string} room_id
 */
async function admitAllFromLobby(room_id) {
    for (const peer_id of RoomLobby.ids(room_id)) {
        await admitFromLobby(room_id, peer_id);
    }
    notifyLobbyPresenters(room_id);
}

/**
 * Breakout state for one peer. Room ids are never exposed, managers address rooms by index.
 * @param {string} room_id room of the recipient
 * @param {boolean} isManager recipient is a presenter of the room
 * @returns {object}
 */
function buildBreakoutState(room_id, isManager) {
    const session = RoomBreakouts.getByRoom(room_id);
    const state = { action: 'state', active: !!session, is_manager: isManager === true, now: Date.now() };
    if (!session) {
        if (isManager) state.main_members = getBreakoutRoomMembers(room_id);
        return state;
    }
    const room = RoomBreakouts.getRoom(session, room_id);
    Object.assign(state, {
        is_main: room.index < 0,
        room: room.index < 0 ? null : { index: room.index, name: room.name },
        ends_at: session.endsAt,
        allow_return: session.allowReturn,
        help_requested: room.index >= 0 && !!RoomBreakouts.getHelp(room_id),
    });
    if (isManager) {
        state.main_members = getBreakoutRoomMembers(session.mainRoom);
        state.rooms = session.rooms.map((breakoutRoom) => {
            const help = RoomBreakouts.getHelp(breakoutRoom.id);
            return {
                index: breakoutRoom.index,
                name: breakoutRoom.name,
                members: getBreakoutRoomMembers(breakoutRoom.id),
                help: help ? { peer_name: help.peer_name } : null,
            };
        });
    }
    return state;
}

/**
 * Push the live breakout state to the presenters of the room and of its session rooms
 * @param {string} room_id
 */
function notifyBreakoutManagers(room_id) {
    if (!breakoutRoomsEnabled) return;
    const session = RoomBreakouts.getByRoom(room_id);
    const roomIds = session ? RoomBreakouts.roomIds(session) : [room_id];
    for (const roomId of roomIds) {
        for (const [peer_id, peerSocket] of Object.entries(channels[roomId] || {})) {
            if (isBreakoutManager(roomId, peer_id)) peerSocket.emit('breakout', buildBreakoutState(roomId, true));
        }
    }
}

/**
 * Push the breakout state to every peer of the session rooms
 * @param {object} session
 * @param {string} [reason] 'opened'
 */
function notifyBreakoutRooms(session, reason) {
    for (const roomId of RoomBreakouts.roomIds(session)) {
        for (const [peer_id, peerSocket] of Object.entries(channels[roomId] || {})) {
            peerSocket.emit('breakout', { ...buildBreakoutState(roomId, isBreakoutManager(roomId, peer_id)), reason });
        }
    }
}

/**
 * Push the breakout state to every peer of one room
 * @param {string} room_id
 */
function notifyBreakoutRoom(room_id) {
    for (const [peer_id, peerSocket] of Object.entries(channels[room_id] || {})) {
        peerSocket.emit('breakout', buildBreakoutState(room_id, isBreakoutManager(room_id, peer_id)));
    }
}

/**
 * Send a message to the presenters of every room of the session
 * @param {object} session
 * @param {object} data
 */
function sendToBreakoutManagers(session, data) {
    for (const roomId of RoomBreakouts.roomIds(session)) {
        for (const [peer_id, peerSocket] of Object.entries(channels[roomId] || {})) {
            if (isBreakoutManager(roomId, peer_id)) peerSocket.emit('breakout', data);
        }
    }
}

/**
 * @param {object} session
 * @returns {number} presenters joined to any room of the session
 */
function countBreakoutManagers(session) {
    return RoomBreakouts.roomIds(session).reduce(
        (count, roomId) =>
            count + Object.keys(channels[roomId] || {}).filter((peer_id) => isBreakoutManager(roomId, peer_id)).length,
        0
    );
}

/**
 * A presenter came into the room, or the room emptied: its help request is over
 * @param {string} room_id
 * @param {string} [peer_id] peer that joined the room
 */
function settleBreakoutHelp(room_id, peer_id) {
    if (!RoomBreakouts.getHelp(room_id)) return;
    const settled = peer_id ? isBreakoutManager(room_id, peer_id) : getPeerCount(room_id) === 0;
    if (settled && RoomBreakouts.clearHelp(room_id)) notifyBreakoutRoom(room_id);
}

/**
 * @param {object} session
 * @param {string} peer_id
 * @returns {string|undefined} session room the peer is joined to
 */
function findBreakoutPeerRoom(session, peer_id) {
    return RoomBreakouts.roomIds(session).find((roomId) => isPeerInRoom(roomId, peer_id));
}

/**
 * Order a peer to move to another room of the session: the client reloads on the target
 * room and joins it with the ticket, keeping its presenter role.
 * @param {object} peerSocket
 * @param {object} target { index, id, name }
 * @param {object} session
 * @param {string} fromRoom room the peer is leaving
 * @param {string} reason 'host' | 'self' | 'closed' | 'timeout' | 'idle'
 */
function sendBreakoutMove(peerSocket, target, session, fromRoom, reason) {
    if (!peerSocket || !target) return;
    const token = issueBreakoutTicket(peerSocket, target, session, fromRoom);
    peerSocket.emit('breakout', {
        action: 'move',
        room_id: target.id,
        room_name: target.name,
        is_main: target.index < 0,
        reason,
        token,
    });
}

/**
 * Give a peer the ticket for the room it is in, without moving it (rejoin after a reload)
 * @param {object} peerSocket
 * @param {object} target { index, id, name }
 * @param {object} session
 * @param {string} room room the peer is in
 */
function sendBreakoutTicket(peerSocket, target, session, room) {
    if (!peerSocket || !target) return;
    const token = issueBreakoutTicket(peerSocket, target, session, room);
    peerSocket.emit('breakout', { action: 'ticket', room_id: target.id, token });
}

/**
 * Issue a ticket to a room of the session, replacing the tickets previously issued to the peer
 * @param {object} peerSocket
 * @param {object} target { index, id, name }
 * @param {object} session
 * @param {string} fromRoom room the peer is in (its presenter role there is kept)
 * @returns {string} token
 */
function issueBreakoutTicket(peerSocket, target, session, fromRoom) {
    const { token, jti } = createBreakoutToken({
        room: target.id,
        main: session.mainRoom,
        sid: session.id,
        uuid: peerSocket.peerUuid,
        presenter: isBreakoutManager(fromRoom, peerSocket.id),
        granted: isGrantedPresenter(fromRoom, peerSocket.id),
    });
    revokeBreakoutTickets(peerSocket);
    RoomBreakouts.addTicket(session, jti);
    peerSocket.breakoutTicketIds = new Set([jti]);
    return token;
}

/**
 * Stop honoring the breakout tickets of a peer
 * @param {object} peerSocket
 */
function revokeBreakoutTickets(peerSocket) {
    if (!peerSocket?.breakoutTicketIds?.size) return;
    RoomBreakouts.revokeTickets(peerSocket.breakoutTicketIds);
    peerSocket.breakoutTicketIds.clear();
}

/**
 * Close a breakout session: everyone in a breakout room goes back to the main room
 * @param {string} mainRoom
 * @param {string} reason 'closed' | 'timeout' | 'idle'
 * @returns {boolean} closed
 */
function closeBreakoutSession(mainRoom, reason) {
    const session = RoomBreakouts.get(mainRoom);
    if (!session) return false;
    // Issued before ending the session, so the return tickets stay honored for the return window
    const main = RoomBreakouts.getRoomByIndex(session, -1);
    for (const room of session.rooms) {
        for (const peerSocket of Object.values(channels[room.id] || {})) {
            sendBreakoutMove(peerSocket, main, session, room.id, reason);
        }
        // No longer covered by the main room, until its last peer leaves
        if (getPeerCount(room.id) > 0) {
            aiAccess.copy(mainRoom, room.id);
            RoomModeration.copy(mainRoom, room.id);
        }
    }
    RoomBreakouts.end(mainRoom);
    for (const [peer_id, peerSocket] of Object.entries(channels[mainRoom] || {})) {
        peerSocket.emit('breakout', { ...buildBreakoutState(mainRoom, isBreakoutManager(mainRoom, peer_id)), reason });
    }
    schedulePresenterHandover(mainRoom);
    // Main room still empty after the return window: drop the state it kept for the returning peers
    if (!(mainRoom in peers)) {
        setTimeout(() => {
            if (mainRoom in peers || RoomBreakouts.get(mainRoom)) return;
            RoomBreakouts.dropOrphanState(mainRoom);
            delete callIds[mainRoom];
            RoomTimeLimit.clear(mainRoom);
            RoomPolls.clear(mainRoom);
            RoomQuizzes.clear(mainRoom);
            RoomModeration.clear(mainRoom);
            aiAccess.clear(mainRoom);
        }, BREAKOUT_RETURN_WINDOW_MS).unref?.();
    }
    log.debug('Breakout session closed', { mainRoom, reason });
    return true;
}

/**
 * Close a session whose rooms all stayed empty (peers left instead of moving)
 * @param {string} room_id
 */
function scheduleBreakoutIdleCheck(room_id) {
    const session = RoomBreakouts.getByRoom(room_id);
    if (!session) return;
    const isEmpty = () => RoomBreakouts.roomIds(session).every((roomId) => getPeerCount(roomId) === 0);
    if (!isEmpty()) return RoomBreakouts.clearTimer(session, 'idle');
    RoomBreakouts.setTimer(session, 'idle', BREAKOUT_IDLE_MS, () => {
        if (RoomBreakouts.get(session.mainRoom) === session && isEmpty()) {
            closeBreakoutSession(session.mainRoom, 'idle');
        }
    });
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
 * Check if valid URL
 * Rejects non-http(s) schemes and, to prevent browser-side SSRF, any host
 * that is localhost or a private / loopback / link-local / reserved IP.
 * @param {string} str to check
 * @returns boolean true/false
 */
function isValidHttpURL(input) {
    try {
        const url = new URL(input);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
        const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
        if (!host) return false;
        if (host === 'localhost' || host.endsWith('.localhost')) return false;
        if (Validate.isPrivateOrLoopbackHost(host)) return false;
        return true;
    } catch (_) {
        return false;
    }
}

/**
 * get Peer geo Location using GeoJS
 * https://www.geojs.io/docs/v1/endpoints/geo/
 *
 * @param {string} ip
 * @param {object} options axios request options
 * @returns json
 */
async function getPeerGeoLocation(ip, options = {}) {
    const endpoint = `https://get.geojs.io/v1/ip/geo/${ip}.json`;
    log.debug('Get peer geo', { ip: ip, endpoint: endpoint });
    return axios
        .get(endpoint, options)
        .then((response) => response.data)
        .catch((error) => log.error(error));
}

/**
 * Get only the country of a peer from its IP
 * @param {string} peer_ip
 * @returns {Promise<{country_code: string, country_name: string}|null>} null when unknown
 */
async function getPeerCountry(peer_ip) {
    const ip = String(peer_ip || '').replace(/^::ffff:/i, '');
    if (!net.isIP(ip) || Validate.isPrivateOrLoopbackHost(ip)) return null;
    return getCountry(await getPeerGeoLocation(ip, { timeout: 5000 }));
}

/**
 * Check if a socket is a joined peer of the given room.
 * Room broadcasts (message, caption, peerStatus, fileInfo, videoPlayer, ...)
 * must be authorized against the server-controlled socket.id so a socket that
 * never joined the room cannot inject events into it (cross-room injection).
 * @param {string} room_id
 * @param {string} socket_id server-controlled socket.id of the caller
 * @returns {boolean}
 */
function isPeerInRoom(room_id, socket_id) {
    return !!(
        room_id &&
        typeof room_id === 'string' &&
        typeof socket_id === 'string' &&
        Object.hasOwn(peers, room_id) &&
        !roomMetaKeys.has(socket_id) &&
        Object.hasOwn(peers[room_id], socket_id)
    );
}

const FORCED_EXIT_GRACE_MS = 8000;

/**
 * A kickOut/ejectAll only asks the target client to leave: a modified client can ignore it and keep its socket.
 * After a grace period (letting a regular client show its notice and leave on its own) the server drops the
 * sockets that are still members of the room, running the regular disconnect cleanup.
 * @param {string} room_id
 * @param {string[]} peer_ids socket ids to remove (the sender is never removed)
 * @param {string} sender_id socket id of the presenter performing the action
 */
function scheduleForcedDisconnect(room_id, peer_ids, sender_id) {
    for (const peer_id of peer_ids) {
        if (peer_id === sender_id || !isPeerInRoom(room_id, peer_id)) continue;
        const targetSocket = sockets[peer_id];
        // Dropping the connection is not a way to stay in the call
        if (targetSocket) targetSocket.forcedExit = true;
        const timer = setTimeout(() => {
            if (!targetSocket || !isPeerInRoom(room_id, peer_id) || sockets[peer_id] !== targetSocket) return;
            log.debug('Peer did not leave after kick out, closing its socket', { peer_id, room_id });
            targetSocket.disconnect(true);
        }, FORCED_EXIT_GRACE_MS);
        timer.unref?.();
    }
}

/**
 * Ask a peer to leave the room, and make sure it does
 * @param {string} room_id
 * @param {string} peer_id
 * @param {object} notice who removed it and why, shown to the peer
 * @param {string} [sender_id] socket id of the presenter performing the action
 */
function kickPeer(room_id, peer_id, notice, sender_id) {
    // A kicked peer cannot use its breakout ticket to get past the room lock
    revokeBreakoutTickets(sockets[peer_id]);

    sockets[peer_id]?.emit('kickOut', notice);

    // An ejected participant can't come back with the role it was given during the meeting
    if (isGrantedPresenter(room_id, peer_id)) delete presenters[room_id][peer_id];

    scheduleForcedDisconnect(room_id, [peer_id], sender_id);
}

/**
 * Check that the caller and the target peer are both joined peers of the same room.
 * Used to authorize 1:1 relays so a socket cannot reach peers of other rooms
 * (or peers it shares no room with) by guessing/learning their socket id.
 * @param {object} socket caller socket
 * @param {string} target_id client-supplied target peer id
 * @param {string} [room_id] client-supplied room id; when omitted any room joined by the caller is considered
 * @returns {boolean}
 */
function isPeerInSameRoom(socket, target_id, room_id) {
    if (room_id) {
        return isPeerInRoom(room_id, socket.id) && isPeerInRoom(room_id, target_id);
    }
    return Object.keys(socket.channels).some((ch) => isPeerInRoom(ch, socket.id) && isPeerInRoom(ch, target_id));
}

/**
 * Omit the peer_uuid from the broadcast configuration and its nested data object if present.
 * @param {object} config broadcast configuration object
 * @returns {object} broadcast configuration object with peer_uuid omitted
 */
function omitPeerUuid(config) {
    const broadcast = { ...config };
    delete broadcast.peer_uuid;

    if (broadcast.data && typeof broadcast.data === 'object' && !Array.isArray(broadcast.data)) {
        broadcast.data = { ...broadcast.data };
        delete broadcast.data.peer_uuid;
    }

    return broadcast;
}

/**
 * Check if peer is Presenter
 * @param {string} room_id
 * @param {string} peer_id
 * @param {string} peer_name
 * @param {string} peer_uuid
 * @returns boolean
 */
function isPeerPresenter(room_id, peer_id, peer_name, peer_uuid) {
    try {
        // peer_id MUST be the server-controlled socket.id of the caller.
        // Never trust a client-supplied peer_id, peer_name, or peer_uuid for
        // authorization decisions: look up the stored presenter entry by
        // socket.id and require both peer_name and peer_uuid to match what
        // was recorded at join time.
        const roomPresentersMap = presenters[room_id];
        const stored = roomPresentersMap && roomPresentersMap[peer_id];

        if (!stored) {
            log.debug('[' + peer_id + '] isPeerPresenter - no stored presenter entry for caller', {
                peer_name: peer_name,
            });
            return false;
        }

        const isPresenter =
            typeof stored === 'object' &&
            stored.is_presenter === true &&
            stored.peer_name === Validate.sanitizePeerName(peer_name) &&
            stored.peer_uuid === peer_uuid;

        log.debug('[' + peer_id + '] isPeerPresenter', { stored, isPresenter });

        return isPresenter;
    } catch (err) {
        log.error('isPeerPresenter', err);
        return false;
    }
}

/**
 * Check if peer is present in the host users
 * @param {string} username
 * @param {string} password
 * @returns Boolean true/false
 */
function isAuthPeer(username, password) {
    return !!getAuthPeer(username, password);
}

/**
 * Get the HOST_USERS entry matching the credentials
 * @param {string} username
 * @param {string} password
 * @returns {object|null} user { username, password, displayname, allowed_rooms } or null
 */
function getAuthPeer(username, password) {
    if (!Array.isArray(hostCfg.users)) return null;
    return hostCfg.users.find((user) => user && user.username === username && user.password === password) || null;
}

/**
 * @param {object} token API token request { username, password, presenter, expire, permissions }
 * @returns {object} { error } when its permissions are not valid
 */
function parseTokenPermissions(token) {
    return token?.permissions === undefined ? {} : parseGuestPermissions(token.permissions);
}

/**
 * Check if valid JWT token
 * @param {string} token
 * @returns boolean
 */
async function isValidToken(token) {
    return new Promise((resolve, reject) => {
        jwt.verify(token, jwtKeys.sign, JWT_VERIFY_OPTIONS, (err, decoded) => {
            if (err) {
                // Token is invalid
                resolve(false);
            } else {
                // Token is valid
                resolve(true);
            }
        });
    });
}

/**
 * Encode JWT token payload
 * @param {object} token
 * @returns
 */
function encodeToken(token) {
    if (!token) return '';

    const { username = 'username', password = 'password', presenter = false, expire } = token;

    const expireValue = expire || jwtCfg.JWT_EXP;

    // Constructing payload
    const payload = {
        username: String(username),
        password: String(password),
        presenter: String(presenter),
    };

    // Encrypt payload (AES-256-GCM)
    const payloadString = JSON.stringify(payload);
    const encryptedPayload = encryptPayload(payloadString, jwtKeys.encrypt);

    // Constructing JWT token
    const jwtToken = jwt.sign({ data: encryptedPayload }, jwtKeys.sign, { expiresIn: expireValue });

    return jwtToken;
}

/**
 * Decode JWT Payload data
 * @param {object} jwtToken
 * @returns mixed
 */
function decodeToken(jwtToken) {
    if (!jwtToken) return null;

    // Verify and decode the JWT token
    const decodedToken = jwt.verify(jwtToken, jwtKeys.sign, JWT_VERIFY_OPTIONS);
    if (!decodedToken || !decodedToken.data) {
        throw new Error('Invalid token');
    }

    // Decrypt the payload (AES-256-GCM)
    const decryptedPayload = decryptPayload(decodedToken.data, jwtKeys.encrypt);

    // Parse the decrypted payload as JSON
    const payload = JSON.parse(decryptedPayload);

    return payload;
}

/**
 * Get All connected peers count grouped by roomId
 * @return {object} array
 */
function getActiveRooms() {
    const roomPeersArray = [];
    // Iterate through each room
    for (const roomId in peers) {
        if (Object.hasOwn(peers, roomId)) {
            // Get the count of peers in the current room
            const peersCount = getPeerCount(roomId);
            roomPeersArray.push({
                roomId: roomId,
                peersCount: peersCount,
            });
        }
    }
    return roomPeersArray;
}

/**
 * Check if Allowed Room Access
 * @param {string} logMessage
 * @param {object} req
 * @param {object} hostCfg
 * @param {object} peers
 * @param {string} roomId
 * @returns boolean true/false
 */
function isAllowedRoomAccess(logMessage, req, hostCfg, peers, roomId) {
    const OIDCUserAuthenticated = OIDC.enabled && req.oidc.isAuthenticated();
    const OIDCAllowRoomCreationForAuthUsers = OIDC.allowRoomCreationForAuthUsers;
    const hostUserAuthenticated = hostCfg.protected && hostCfg.authenticated;
    const roomExist = roomId in peers;
    const roomCount = Object.keys(peers).length;

    const allowRoomAccess =
        (!hostCfg.protected && !OIDC.enabled) || // No host protection and OIDC mode enabled (default)
        (OIDCUserAuthenticated && roomExist) || // User authenticated via OIDC and room Exist
        (hostUserAuthenticated && roomExist) || // User authenticated via Login and room Exist
        (hostUserAuthenticated && !OIDC.enabled) || // User authenticated via Login creates a room while others are active
        ((OIDCUserAuthenticated || hostUserAuthenticated) && roomCount === 0) || // User authenticated joins the first room
        (OIDCUserAuthenticated && OIDCAllowRoomCreationForAuthUsers) || // Allow room creation if authenticated via OIDC
        RoomBreakouts.isSessionRoom(roomId) || // Main or breakout room of an open session (join checks the ticket)
        roomExist; // User Or Guest join an existing Room

    log.debug(logMessage, {
        OIDCUserAuthenticated: OIDCUserAuthenticated,
        hostUserAuthenticated: hostUserAuthenticated,
        roomExist: roomExist,
        roomCount: roomCount,
        extraInfo: {
            roomId: roomId,
            OIDCUserEnabled: OIDC.enabled,
            hostProtected: hostCfg.protected,
            hostAuthenticated: hostCfg.authenticated,
            OIDCAllowRoomCreationForAuthUsers,
        },
        allowRoomAccess: allowRoomAccess,
    });

    return allowRoomAccess;
}

/**
 * Text of a client supplied name and version (os, browser), ignoring anything that is not plain text
 * @param {string} name
 * @param {string} version
 * @returns {string}
 */
function joinInfoText(name, version) {
    const [safeName, safeVersion] = [name, version].map((value) =>
        ['string', 'number'].includes(typeof value) ? String(value).slice(0, 100) : ''
    );
    return safeName ? `${safeName} ${safeVersion}`.trim() : '';
}

/**
 * Get ip
 * Honours the X-Forwarded-For header only when Express has been configured
 * with a `trust proxy` setting that matches the deployment topology. Reading
 * the header directly from req.headers would let any client spoof its source
 * address and bypass security controls such as the IP allow-list.
 * @param {object} req
 * @returns string ip
 */
function getIP(req) {
    return req.ip || req.socket?.remoteAddress;
}

/**
 * Get IP from socket
 * Same rationale as getIP(): rely on the address that the underlying
 * transport observed and only trust X-Forwarded-For when explicitly enabled
 * via the trust proxy configuration.
 * @param {object} socket
 * @returns string
 */
function getSocketIP(socket) {
    return getForwardedIp(socket.handshake.headers, trustProxy) || socket.handshake.address;
}

/**
 * Get IP from a raw HTTP request (e.g. the Engine.IO handshake)
 * Resolves the address exactly like getSocketIP() does for an established socket.
 * @param {object} req http.IncomingMessage
 * @returns string
 */
function getRequestIP(req) {
    return getForwardedIp(req.headers, trustProxy) || req.socket?.remoteAddress;
}

/**
 * Check if ip is in the IP_WHITELIST_ALLOWED list
 * IPv4-mapped IPv6 addresses (::ffff:1.2.3.4) also match their plain IPv4 entry.
 * @param {string} ip
 * @returns boolean
 */
function isIPWhitelisted(ip) {
    if (!ip) return false;
    const allowed = Array.isArray(ipWhitelist.allowed) ? ipWhitelist.allowed : [];
    return allowed.includes(ip) || allowed.includes(ip.replace(/^::ffff:/i, ''));
}

// Global flag: true while at least one host is logged in (several hosts can run meetings in parallel)
function updateHostAuthenticatedFlag() {
    hostCfg.authenticated = !hostCfg.protected || Object.keys(authHost.getAuthorizedIPs()).length > 0;
}

function isHostRequesterAuthenticated(req) {
    if (!hostCfg.protected) return false;
    const ip = getIP(req);
    return Boolean(ip && allowedIP(ip));
}

// Room access must depend on this requester's host login, not on another host's active session
function getRequesterHostCfg(req) {
    return hostCfg.protected ? { ...hostCfg, authenticated: isHostRequesterAuthenticated(req) } : hostCfg;
}

/**
 * Check if auth ip
 * @param {string} ip
 * @returns boolean
 */
function allowedIP(ip) {
    const authorizedIPs = authHost.getAuthorizedIPs();
    const authorizedIP = authHost.isAuthorizedIP(ip);
    log.info('Allowed IPs', { ip: ip, authorizedIP: authorizedIP, authorizedIPs: authorizedIPs });
    return authHost != null && authorizedIP;
}

/**
 * Remove hosts auth ip on socket disconnect
 * @param {object} socket
 */
function removeIP(socket) {
    if (hostCfg.protected) {
        const ip = getSocketIP(socket);
        log.debug('[removeIP] - Host protected check ip', { ip: ip });
        if (ip && allowedIP(ip)) {
            authHost.deleteIP(ip);
            updateHostAuthenticatedFlag();
            log.info('[removeIP] - Remove IP from auth', {
                ip: ip,
                authorizedIps: authHost.getAuthorizedIPs(),
            });
        }
    }
}

/**
 * Graceful shutdown: notify clients the server is restarting so they auto-reconnect and rejoin
 */
let isShuttingDown = false;
let shutdownStartedAt = 0;
const SHUTDOWN_NOTIFY_DELAY_MS = 1000;
const SHUTDOWN_FORCE_EXIT_MS = 10000;
// `npm start` + Ctrl+C delivers SIGINT twice (from the terminal and forwarded by npm) within a few ms
const SHUTDOWN_DUPLICATE_SIGNAL_WINDOW_MS = 2000;

async function gracefulShutdown(signal) {
    if (isShuttingDown) {
        if (Date.now() - shutdownStartedAt < SHUTDOWN_DUPLICATE_SIGNAL_WINDOW_MS) {
            log.debug(`${signal} received again during shutdown, ignoring duplicate signal`);
            return;
        }
        log.warn(`${signal} received again, forcing exit...`);
        process.exit(1);
    }

    isShuttingDown = true;
    shutdownStartedAt = Date.now();
    log.info(`${signal} received, starting graceful shutdown...`);

    setTimeout(() => {
        log.warn('Graceful shutdown timed out, forcing exit...');
        process.exit(1);
    }, SHUTDOWN_FORCE_EXIT_MS).unref();

    try {
        // 1. Notify all connected clients the server is restarting,
        // then give the message time to flush before tearing anything down.
        // The client shows its own branded and translated text (an optional { message } overrides it)
        log.debug('Notifying clients about server shutdown...');
        io.emit('serverShutdown');
        await new Promise((resolve) => setTimeout(resolve, SHUTDOWN_NOTIFY_DELAY_MS));

        // 2. Cleanup HTML injector
        htmlInjector.cleanup();

        // 3. Close Socket.IO server (and the underlying HTTP server). Do NOT use socket.disconnect(true):
        // it sends an "io server disconnect" packet, which stops clients from auto-reconnecting.
        // io.close() only drops the transports, so clients reconnect and rejoin once the server is back.
        log.debug('Closing Socket.IO and HTTP server...');
        await io.close();

        log.info('Graceful shutdown completed');
        process.exit(0);
    } catch (err) {
        log.error('Error during graceful shutdown', err.message);
        process.exit(1);
    }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
