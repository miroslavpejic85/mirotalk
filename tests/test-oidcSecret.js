'use strict';

require('should');

const { getOidcSecretProblem } = require('../app/src/oidcSecret');

describe('test-oidcSecret', () => {
    const strong = 'a'.repeat(64);

    it('refuses a missing or publicly known secret, also inside a rotation list', () => {
        for (const secret of [undefined, '', '  ', [], [strong, '']]) {
            getOidcSecretProblem(secret).should.match(/not set/);
        }
        for (const secret of ['mirotalk-p2p-oidc-secret', [strong, 'mirotalk-p2p-oidc-secret']]) {
            getOidcSecretProblem(secret).should.match(/publicly known/);
        }
    });

    it('accepts a custom secret or a list of them', () => {
        (getOidcSecretProblem(strong) === null).should.be.true();
        (getOidcSecretProblem([strong, 'b'.repeat(64)]) === null).should.be.true();
    });
});
