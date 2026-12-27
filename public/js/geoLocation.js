'use strict';

/**
 * NotificationService
 * Handles all user notifications and popups related to geolocation actions.
 * @class
 */
class NotificationService {
    /**
     * @param {Object} options
     * @param {Object} options.Swal - SweetAlert2 instance.
     * @param {string} options.swBg - Background color for Swal.
     * @param {Object} options.images - Images object containing geoLocation image.
     * @param {Function} options.playSound - Function to play notification sounds.
     */
    constructor({ Swal, swBg, images, playSound }) {
        this.Swal = Swal;
        this.swalBackground = swBg;
        this.image = images.geoLocation;
        this.playSound = playSound;
    }

    /**
     * Show a progress popup with a timer.
     * @param {string} title
     * @param {string} message
     * @param {number} timeout - Duration in ms.
     * @param {string} [icon='success']
     */
    showProgress(title, message, timeout, icon = 'success') {
        this.Swal.fire({
            allowOutsideClick: false,
            background: this.swalBackground,
            icon,
            title,
            html: message,
            timer: timeout,
            timerProgressBar: true,
            didOpen: () => {
                this.Swal.showLoading();
            },
        });
    }

    /**
     * Show a confirmation popup asking the user to share their location.
     * @param {string} from_peer_name - Name of the peer requesting location.
     * @returns {Promise<Object>} Swal result promise.
     */
    showConfirmLocation(from_peer_name) {
        this.playSound('notify');
        return this.Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: this.swalBackground,
            imageUrl: this.image,
            position: 'center',
            title: 'Geo Location',
            html: `Would you like to share your location to ${from_peer_name}?`,
            showDenyButton: true,
            confirmButtonText: `Yes`,
            denyButtonText: `No`,
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
    }

    /**
     * Popup body: a message, with a note below. Names are set as text, never as HTML.
     * @param {string} message - Already translated message.
     * @param {string} note - Note, translated when the popup opens.
     * @returns {HTMLElement}
     */
    countryBody(message, note) {
        const body = document.createElement('div');
        const text = document.createElement('div');
        text.className = 'notranslate';
        text.textContent = message;
        const hint = document.createElement('p');
        hint.className = 'popup-country-note';
        hint.textContent = note;
        body.append(text, hint);
        return body;
    }

    /**
     * Show a confirmation popup asking the user to share only their country.
     * @param {string} from_peer_name - Name of the peer requesting it.
     * @returns {Promise<Object>} Swal result promise.
     */
    showConfirmCountry(from_peer_name) {
        const question =
            window.i18n?.t('Would you like to share your country with {name}?', 'dialogs') ||
            'Would you like to share your country with {name}?';
        this.playSound('notify');
        return this.Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: this.swalBackground,
            imageUrl: this.image,
            position: 'center',
            title: 'Country',
            html: this.countryBody(
                question.replace('{name}', () => from_peer_name),
                'Only your country is shared, not your exact position.'
            ),
            showDenyButton: true,
            confirmButtonText: 'Share country',
            denyButtonText: "Don't share",
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
    }

    /**
     * Show the country shared by a peer.
     * @param {string} peer_name
     * @param {string} country - Flag and name.
     * @returns {Promise<Object>} Swal result promise.
     */
    showCountry(peer_name, country) {
        this.playSound('notify');
        return this.Swal.fire({
            background: this.swalBackground,
            imageUrl: this.image,
            position: 'center',
            title: 'Country',
            html: this.countryBody(
                `${peer_name}: ${country}`,
                'Based on the IP address: a VPN or proxy can change it.'
            ),
            confirmButtonText: 'OK',
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
    }

    /**
     * Show a popup asking the user if they want to open a peer's geolocation.
     * @param {string} peer_name - Name of the peer whose location is shared.
     * @returns {Promise<Object>} Swal result promise.
     */
    showOpenLocation(peer_name) {
        this.playSound('notify');
        return this.Swal.fire({
            allowOutsideClick: false,
            allowEscapeKey: false,
            background: this.swalBackground,
            imageUrl: this.image,
            position: 'center',
            title: 'Geo Location',
            html: `Would you like to open ${peer_name} geolocation?`,
            showDenyButton: true,
            confirmButtonText: `Yes`,
            denyButtonText: `No`,
            showClass: { popup: 'animate__animated animate__fadeInDown' },
            hideClass: { popup: 'animate__animated animate__fadeOutUp' },
        });
    }
}

/**
 * GeoService
 * Static utility for accessing browser geolocation.
 * @class
 */
class GeoService {
    /**
     * Get the current position using the browser's geolocation API.
     * @param {Function} success - Success callback.
     * @param {Function} error - Error callback.
     * @param {PositionOptions} [options] - Geolocation options.
     */
    static getCurrentPosition(success, error, options = {}) {
        if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(success, error, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0,
                ...options,
            });
        } else {
            error({ code: 'NOT_SUPPORTED' });
        }
    }
}

/**
 * PeerGeoLocation
 * Handles all peer-to-peer geolocation request/response logic.
 * @class
 */
class PeerGeoLocation {
    /**
     * @param {Object} options
     * @param {string} options.room_id - Room identifier.
     * @param {string} options.peer_name - Local peer name.
     * @param {string} options.peer_id - Local peer ID.
     * @param {string} options.peer_uuid - Local peer UUID.
     * @param {Function} options.sendToServer - Function to send data to the server.
     * @param {Function} options.msgPopup - Function to show message popups.
     * @param {NotificationService} options.notificationService - Notification service instance.
     * @param {GeoService} options.geoService - Geolocation service instance.
     * @param {Function} options.openURL - Function to open URLs.
     * @param {Function} [options.getMode] - Returns the server mode: 'precise' or 'country'.
     */
    constructor({
        room_id,
        peer_name,
        peer_id,
        peer_uuid,
        sendToServer,
        msgPopup,
        notificationService,
        geoService,
        openURL,
        getMode = () => 'precise',
    }) {
        this.room_id = room_id;
        this.peer_name = peer_name;
        this.peer_id = peer_id;
        this.peer_uuid = peer_uuid;
        this.sendToServer = sendToServer;
        this.msgPopup = msgPopup;
        this.notificationService = notificationService;
        this.geoService = geoService;
        this.openURL = openURL;
        this.getMode = getMode;
        this._geoResponded = {}; // Guard for each request
    }

    /**
     * Generate a unique request key for each geo request.
     * @param {string} requester_peer_id
     * @returns {string}
     */
    _makeRequestKey(requester_peer_id) {
        // You can use timestamp or a random string for uniqueness
        return `${requester_peer_id}:${Date.now()}:${Math.random().toString(36).substr(2, 6)}`;
    }

    /**
     * The server shares only the country of the participants (GEO_LOCATION_MODE=country).
     * @returns {boolean}
     */
    isCountryOnly() {
        return this.getMode() === 'country';
    }

    /**
     * Show a progress popup for peer actions.
     * @param {string} title
     * @param {string} message
     * @param {number} timeout
     * @param {string} [action='na']
     */
    peerActionProgress(title, message, timeout, action = 'na') {
        const icon = action === 'eject' ? 'warning' : 'success';
        this.notificationService.showProgress(title, message, timeout, icon);
    }

    /**
     * Send a geolocation request to a peer.
     * @param {string} to_peer_id - The peer to request location from.
     */
    askPeerGeoLocation(to_peer_id) {
        this.sendToServer('cmd', {
            action: 'geoLocation',
            send_to_all: false,
            data: {
                room_id: this.room_id,
                peer_name: this.peer_name,
                peer_id: this.peer_id,
                peer_uuid: this.peer_uuid,
                to_peer_id: to_peer_id,
                request_id: this._makeRequestKey(this.peer_id), // Add unique request id
            },
        });
        this.peerActionProgress(
            'Geolocation',
            'Geolocation requested. Please wait for confirmation...',
            6000,
            'geolocation'
        );
    }

    /**
     * Send a geolocation response (OK or KO) to the requester.
     * @param {string} requester_peer_id - The peer who requested location.
     * @param {string} action - 'geoLocationOK' or 'geoLocationKO'.
     * @param {Object|null} geoLocation - Geolocation data or null.
     * @param {string|boolean} [error=false] - Error message or false.
     * @param {string} [request_id] - Unique request id.
     */
    sendPeerGeoLocation(requester_peer_id, action, geoLocation = null, error = false, request_id = null) {
        this.sendToServer('cmd', {
            action: action,
            send_to_all: false,
            data: {
                room_id: this.room_id,
                peer_name: this.peer_name,
                peer_id: this.peer_id,
                peer_uuid: this.peer_uuid,
                to_peer_id: requester_peer_id,
                geoLocation,
                request_id,
            },
            error,
        });
    }

    /**
     * Prompt the user to confirm sharing their location.
     * @param {Object} data - Data from the geoLocation request.
     */
    confirmPeerGeoLocation(data) {
        const request_id = data.request_id || this._makeRequestKey(data.peer_id);
        if (this._geoResponded[request_id]) return;
        this._geoResponded[request_id] = false;
        const isCountryOnly = this.isCountryOnly();
        const confirm = isCountryOnly
            ? this.notificationService.showConfirmCountry(data.peer_name)
            : this.notificationService.showConfirmLocation(data.peer_name);
        confirm.then((result) => {
            if (result.isConfirmed && isCountryOnly) {
                this.sharePeerCountry(data.peer_id, request_id);
            } else if (result.isConfirmed) {
                this.getPeerGeoLocation(data.peer_id, request_id);
            } else {
                this.denyPeerGeoLocation(data.peer_id, request_id);
            }
        });
    }

    /**
     * Agree to share the country: the server looks it up, the browser position is never read.
     * @param {string} requester_peer_id - The peer who requested it.
     * @param {string} request_id - Unique request id.
     */
    sharePeerCountry(requester_peer_id, request_id) {
        if (this._geoResponded[request_id]) return;
        this._geoResponded[request_id] = true;
        setTimeout(() => {
            delete this._geoResponded[request_id];
        }, 60000); // Cleanup after 1 min
        this.sendPeerGeoLocation(requester_peer_id, 'geoLocationOK', null, false, request_id);
    }

    /**
     * Format a country as flag and name, in the UI language when possible.
     * @param {{country_code: string, country_name: string}} country
     * @returns {string}
     */
    formatCountry({ country_code, country_name }) {
        const flag = String.fromCodePoint(...[...country_code].map((char) => 0x1f1a5 + char.charCodeAt(0)));
        let name = country_name;
        try {
            const lang = window.i18n?.getLang?.() || navigator.language;
            name = new Intl.DisplayNames([lang], { type: 'region' }).of(country_code);
        } catch (error) {
            console.warn('Country name not localized', error.message);
        }
        return `${flag} ${name || country_code}`;
    }

    /**
     * Show the country received from a peer.
     * @param {Object} data
     */
    handlePeerCountry({ peer_name, geoLocation }) {
        if (!geoLocation?.country_code) {
            const message =
                window.i18n?.t('{name}: country not available', 'toasts') || '{name}: country not available';
            this.msgPopup(
                'warning',
                message.replace('{name}', () => peer_name),
                'top-end',
                5000
            );
            return;
        }
        this.notificationService.showCountry(peer_name, this.formatCountry(geoLocation));
    }

    /**
     * Request the user's geolocation and send the result.
     * @param {string} requester_peer_id - The peer who requested location.
     * @param {string} request_id - Unique request id.
     */
    getPeerGeoLocation(requester_peer_id, request_id) {
        this.geoService.getCurrentPosition(
            (position) => this.handleGeoLocationSuccess(requester_peer_id, position, request_id),
            (error) => this.handleGeoLocationError(requester_peer_id, error, request_id)
        );
    }

    /**
     * Handle successful geolocation retrieval.
     * @param {string} requester_peer_id
     * @param {Object} position
     * @param {string} request_id
     */
    handleGeoLocationSuccess(requester_peer_id, position, request_id) {
        if (this._geoResponded[request_id]) return;
        this._geoResponded[request_id] = true;
        setTimeout(() => {
            delete this._geoResponded[request_id];
        }, 60000); // Cleanup after 1 min
        const geoLocation = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
        };
        this.sendPeerGeoLocation(requester_peer_id, 'geoLocationOK', geoLocation, false, request_id);
    }

    /**
     * Handle geolocation errors.
     * @param {string} requester_peer_id
     * @param {Object} error
     * @param {string} request_id
     */
    handleGeoLocationError(requester_peer_id, error, request_id) {
        // Enhanced error logging for debugging
        console.error('GeoLocation Error:', error, JSON.stringify(error, Object.getOwnPropertyNames(error)));
        if (this._geoResponded[request_id]) return;
        this._geoResponded[request_id] = true;
        setTimeout(() => {
            delete this._geoResponded[request_id];
        }, 60000); // Cleanup after 1 min
        let geoError;
        switch (error.code) {
            case error.PERMISSION_DENIED:
                geoError = 'User denied the request for Geolocation';
                break;
            case error.POSITION_UNAVAILABLE:
                geoError = 'Location information is unavailable';
                break;
            case error.TIMEOUT:
                geoError = 'The request to get user location timed out';
                break;
            case error.UNKNOWN_ERROR:
                geoError = 'An unknown error occurred while retrieving your location';
                break;
            case 'NOT_SUPPORTED':
                geoError = 'Geolocation is not supported by this browser';
                break;
            default:
                geoError =
                    'Unable to retrieve your location. Please ensure location services are enabled in your device and browser settings, and try again';
                break;
        }
        // Add suggestion for unknown errors
        if (
            error.code === error.UNKNOWN_ERROR ||
            error.code === undefined ||
            geoError.startsWith('Unable to retrieve')
        ) {
            geoError +=
                ' If the problem persists, check your device and browser location permissions, and ensure you have a clear view of the sky (for GPS)';
        }
        this.sendPeerGeoLocation(requester_peer_id, 'geoLocationKO', null, geoError, request_id);
        this.msgPopup('warning', geoError, 'top-end', 8000);
    }

    /**
     * Send a denial response for geolocation sharing.
     * @param {string} requester_peer_id
     * @param {string} request_id
     */
    denyPeerGeoLocation(requester_peer_id, request_id) {
        if (this._geoResponded[request_id]) return;
        this._geoResponded[request_id] = true;
        setTimeout(() => {
            delete this._geoResponded[request_id];
        }, 60000); // Cleanup after 1 min
        this.sendPeerGeoLocation(
            requester_peer_id,
            'geoLocationKO',
            null,
            `${this.peer_name}: Has declined permission for geolocation`,
            request_id
        );
    }

    /**
     * Handle receiving a peer's geolocation response.
     * @param {Object} config - The command config received from the server.
     */
    handleGeoPeerLocation(config) {
        if (config.error) {
            this.msgPopup('warning', config.error, 'top-end', 5000);
            return;
        }
        if (config.data && this.isCountryOnly()) {
            this.handlePeerCountry(config.data);
            return;
        }
        if (!config.data || !config.data.geoLocation) {
            this.msgPopup('warning', 'Geolocation data is not available', 'top-end', 5000);
            return;
        }
        const geoLocation = config.data.geoLocation;
        this.notificationService.showOpenLocation(config.data.peer_name).then((result) => {
            if (result.isConfirmed) {
                this.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${geoLocation.latitude},${geoLocation.longitude}`,
                    true
                );
            }
        });
    }
}
