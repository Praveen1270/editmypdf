// Run independently authored output checks in one reproducible command.
await import('./verify-core-edge-cases.mjs');
await import('./verify-conversion-regressions.mjs');
await import('./verify-tiff.mjs');

await import('./verify-tool-fixes.mjs');
