import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('the document has a language, skip link, main landmark, and polite announcer', () => {
  assert.match(html, /<html lang="en">/);
  assert.match(html, /class="skip-link" href="#main"/);
  assert.match(html, /<main id="main"/);
  assert.match(html, /id="announcer"[^>]*aria-live="polite"/);
  assert.doesNotMatch(html, /tabindex="[1-9]/);
});

test('learning supports are present and explicitly labelled', () => {
  for (const id of ['large-text', 'high-contrast', 'reduced-motion', 'auto-read', 'support-level']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /<label class="select-label" for="support-level">/);
  assert.match(html, /<summary>Learning supports<\/summary>/);
  assert.match(html, /<button id="home-button" type="button"/);
});

test('styles and dynamic content retain accessibility supports', () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.large-text/);
  assert.match(css, /\.high-contrast/);
  assert.match(app, /role="img" aria-label=/);
  assert.match(app, /aria-expanded=/);
  assert.match(app, /id="feedback"/);
});
