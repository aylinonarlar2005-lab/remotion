// Einzelbilder zur Kontrolle: node tools/stills.mjs <ordner> 0 30 75 ...
import {bundle} from '@remotion/bundler';
import {openBrowser, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [dir, ...frames] = process.argv.slice(2);
const browserExecutable = process.env.CHROME ?? null;
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const puppeteerInstance = await openBrowser('chrome', {browserExecutable});
const composition = await selectComposition({serveUrl, id: 'MirukiDjNacht', puppeteerInstance, browserExecutable});
for (const f of frames) await renderStill({serveUrl, composition, frame: Number(f), output: path.join(dir, `f${f.padStart(3, '0')}.png`), scale: Number(process.env.SCALE ?? 1), puppeteerInstance, browserExecutable});
await puppeteerInstance.close({silent: true});
