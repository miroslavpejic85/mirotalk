'use strict';

Scalar.createApiReference('#app', {
    url: './openapi.json',
    // Keep the docs page self-contained: nothing is sent to or loaded from third parties
    telemetry: false,
    withDefaultFonts: false,
    agent: { disabled: true },
    mcp: { disabled: true },
    showDeveloperTools: 'never',
    hideClientButton: true,
});
