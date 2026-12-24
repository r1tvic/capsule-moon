// Renders a contact sheet of the cast for art review: node tools/sheet.mjs out.png id,id mood [viewBox]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out = '/tmp/sheet.png', ids = '', moods = 'calm', vb, cols = '3', scale = '0.5', mod = ''] = process.argv.slice(2);
await build({ entryPoints: ['src/art/sheet.ts'], bundle: true, format: 'esm', platform: 'node', outfile: '/tmp/sheet.mjs', logLevel: 'error' });
const m = await import('/tmp/sheet.mjs?' + Date.now());
const items = m.sheet(ids.split(',').filter(Boolean), moods.split(','), vb && vb !== '-' ? vb : undefined, +scale, mod);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium_headless_shell' });
const p = await b.newPage({ viewport: { width: 1500, height: 800 } });
await p.setContent(`<body style="margin:0;background:#5b4a66;display:grid;grid-template-columns:repeat(${cols},max-content);gap:8px">${items.join('')}</body>`);
await p.locator('body').screenshot({ path: out });
await b.close();
