// UI restyle (Composio-style): font, type scale, theme default (login dark, signed-in app light, saved choice wins), nav unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.mjs';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('theme tokens: Plus Jakarta Sans with Inter fallback, one small type scale, no Geist', () => {
  const css = read('clinic-theme.css');
  assert.match(css, /family=Plus\+Jakarta\+Sans/);
  assert.match(css, /--font: "Plus Jakarta Sans", Inter/);
  for (const t of ['--fs-xs', '--fs-sm', '--fs-base: 13.5px', '--fs-h1: 20px', '--radius: 10px', '--r-ctl: 8px', '--ctl-h: 32px', '--field-h: 34px']) assert.ok(css.includes(t), 'token ' + t);
  assert.doesNotMatch(css, /Geist/);
  assert.doesNotMatch(read('clinic.html'), /Geist/);
});

test('owner app: login is dark, signed-in app is light, a saved choice always wins', () => {
  const html = read('clinic.html');
  // before first paint
  assert.match(html, /localStorage\.getItem\('as_theme'\);document\.documentElement\.dataset\.theme=\(t==='light'\|\|t==='dark'\)\?t:\(localStorage\.getItem\('aaas_clinic_token'\)\?'light':'dark'\)/);
  // on every render (covers sign-in, sign-out and the cross-tab storage event)
  assert.match(html, /function applyTheme\(\) \{[\s\S]{0,300}\(t === 'light' \|\| t === 'dark'\) \? t : \(token \? 'light' : 'dark'\)/);
  assert.match(html, /function render\(\) \{\s*applyTheme\(\);/);
  // the toggle still stores the explicit choice
  assert.match(html, /localStorage\.setItem\('as_theme', next\)/);
});

test('sign-in form keeps its hooks; nav keeps the same 9 items, each with an icon', () => {
  const html = read('clinic.html');
  assert.match(html, /<form class="panel stack" data-act="auth">/);
  assert.match(html, /href="\/api\/auth\/google\/start\?next=clinic"/);
  const nav = html.match(/const NAV = \[(.*?)\];/)[1];
  const ids = [...nav.matchAll(/\['(\w+)',/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['dash', 'front', 'crm', 'outreach', 'social', 'billing', 'approvals', 'skills', 'settings']);
  const icons = html.match(/const NAV_ICON = \{([\s\S]*?)\n\};/)[1];
  for (const id of ids) assert.ok(new RegExp('\\n  ' + id + ': \'').test('\n' + icons), 'icon for ' + id);
});

test('the design layer keeps the mobile rules it would otherwise override', () => {
  const html = read('clinic.html');
  const layer = html.slice(html.indexOf('Composio-style design layer'), html.indexOf('</style>'));
  assert.match(layer, /@media \(max-width:800px\) \{[\s\S]*\.side \{ width:auto;/);
  assert.match(layer, /@media \(max-width:800px\) \{[\s\S]*font-size:16px;/, 'inputs stay 16px on phones so iOS does not zoom');
});

test('/app (Workplace, Chief, Bot Mode): same font and theme rule as the owner app', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /Geist/);
  assert.match(html, /--sans:'Plus Jakarta Sans','Inter'/);
  assert.doesNotMatch(html, /<html[^>]*data-theme="dark"/, 'no hard-coded dark default');
  // no saved choice means light (this page is only reached signed in); a saved choice wins
  assert.match(html, /const t=localStorage\.getItem\('as_theme'\);document\.documentElement\.dataset\.theme=\(t==='light'\|\|t==='dark'\)\?t:'light'/);
  assert.match(html, /const theme=\(\)=>ST\.get\('as_theme'\)\|\|'light';/);
  assert.match(html, /UI-5: Composio-style restyle/);
});
