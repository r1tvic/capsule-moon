// Drives the real game in headless Chrome and takes screenshots. usage: node tools/play.mjs <script.mjs> [WxH]
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const [w, h] = (process.argv[3] ?? '1280x720').split('x').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < h, isMobile: w < h });
const p = await ctx.newPage();
const errs = [];
p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) errs.push(m.type() + ' ' + m.text().slice(0, 500)); });
p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + '\n' + (e.stack ?? '').slice(0, 500)));
await p.goto(process.env.URL ?? 'http://localhost:5199/');
await p.waitForFunction('window.cm', null, { timeout: 60000 });
const shot = async (n) => { await p.screenshot({ path: `/tmp/p-${n}.png` }); console.log('shot', n); };
try { await (await import(pathToFileURL(process.argv[2]).href)).default({ p, shot, w, h }); } catch (e) { console.log('SCRIPT', e.message.slice(0, 600)); await shot('fail'); }
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no console errors');
await b.close();
