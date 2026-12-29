'use strict';

const { JSDOM } = require('jsdom');
const DOMPurify = require('dompurify');
const he = require('he');
const { parse, defaultTreeAdapter } = require('parse5');

// Initialize DOMPurify with jsdom
const window = new JSDOM('').window;
const purify = DOMPurify(window);

const Logger = require('./logs');
const log = new Logger('Xss');

// Configure DOMPurify
purify.setConfig({
    ALLOWED_TAGS: ['a', 'img', 'div', 'span', 'svg', 'g', 'p'], // Allow specific tags
    ALLOWED_ATTR: ['href', 'src', 'title', 'id', 'class', 'target', 'width', 'height'], // Allow specific attributes
    ALLOWED_URI_REGEXP: /^(?!\s*(?:data|javascript|vbscript|file|view-source)\s*:)/i, // Disallow dangerous URIs (case-insensitive, ignores leading whitespace)
});

// Clean problematic attributes
function cleanAttributes(node) {
    if (node.nodeType === window.Node.ELEMENT_NODE) {
        // Remove dangerous attributes
        const dangerousAttributes = ['onerror', 'onclick', 'onload', 'onmouseover', 'onfocus', 'onchange', 'oninput'];
        dangerousAttributes.forEach((attr) => {
            if (node.hasAttribute(attr)) {
                node.removeAttribute(attr);
            }
        });

        // Handle special cases for 'data:' URIs
        const src = node.getAttribute('src');
        if (src && src.startsWith('data:')) {
            node.removeAttribute('src');
        }

        // Remove unsafe 'style' attributes
        if (node.hasAttribute('style')) {
            const style = node.getAttribute('style');
            if (style.includes('javascript:') || style.includes('data:')) {
                node.removeAttribute('style');
            }
        }

        // Remove 'title' attribute if it contains dangerous content
        if (node.hasAttribute('title')) {
            const title = node.getAttribute('title');
            if (title.includes('javascript:') || title.includes('data:') || title.includes('onerror')) {
                node.removeAttribute('title');
            }
        }
    }
}

// Hook to clean specific attributes that can cause XSS
purify.addHook('beforeSanitizeAttributes', cleanAttributes);

// The time to parse and sanitize HTML explodes with nested tags or many attributes, freezing the server for everyone:
// limits far above any real message. Counted by the parser jsdom uses, so both see the same elements
const MAX_DEPTH = 100; // of the tags in a string, and of the arrays and objects holding it
const MAX_WORK = 100000; // for all the strings of a checkXSS call: every node costs its depth, plus NODE_WORK
const NODE_WORK = 10;
const MAX_TAG_ATTRIBUTES = 100;

class TooComplexError extends Error {}

function assertSimpleHtml(html, budget) {
    let depth = 0;
    const addWork = (nodes = 1) => {
        budget.work += nodes * NODE_WORK + depth;
        if (budget.work > MAX_WORK) throw new TooComplexError('too many HTML nodes');
    };
    parse(html, {
        treeAdapter: {
            ...defaultTreeAdapter,
            createElement(tagName, namespace, attrs) {
                if (attrs.length > MAX_TAG_ATTRIBUTES) throw new TooComplexError('too many HTML attributes');
                addWork(1 + attrs.length);
                return defaultTreeAdapter.createElement(tagName, namespace, attrs);
            },
            createCommentNode(data) {
                addWork();
                return defaultTreeAdapter.createCommentNode(data);
            },
            // Badly nested tags: the parser moves the elements
            detachNode(node) {
                addWork();
                defaultTreeAdapter.detachNode(node);
            },
            onItemPush() {
                if (++depth > MAX_DEPTH) throw new TooComplexError('HTML nested too deeply');
            },
            onItemPop() {
                depth--;
            },
        },
        scriptingEnabled: false,
    });
}

function sanitizeHtml(purifier, html, budget) {
    if (!html.includes('<')) return purifier.sanitize(html);
    if (budget.work > MAX_WORK) return '';
    try {
        assertSimpleHtml(html, budget);
    } catch (error) {
        if (!(error instanceof TooComplexError)) throw error;
        if (!budget.isLogged) log.warn('Text dropped', { reason: error.message, length: html.length });
        budget.isLogged = true;
        return '';
    }
    return purifier.sanitize(html);
}

// Main function to check and sanitize data
const checkXSS = (dataObject) => {
    try {
        return sanitizeData(dataObject, { work: 0, depth: 0 });
    } catch (error) {
        log.error('Sanitization error:', error);
        // Never the original data: it is not sanitized
        if (typeof dataObject === 'string') return '';
        return Array.isArray(dataObject) ? [] : {};
    }
};

function needsDecoding(str) {
    const urlEncodedPattern = /%[0-9A-Fa-f]{2}/g;
    return urlEncodedPattern.test(str);
}

function safeDecodeURIComponent(str) {
    try {
        return decodeURIComponent(str);
    } catch (e) {
        log.error('Malformed URI component detected:', str);
        return str; // Return original string if decoding fails
    }
}

function sanitizeData(data, budget) {
    if (typeof data === 'string') {
        // Decode HTML entities and URL encoded content
        const decodedData = needsDecoding(data) ? he.decode(safeDecodeURIComponent(data)) : he.decode(data);
        return sanitizeHtml(purify, decodedData, budget);
    }

    if (data && typeof data === 'object') {
        if (++budget.depth > MAX_DEPTH) throw new TooComplexError('data nested too deeply');
        const sanitized = Array.isArray(data)
            ? data.map((item) => sanitizeData(item, budget))
            : sanitizeObject(data, budget);
        budget.depth--;
        return sanitized;
    }

    return data; // For numbers, booleans, null, undefined
}

// Sanitize object properties
function sanitizeObject(obj, budget) {
    return Object.keys(obj).reduce((acc, key) => {
        acc[key] = sanitizeData(obj[key], budget);
        return acc;
    }, {});
}

module.exports = checkXSS;
