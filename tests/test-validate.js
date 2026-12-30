'use strict';

// npx mocha test-Validator.js

require('should');

const checkValidator = require('../app/src/validate');

describe('test-Validator', () => {
    describe('0. Validate passwords', () => {
        it('should accept non-empty passwords up to 36 characters', () => {
            checkValidator.isValidPassword('password').should.be.true();
            checkValidator.isValidPassword('550e8400-e29b-41d4-a716-446655440000').should.be.true();
        });

        it('should reject empty, oversized, and non-string passwords', () => {
            checkValidator.isValidPassword('').should.be.false();
            checkValidator.isValidPassword('a'.repeat(37)).should.be.false();
            checkValidator.isValidPassword(null).should.be.false();
            checkValidator.isValidPassword(123).should.be.false();
        });
    });

    describe('1. Handling invalid room name', () => {
        it('should return false for non-string inputs', () => {
            checkValidator.isValidRoomName(123).should.be.false();
            checkValidator.isValidRoomName({}).should.be.false();
            checkValidator.isValidRoomName([]).should.be.false();
            checkValidator.isValidRoomName(null).should.be.false();
            checkValidator.isValidRoomName(undefined).should.be.false();
        });

        it('should return false for xss injection inputs', () => {
            checkValidator.isValidRoomName('<script>alert("xss")</script>').should.be.false();
        });

        it('should return false for names that reach the object prototype', () => {
            checkValidator.isValidRoomName('__proto__').should.be.false();
            checkValidator.isValidRoomName('constructor').should.be.false();
            checkValidator.isValidRoomName('prototype').should.be.false();
        });

        it('should return true for valid room name', () => {
            checkValidator.isValidRoomName('Room1').should.be.true();
            checkValidator.isValidRoomName('ConferenceRoom').should.be.true();
            checkValidator.isValidRoomName('Room_123').should.be.true();
            checkValidator.isValidRoomName('30521HungryHat').should.be.true();
            checkValidator.isValidRoomName('dbc4a9d9-6879-479a-b8fe-cedaad176b0d').should.be.true();
        });

        it('should return false for room name with path traversal', () => {
            checkValidator.isValidRoomName('../etc/passwd').should.be.false();
            checkValidator.isValidRoomName('..\\etc\\passwd').should.be.false();
            checkValidator.isValidRoomName('Room/../../etc').should.be.false();
            checkValidator.isValidRoomName('Room\\..\\..\\etc').should.be.false();
        });

        it('should return true for room names with special characters that do not imply path traversal', () => {
            checkValidator.isValidRoomName('Room_@!#$%^&*()').should.be.true();
            checkValidator.isValidRoomName('Room-Name').should.be.true();
            checkValidator.isValidRoomName('Room.Name').should.be.true();
        });
    });

    describe('2. Handle path traversal', () => {
        it('should return false for strings without path traversal', () => {
            checkValidator.hasPathTraversal('Room1').should.be.false();
            checkValidator.hasPathTraversal('Rec_Test.webm').should.be.false();
            checkValidator.hasPathTraversal('simple/path').should.be.false();
        });

        it('should return true for strings with path traversal', () => {
            checkValidator.hasPathTraversal('../etc/passwd').should.be.true();
            checkValidator.hasPathTraversal('..\\etc\\passwd').should.be.true();
            checkValidator.hasPathTraversal('Room/../../etc').should.be.true();
            checkValidator.hasPathTraversal('Room\\..\\..\\etc').should.be.true();
        });

        it('should return false for strings with ".." that do not indicate path traversal', () => {
            checkValidator.hasPathTraversal('Room..').should.be.false();
            checkValidator.hasPathTraversal('Rec..webm').should.be.false();
            checkValidator.hasPathTraversal('NoPathTraversalHere..').should.be.false();
        });

        it('should return true for complex path traversal patterns', () => {
            checkValidator.hasPathTraversal('..//').should.be.true();
            checkValidator.hasPathTraversal('..\\..\\').should.be.true();
            checkValidator.hasPathTraversal('../../').should.be.true();
            checkValidator.hasPathTraversal('.../../').should.be.true();
            checkValidator.hasPathTraversal('....//').should.be.true();
            checkValidator.hasPathTraversal('..//..//..//').should.be.true();
        });

        it('should return true for URL-encoded path traversal', () => {
            checkValidator.hasPathTraversal('%2e%2e%2fRoom').should.be.true();
            checkValidator.hasPathTraversal('%2e%2e%2f%2e%2e%2fRoom').should.be.true();
            checkValidator.hasPathTraversal('%252e%252e%252f').should.be.true();
        });

        it('should return false for valid absolute paths', () => {
            checkValidator.hasPathTraversal('/etc/passwd').should.be.false();
            checkValidator.hasPathTraversal('C:\\Windows\\System32').should.be.false();
        });

        it('should return false for non-traversal relative paths', () => {
            checkValidator.hasPathTraversal('Room/Room2').should.be.false();
            checkValidator.hasPathTraversal('C:\\SomeDir\\OtherDir').should.be.false();
        });

        it('should return false for excessively long path inputs', () => {
            const longPath = 'Room/'.repeat(1000);
            checkValidator.hasPathTraversal(longPath).should.be.false();
        });

        it('should return false for paths with Windows reserved filenames', () => {
            checkValidator.hasPathTraversal('C:\\CON\\myfile.txt').should.be.false();
            checkValidator.hasPathTraversal('C:\\NUL\\myfile.txt').should.be.false();
        });

        it('should return false for valid Windows paths with backslashes', () => {
            checkValidator.hasPathTraversal('C:\\Program Files\\MyApp').should.be.false();
            checkValidator.hasPathTraversal('C:\\SomeDir\\OtherDir\\File.txt').should.be.false();
        });
    });

    describe('3. isPrivateOrLoopbackHost', () => {
        it('should flag IPv4 loopback / private / link-local / CGNAT / multicast', () => {
            checkValidator.isPrivateOrLoopbackHost('127.0.0.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('127.255.255.254').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('0.0.0.0').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('10.0.0.5').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('172.16.0.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('172.31.255.255').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('192.168.1.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('169.254.169.254').should.be.true(); // AWS IMDS
            checkValidator.isPrivateOrLoopbackHost('100.64.0.1').should.be.true(); // CGNAT
            checkValidator.isPrivateOrLoopbackHost('224.0.0.1').should.be.true(); // multicast
            checkValidator.isPrivateOrLoopbackHost('255.255.255.255').should.be.true();
        });

        it('should not flag public IPv4', () => {
            checkValidator.isPrivateOrLoopbackHost('8.8.8.8').should.be.false();
            checkValidator.isPrivateOrLoopbackHost('1.1.1.1').should.be.false();
            checkValidator.isPrivateOrLoopbackHost('172.15.0.1').should.be.false(); // just outside 172.16/12
            checkValidator.isPrivateOrLoopbackHost('172.32.0.1').should.be.false(); // just outside 172.16/12
            checkValidator.isPrivateOrLoopbackHost('100.63.255.255').should.be.false(); // just outside CGNAT
        });

        it('should treat malformed IPv4 as unsafe', () => {
            checkValidator.isPrivateOrLoopbackHost('999.0.0.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('256.0.0.1').should.be.true();
        });

        it('should flag IPv6 loopback / link-local / ULA / multicast', () => {
            checkValidator.isPrivateOrLoopbackHost('::1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('fe80::1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('fc00::1').should.be.true(); // ULA
            checkValidator.isPrivateOrLoopbackHost('fd00::1').should.be.true(); // ULA
            checkValidator.isPrivateOrLoopbackHost('ff02::1').should.be.true(); // multicast
        });

        it('should unwrap IPv4-mapped IPv6 and re-check', () => {
            checkValidator.isPrivateOrLoopbackHost('::ffff:127.0.0.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:192.168.1.1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:8.8.8.8').should.be.false();
        });

        it('should decode IPv4-mapped IPv6 hex literals before checking their ranges', () => {
            checkValidator.isPrivateOrLoopbackHost('::ffff:7f00:1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:a9fe:a9fe').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:a00:1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:c0a8:1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:ac10:fe01').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('0:0:0:0:0:ffff:7f00:1').should.be.true();
            checkValidator.isPrivateOrLoopbackHost('::ffff:808:808').should.be.false();
        });

        it('should not flag public IPv6', () => {
            checkValidator.isPrivateOrLoopbackHost('2001:4860:4860::8888').should.be.false();
        });

        it('should not flag plain hostnames (DNS not resolved here)', () => {
            checkValidator.isPrivateOrLoopbackHost('example.com').should.be.false();
            checkValidator.isPrivateOrLoopbackHost('cdn.example.com').should.be.false();
        });
    });

    describe('4. isSafeImageSrc', () => {
        it('should reject non-strings and empty input', () => {
            checkValidator.isSafeImageSrc(null).should.be.false();
            checkValidator.isSafeImageSrc(undefined).should.be.false();
            checkValidator.isSafeImageSrc(123).should.be.false();
            checkValidator.isSafeImageSrc({}).should.be.false();
            checkValidator.isSafeImageSrc('').should.be.false();
            checkValidator.isSafeImageSrc('   ').should.be.false();
        });

        it('should accept data:image/* URIs', () => {
            checkValidator.isSafeImageSrc('data:image/png;base64,iVBORw0KGgo=').should.be.true();
            checkValidator.isSafeImageSrc('data:image/jpeg;base64,/9j/4AAQ').should.be.true();
            checkValidator.isSafeImageSrc('data:image/gif;base64,R0lGOD').should.be.true();
            checkValidator.isSafeImageSrc('data:image/webp;base64,UklGR').should.be.true();
            checkValidator.isSafeImageSrc('data:image/svg+xml;utf8,<svg/>').should.be.true();
        });

        it('should reject non-image data: URIs', () => {
            checkValidator.isSafeImageSrc('data:text/html;base64,PHNjcmlwdD4=').should.be.false();
            checkValidator.isSafeImageSrc('data:application/json,{}').should.be.false();
        });

        it('should reject dangerous schemes', () => {
            checkValidator.isSafeImageSrc('javascript:alert(1)').should.be.false();
            checkValidator.isSafeImageSrc('vbscript:msgbox(1)').should.be.false();
            checkValidator.isSafeImageSrc('file:///etc/passwd').should.be.false();
            checkValidator.isSafeImageSrc('blob:https://x/abc').should.be.false();
            checkValidator.isSafeImageSrc('gopher://example.com/').should.be.false();
            checkValidator.isSafeImageSrc('ftp://example.com/x.png').should.be.false();
            checkValidator.isSafeImageSrc('not a url at all').should.be.false();
        });

        it('should accept http(s) to public hosts', () => {
            checkValidator.isSafeImageSrc('https://cdn.example.com/logo.png').should.be.true();
            checkValidator.isSafeImageSrc('http://example.com/pub.png').should.be.true();
            checkValidator.isSafeImageSrc('https://1.1.1.1/x.png').should.be.true();
        });

        it('should reject http(s) to internal/loopback/private/link-local hosts', () => {
            checkValidator.isSafeImageSrc('http://localhost/x').should.be.false();
            checkValidator.isSafeImageSrc('http://anything.localhost/x').should.be.false();
            checkValidator.isSafeImageSrc('http://127.0.0.1:22/x').should.be.false();
            checkValidator.isSafeImageSrc('http://10.0.0.5/x').should.be.false();
            checkValidator.isSafeImageSrc('http://192.168.1.1/x').should.be.false();
            checkValidator.isSafeImageSrc('http://169.254.169.254/latest/meta-data/').should.be.false();
            checkValidator.isSafeImageSrc('http://[::1]/x').should.be.false();
            checkValidator.isSafeImageSrc('http://[fe80::1]/x').should.be.false();
            checkValidator.isSafeImageSrc('http://[::ffff:7f00:1]/x').should.be.false();
            checkValidator.isSafeImageSrc('http://[::ffff:a9fe:a9fe]/x').should.be.false();
        });
    });

    describe('5. sanitizeWbCanvasJson', () => {
        const safeImg = 'https://cdn.example.com/logo.png';
        const dataImg = 'data:image/png;base64,iVBORw0KGgo=';
        const unsafeImgs = ['http://127.0.0.1/x', 'http://10.0.0.1/x', 'file:///etc/passwd', 'javascript:alert(1)'];

        const buildCanvas = () => ({
            version: '5.3.0',
            objects: [
                ...unsafeImgs.map((src) => ({ type: 'image', src, left: 0, top: 0 })),
                { type: 'image', src: safeImg, left: 0, top: 0 },
                { type: 'image', src: dataImg, left: 0, top: 0 },
                { type: 'path', path: [['M', 0, 0]] },
                { type: 'text', text: 'hi' },
            ],
        });

        it('should be a no-op for missing / non-object input', () => {
            // these must not throw
            checkValidator.sanitizeWbCanvasJson(null);
            checkValidator.sanitizeWbCanvasJson(undefined);
            checkValidator.sanitizeWbCanvasJson({});
            checkValidator.sanitizeWbCanvasJson({ wbCanvasJson: null });
        });

        it('should strip unsafe image objects from a stringified payload and keep wire format', () => {
            const cfg = { wbCanvasJson: JSON.stringify(buildCanvas()) };
            checkValidator.sanitizeWbCanvasJson(cfg);
            (typeof cfg.wbCanvasJson).should.equal('string');
            const parsed = JSON.parse(cfg.wbCanvasJson);
            // 4 unsafe images dropped; 2 images + path + text kept => 4 objects
            parsed.objects.should.have.length(4);
            const srcs = parsed.objects.filter((o) => o.type === 'image').map((o) => o.src);
            srcs.should.containEql(safeImg);
            srcs.should.containEql(dataImg);
            srcs.should.not.containEql('http://127.0.0.1/x');
            srcs.should.not.containEql('javascript:alert(1)');
            // non-image objects survived
            parsed.objects.some((o) => o.type === 'path').should.be.true();
            parsed.objects.some((o) => o.type === 'text').should.be.true();
        });

        it('should strip unsafe image objects from an object payload (mutated in place)', () => {
            const cfg = { wbCanvasJson: buildCanvas() };
            checkValidator.sanitizeWbCanvasJson(cfg);
            (typeof cfg.wbCanvasJson).should.equal('object');
            cfg.wbCanvasJson.objects.should.have.length(4);
        });

        it('should invoke onDrop for each dropped image', () => {
            const dropped = [];
            const cfg = { wbCanvasJson: JSON.stringify(buildCanvas()) };
            checkValidator.sanitizeWbCanvasJson(cfg, (msg, ctx) => dropped.push(ctx.src));
            dropped.should.have.length(unsafeImgs.length);
            unsafeImgs.forEach((s) => dropped.should.containEql(s));
        });

        it('should leave payload untouched when wbCanvasJson is malformed JSON string', () => {
            const cfg = { wbCanvasJson: 'not-json{' };
            checkValidator.sanitizeWbCanvasJson(cfg);
            cfg.wbCanvasJson.should.equal('not-json{');
        });

        it('should handle payloads without an objects array', () => {
            const cfg = { wbCanvasJson: JSON.stringify({ version: '5.3.0', background: '#fff' }) };
            checkValidator.sanitizeWbCanvasJson(cfg);
            const parsed = JSON.parse(cfg.wbCanvasJson);
            parsed.background.should.equal('#fff');
        });

        it('should not break case-mismatched image types (e.g. "Image")', () => {
            const cfg = {
                wbCanvasJson: JSON.stringify({
                    objects: [
                        { type: 'Image', src: 'http://127.0.0.1/x' },
                        { type: 'IMAGE', src: 'javascript:alert(1)' },
                        { type: 'image', src: safeImg },
                    ],
                }),
            };
            checkValidator.sanitizeWbCanvasJson(cfg);
            const parsed = JSON.parse(cfg.wbCanvasJson);
            parsed.objects.should.have.length(1);
            parsed.objects[0].src.should.equal(safeImg);
        });

        it('should drop unsafe URLs nested in other objects, and the other ways fabric.js loads one', () => {
            const url = 'http://10.0.0.1/a.svg';
            const safe = { type: 'group', objects: [{ type: 'image', src: 'data:image/png;base64,AA' }] };
            const cfg = {
                wbCanvasJson: JSON.stringify({
                    backgroundImage: { type: 'image', src: url },
                    background: '#000000',
                    objects: [
                        safe,
                        { type: 'group', objects: [{ type: 'image', src: url }] },
                        { type: 'group', objects: url },
                        { type: 'path', sourcePath: url },
                        { type: 'rect', fill: { type: 'pattern', source: url } },
                    ],
                }),
            };
            checkValidator.sanitizeWbCanvasJson(cfg);
            JSON.parse(cfg.wbCanvasJson).should.deepEqual({ background: '#000000', objects: [safe] });
        });
    });

    describe('6. sanitizeAvatarURL', () => {
        it('should keep normalized http(s) avatar URLs, including extensionless ones', () => {
            checkValidator
                .sanitizeAvatarURL('https://example.com/avatar.png')
                .should.equal('https://example.com/avatar.png');
            checkValidator
                .sanitizeAvatarURL('https://avatars.githubusercontent.com/u/1?v=4')
                .should.equal('https://avatars.githubusercontent.com/u/1?v=4');
            checkValidator.sanitizeAvatarURL('HTTP://Example.com').should.equal('http://example.com/');
        });

        it('should percent-encode quotes and angle brackets so the value cannot break out of an attribute', () => {
            const out = checkValidator.sanitizeAvatarURL('https://evil.com/x.png" onerror="alert(1)"<script>');
            out.should.be.a.String();
            out.should.not.containEql('"');
            out.should.not.containEql('<');
            out.should.not.containEql('>');
        });

        it('should reject non-http(s) schemes, invalid URLs and non-strings', () => {
            checkValidator.sanitizeAvatarURL('javascript:alert(1)').should.be.false();
            checkValidator.sanitizeAvatarURL('data:image/svg+xml,<svg onload=alert(1)>').should.be.false();
            checkValidator.sanitizeAvatarURL('file:///etc/passwd').should.be.false();
            checkValidator.sanitizeAvatarURL('" onerror="alert(1)').should.be.false();
            checkValidator.sanitizeAvatarURL('').should.be.false();
            checkValidator.sanitizeAvatarURL(false).should.be.false();
            checkValidator.sanitizeAvatarURL(null).should.be.false();
            checkValidator.sanitizeAvatarURL({}).should.be.false();
        });
    });

    describe('7. sanitizePeerName', () => {
        it('should keep ordinary names unchanged', () => {
            ['Tom & Jerry', "O'Brien", 'Ana "Ace" Lee', 'José 😀', 'miro@gmail.com', '50% off'].forEach((name) =>
                checkValidator.sanitizePeerName(name).should.equal(name)
            );
            checkValidator.sanitizePeerName('  spaced  ').should.equal('spaced');
        });

        it('should strip every HTML tag, keeping only the text', () => {
            checkValidator.sanitizePeerName('<b>Bob</b>').should.equal('Bob');
            checkValidator
                .sanitizePeerName('<a href=https://evil.example>Click to verify</a>')
                .should.equal('Click to verify');
            checkValidator.sanitizePeerName('<img src=https://attacker.example/t.png width=1>').should.equal('');
            checkValidator.sanitizePeerName('<img src=x onerror=alert(1)>Eve').should.equal('Eve');
        });

        it('should strip encoded and nested-encoded tags', () => {
            checkValidator.sanitizePeerName('x&lt;img src=y&gt;').should.equal('x');
            checkValidator.sanitizePeerName('%3Cimg%20src%3Dx%3EZed').should.equal('Zed');
            checkValidator.sanitizePeerName('&amp;lt;img&amp;gt;').should.equal('');
            checkValidator.sanitizePeerName('&amp;amp;lt;img src=x&amp;amp;gt;Q').should.equal('Q');
        });

        it('should never return a raw angle bracket', () => {
            ['a < b', '<<b>>x<</b>>', '<script>alert(1)</script>', '<svg><g onload=alert(1)>'].forEach((name) =>
                checkValidator.sanitizePeerName(name).should.not.match(/[<>]/)
            );
        });

        it('should be idempotent and match the value sanitized at join (checkXSS first)', () => {
            const checkXSS = require('../app/src/xss');
            ['Tom &amp; Jerry', 'a &lt; b', '&amp;lt;img&amp;gt;', '<b>Bob</b>', 'O&#39;Brien'].forEach((name) => {
                const stored = checkValidator.sanitizePeerName(checkXSS(name));
                checkValidator.sanitizePeerName(stored).should.equal(stored);
                checkValidator.sanitizePeerName(name).should.equal(stored);
            });
        });

        it('should return an empty string for non-strings', () => {
            checkValidator.sanitizePeerName(null).should.equal('');
            checkValidator.sanitizePeerName(undefined).should.equal('');
            checkValidator.sanitizePeerName(42).should.equal('');
            checkValidator.sanitizePeerName({}).should.equal('');
        });
    });

    describe('8. Room reactions GIF URL validation', () => {
        it('should accept https GIF URLs', () => {
            checkValidator.isValidRoomGifUrl('https://static.klipy.com/ii/abc/md.webp').should.be.true();
        });

        it('should reject non-https, malformed, oversized and non-string URLs', () => {
            [
                'http://static.klipy.com/ii/abc/md.webp',
                'javascript:alert(1)',
                'data:image/gif;base64,AAAA',
                'https://example.com/a.gif" onerror="alert(1)',
                'https://example.com/a b.gif',
                `https://example.com/${'a'.repeat(2048)}.gif`,
                'not a url',
                '',
                null,
                { url: 'https://example.com/a.gif' },
            ].forEach((url) => checkValidator.isValidRoomGifUrl(url).should.be.false());
        });
    });
});
