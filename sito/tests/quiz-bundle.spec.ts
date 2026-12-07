import { expect, test } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Open Election Compass si usa così com'è (ADR 0007): i file in public/vendor/
// sono quelli dei pacchetti npm @open-election-compass/client 2.0.0-alpha.5 e
// @open-election-compass/ui 0.13.1, byte per byte. Tarball, integrità e hash anche in CREDITS.md.
const VERSIONE = '2.0.0-alpha.5';
const SHA256: Record<string, string> = {
  // dist/open-election-compass.umd.min.js
  [`public/vendor/open-election-compass-${VERSIONE}.umd.min.js`]: '7029fc0ac2fcae13a8df3b990d6d820b4a105e088dc03c950f579022d078f4a2',
  // dist/style.css
  [`public/vendor/open-election-compass-${VERSIONE}.css`]: '6896a2462a055e914ef1f59a3143ae4b9a3c827f0dd0ebb27f8b3503ecb18e93',
  // src/locales/it.json del client: il bundle porta solo l'inglese
  [`public/vendor/open-election-compass-${VERSIONE}.it.json`]: '9baea69cf943794f00c257a456f60c29dec1b0151d2a9d793787c8a55fed61c9',
  // src/locales/it.json di @open-election-compass/ui 0.13.1, la UI inclusa nel bundle
  'public/vendor/open-election-compass-ui-0.13.1.it.json': '5e48d4feca24648a678c215206a07f39320cbdb19c96a955739b7007f046375e',
  // LICENSE del pacchetto, GPL-3.0
  'public/vendor/LICENSE-open-election-compass.txt': '3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986',
};

for (const [file, atteso] of Object.entries(SHA256)) {
  test(`${file} è quello della release ${VERSIONE}, senza modifiche`, () => {
    expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(atteso);
  });
}

test('la licenza accanto al bundle è la GPL-3.0', () => {
  expect(readFileSync('public/vendor/LICENSE-open-election-compass.txt', 'utf8')).toContain('GNU GENERAL PUBLIC LICENSE\n                       Version 3');
});
