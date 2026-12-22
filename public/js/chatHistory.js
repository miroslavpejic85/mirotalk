'use strict';

/**
 * Copy of the chat kept in this browser tab, to show it again after a page reload.
 * It is bound to the running call (server-side call id), and the browser deletes it when the tab is closed.
 * Reloading while alone ends the call on the server: a page reload brings the chat back also in that case.
 */
class ChatHistory {
    static PREFIX = 'CHAT_HISTORY:';
    static MAX_MESSAGES = 200;

    constructor(roomId, peerName, callId) {
        this.roomId = roomId;
        this.key = ChatHistory.getKey(roomId, peerName);
        this.callId = callId;
    }

    static getKey(roomId, peerName) {
        return ChatHistory.PREFIX + JSON.stringify([roomId, peerName]);
    }

    static isPageReload() {
        return performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
    }

    static remove(key) {
        try {
            sessionStorage.removeItem(key);
        } catch (err) {
            console.warn('Chat history not available', err);
        }
    }

    load() {
        try {
            const history = JSON.parse(sessionStorage.getItem(this.key));
            if (!history) return [];
            const isSameCall = !!this.callId && history.callId === this.callId;
            if ((isSameCall || ChatHistory.isPageReload()) && Array.isArray(history.messages)) {
                return history.messages.filter((m) => typeof m?.msg === 'string' && Number.isFinite(m.ts));
            }
            ChatHistory.remove(this.key); // Another call in the same room
        } catch (err) {
            console.warn('Chat history not available', err);
        }
        return [];
    }

    save(messages) {
        let recent = messages.slice(-ChatHistory.MAX_MESSAGES);
        while (recent.length) {
            try {
                sessionStorage.setItem(this.key, JSON.stringify({ callId: this.callId, messages: recent }));
                return;
            } catch (err) {
                // Storage full: keep the newest half
                recent = recent.slice(Math.ceil(recent.length / 2));
            }
        }
        ChatHistory.remove(this.key);
    }

    // My name changed in the room: keep finding the chat after a reload
    rename(peerName, messages) {
        ChatHistory.remove(this.key);
        this.key = ChatHistory.getKey(this.roomId, peerName);
        this.save(messages);
    }
}
