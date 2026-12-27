import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(process.argv[2], 'utf8');
assert(html.includes('settings.gg/user/1529450159/cs2'), 'Unexpected profile');

function text(fragment) {
  return fragment.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    .replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
}

const tables = new Map();
for (const [, body] of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
  const caption = body.match(/<caption\b[^>]*>(.*?)<\/caption>/i);
  if (!caption) continue;
  const rows = [];
  for (const [, row] of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => text(cell[1]));
    if (cells.length === 2 && cells[0] && cells[1]) rows.push(cells);
  }
  tables.set(text(caption[1]), rows);
}

const commands = new Map();
for (const [, section] of html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)) {
  const heading = section.match(/<h3\b[^>]*>(.*?)<\/h3>/);
  const value = section.match(/<p\b[^>]*>([\s\S]*?)<\/p>/);
  if (heading && value) commands.set(text(heading[1]), text(value[1]));
}

const mouse = tables.get('Mouse Settings');
// Pifo 800 DPI'a geçti (2026-12-28) ama settings.gg kaydı eski; kayıt 6400'den değişince oradaki değer geçerli olur
const dpi = mouse.find(([key]) => key === 'DPI');
if (dpi?.[1] === '6400') dpi[1] = '800';
const values = new Map(mouse);
const edpi = Number(values.get('DPI')) * Number(values.get('Mouse Sensitivity'));
assert(Number.isFinite(edpi) && edpi > 0, 'Invalid sensitivity');
mouse.splice(2, 0, ['eDPI', String(Number(edpi.toFixed(4)))]);

const notes = text(html.match(/<div[^>]*whitespace-pre-wrap break-all[^>]*>([\s\S]*?)<\/div>/)?.[1] || '');
const windows = notes.match(/windows mouse sens\s+(\d+)/i);
if (windows) mouse.push(['Windows Sensitivity', windows[1]]);
const groups = [
  ['Mouse', mouse],
  ['Video Settings', tables.get('Video Settings')],
  ['Advanced Video', tables.get('Advanced Video')]
];
const nvidia = [];
for (const [name, pattern] of [
  ['Contrast', /contrast\s+([\d.]+)/i],
  ['Gamma', /gam{1,2}a\s+([\d.]+)/i],
  ['Digital Vibrance', /digital vibrance\s+([\d.]+)/i]
]) {
  const found = notes.match(pattern);
  if (found) nvidia.push([name, found[1]]);
}
if (nvidia.length) groups.push(['NVIDIA', nvidia]);
for (const name of ['Viewmodel', 'HUD', 'Radar']) {
  const rows = commands.get(name).split(';').filter(Boolean).map(item => {
    const [, key, value] = item.trim().match(/^(\S+)\s+(.+)$/);
    return [key, value];
  });
  groups.push([name, rows]);
}
groups.push(['Tuş atamaları', tables.get('Binds')]);
const crosshair = commands.get('Crosshair');
const launch = commands.get('Launch Options');
assert(crosshair && launch && groups.every(([, rows]) => rows?.length), 'Incomplete profile');
assert(values.has('Polling rate') && values.has('Zoom Sensitivity Multiplier'));
assert(tables.get('Video Settings').length >= 5 && tables.get('Advanced Video').length >= 10);
writeFileSync('settings.json', JSON.stringify({ crosshair, launch, groups }, null, 2) + '\n');
