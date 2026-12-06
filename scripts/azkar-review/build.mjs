// Baut docs/azkar-review.html: alle Azkar und Duas auf einer Seite, mit einem
// Notizfeld pro Eintrag. Gedacht zum Gegenlesen und Kommentieren, nicht zum
// Ausliefern.
//
// Die Daten in src/data/ sind generiert (import_azkar.py). Diese Seite liest
// sie nur, deshalb nach jedem Neu-Import einmal hier durchlaufen lassen:
//   node scripts/azkar-review/build.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const DATA = `${ROOT}/frontend/suhba/src/data`
const OUT = `${ROOT}/docs/azkar-review.html`

const SOURCES = [
  { file: 'azkarSabah.ts', key: 'AZKAR_SABAH', collection: 'Sabah' },
  { file: 'azkarMasa.ts', key: 'AZKAR_MASA', collection: "Masa'" },
  { file: 'dhikr.ts', key: 'DHIKR_LIST', collection: 'Dhikr' },
]

function readList({ file, key, collection }) {
  const src = readFileSync(`${DATA}/${file}`, 'utf8')
  const marker = `${key}: Dhikr[] =`
  const at = src.indexOf(marker)
  if (at === -1) throw new Error(`${key} nicht gefunden in ${file}`)
  const literal = src.slice(src.indexOf('[', at))
  const rows = new Function(`return ${literal}`)()
  if (!Array.isArray(rows) || rows.length === 0) throw new Error(`${key} ist leer`)
  return rows.map((r) => ({ ...r, collection, file }))
}

const entries = SOURCES.flatMap(readList)

const ids = entries.map((e) => e.id)
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
if (dupes.length) throw new Error(`Doppelte ids: ${dupes.join(', ')}`)

const html = String.raw`<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Azkar Review</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap" rel="stylesheet">
<style>
  :root {
    --primary-dark: #323B24;
    --primary: #485530;
    --moss: #5A6840;
    --sage: #7A8560;
    --sage-light: #A8B28A;
    --sage-tint: #E0D8C8;
    --cream-bg: #EBE0CC;
    --cream-card: #F7F2E8;
    --border: #D4C9B0;
    --sand: #B89A70;
    --text-dark: #252818;
    --text-muted: #5E5E46;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--cream-bg);
    color: var(--text-dark);
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    line-height: 1.5;
  }
  header {
    position: sticky; top: 0; z-index: 10;
    background: var(--primary);
    color: var(--cream-card);
    padding: 14px 16px;
    box-shadow: 0 2px 10px rgba(37,40,24,.25);
  }
  .bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; max-width: 820px; margin: 0 auto; }
  h1 { font-family: 'Amiri', serif; font-size: 20px; margin: 0; flex: 1 1 auto; }
  .count { font-size: 12px; color: var(--sage-light); white-space: nowrap; }
  input[type=search] {
    flex: 1 1 180px; min-width: 0;
    padding: 7px 11px; border-radius: 20px;
    border: 1px solid var(--sage); background: var(--cream-card);
    color: var(--text-dark); font-size: 14px;
  }
  .pills { display: flex; gap: 6px; flex-wrap: wrap; }
  .pill {
    padding: 5px 13px; border-radius: 20px; font-size: 13px; cursor: pointer;
    border: 1px solid var(--sage-light); background: transparent; color: var(--cream-card);
  }
  .pill[aria-pressed=true] { background: var(--cream-card); color: var(--primary); font-weight: 600; }
  button.action {
    padding: 7px 13px; border-radius: 20px; font-size: 13px; cursor: pointer;
    border: 1px solid var(--sage-light); background: var(--moss); color: var(--cream-card);
  }
  button.action:hover { background: var(--primary-dark); }
  main { max-width: 820px; margin: 0 auto; padding: 16px; }
  .warn {
    display: none; margin: 0 0 14px; padding: 10px 13px; border-radius: 11px;
    border: 1px solid var(--sand); background: #F3E6D2; font-size: 13px;
  }
  .warn.show { display: block; }
  .group { font-size: 10px; text-transform: uppercase; letter-spacing: .1em;
           color: var(--text-muted); margin: 24px 0 8px; }
  .card {
    background: var(--cream-card); border: 1px solid var(--border);
    border-radius: 11px; padding: 14px; margin-bottom: 12px;
  }
  .card.hidden { display: none; }
  .card.noted { border-color: var(--moss); border-width: 2px; }
  .head { display: flex; gap: 8px; align-items: baseline; flex-wrap: wrap; margin-bottom: 8px; }
  .title { font-family: 'Amiri', serif; font-size: 17px; font-weight: 700; flex: 1 1 auto; }
  .id { font-family: ui-monospace, monospace; font-size: 11px; color: var(--text-muted);
        background: var(--sage-tint); padding: 2px 7px; border-radius: 20px; }
  .badge { font-size: 11px; background: var(--sand); color: #fff; padding: 2px 8px; border-radius: 20px; }
  .ar { font-family: 'Amiri', serif; font-size: 23px; direction: rtl; text-align: right;
        line-height: 1.9; margin: 10px 0; }
  .untitled { font-weight: 400; font-style: italic; color: var(--text-muted); }
  .latin { font-family: Georgia, serif; font-style: italic; color: var(--text-muted);
           font-size: 14px; margin-bottom: 6px; }
  .de { margin-bottom: 4px; }
  .en { color: var(--text-muted); font-size: 14px; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 3px 12px;
       margin: 10px 0 0; font-size: 13px; border-top: 1px solid var(--border); padding-top: 10px; }
  dt { color: var(--text-muted); font-size: 10px; text-transform: uppercase; letter-spacing: .08em; padding-top: 3px; }
  dd { margin: 0; }
  label.note { display: block; margin-top: 12px; font-size: 10px; text-transform: uppercase;
               letter-spacing: .1em; color: var(--text-muted); }
  textarea {
    width: 100%; min-height: 56px; margin-top: 5px; padding: 9px 11px;
    border: 1px solid var(--border); border-radius: 11px; background: #fff;
    font: inherit; font-size: 14px; resize: vertical;
  }
  textarea:focus { outline: 2px solid var(--moss); outline-offset: 1px; }
  .empty { text-align: center; color: var(--text-muted); padding: 40px 0; display: none; }
  .empty.show { display: block; }
  footer { max-width: 820px; margin: 0 auto; padding: 0 16px 48px; color: var(--text-muted); font-size: 12px; }
</style>
</head>
<body>
<header>
  <div class="bar">
    <h1>Azkar Review</h1>
    <span class="count" id="count"></span>
  </div>
  <div class="bar" style="margin-top:10px">
    <input type="search" id="q" placeholder="Suchen in Titel, Text, Quelle …" aria-label="Suchen">
    <div class="pills" id="pills" role="group" aria-label="Sammlung filtern"></div>
  </div>
  <div class="bar" style="margin-top:10px">
    <button class="action" id="copy">Notizen kopieren</button>
    <button class="action" id="download">Als Markdown speichern</button>
    <button class="action" id="onlyNoted" aria-pressed="false">Nur kommentierte</button>
  </div>
</header>

<main>
  <p class="warn" id="warn">
    Dieser Browser speichert nichts lokal. Deine Notizen sind weg, sobald du die Seite schließt,
    also vorher auf <strong>Als Markdown speichern</strong> klicken.
  </p>
  <div id="list"></div>
  <p class="empty" id="empty">Nichts gefunden.</p>
</main>

<footer>
  Generiert aus <code>frontend/suhba/src/data/</code> mit <code>scripts/azkar-review/build.mjs</code>.
  Die Daten selbst stammen aus der Azkar-Tabelle und werden nicht hier, sondern im Importer geändert.
</footer>

<script>
const ENTRIES = __DATA__;
const STORE = 'suhba.azkar-review.notes';

let notes = {};
let storageOk = true;
try {
  notes = JSON.parse(localStorage.getItem(STORE) || '{}');
} catch (e) {
  storageOk = false;
}
if (!storageOk) document.getElementById('warn').classList.add('show');

function save() {
  if (!storageOk) return;
  try { localStorage.setItem(STORE, JSON.stringify(notes)); }
  catch (e) { storageOk = false; document.getElementById('warn').classList.add('show'); }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const short = (s) => {
  const flat = String(s || '').replace(/\s+/g, ' ').trim();
  return flat.length > 44 ? flat.slice(0, 44) + ' …' : flat;
};

function row(dt, dd) {
  return dd ? '<dt>' + esc(dt) + '</dt><dd>' + esc(dd) + '</dd>' : '';
}

const list = document.getElementById('list');
let html = '';
let lastCollection = null;
for (const e of ENTRIES) {
  if (e.collection !== lastCollection) {
    html += '<p class="group">' + esc(e.collection) + '</p>';
    lastCollection = e.collection;
  }
  html += [
    '<article class="card" data-id="' + esc(e.id) + '" data-collection="' + esc(e.collection) + '">',
    '  <div class="head">',
    // Elf Karten tragen bewusst keinen Titel. Statt einer leeren Zeile steht dann
    // der Anfang der Umschrift da, damit die Karte trotzdem ansprechbar bleibt.
    e.title
      ? '    <span class="title">' + esc(e.title) + '</span>'
      : '    <span class="title untitled">' + esc(short(e.latin)) + '</span>',
    '    <span class="badge">' + esc(e.count) + '</span>',
    '    <span class="id">' + esc(e.id) + '</span>',
    '  </div>',
    '  <p class="ar">' + esc(e.ar) + '</p>',
    '  <p class="latin">' + esc(e.latin) + '</p>',
    '  <p class="de">' + esc(e.de) + '</p>',
    e.en ? '  <p class="en">' + esc(e.en) + '</p>' : '',
    '  <dl>',
    row('Anlass', e.when),
    row('Quelle', e.source),
    row('Einstufung', e.grading),
    row('Hinweis', e.note),
    row('Datei', e.file),
    '  </dl>',
    '  <label class="note">Deine Notiz',
    '    <textarea data-note="' + esc(e.id) + '" placeholder="Was soll hier anders werden?"></textarea>',
    '  </label>',
    '</article>',
  ].join('\n');
}
list.innerHTML = html;

for (const ta of list.querySelectorAll('textarea')) {
  const id = ta.dataset.note;
  ta.value = notes[id] || '';
  ta.closest('.card').classList.toggle('noted', !!ta.value.trim());
  ta.addEventListener('input', () => {
    const v = ta.value.trim();
    if (v) notes[id] = ta.value; else delete notes[id];
    ta.closest('.card').classList.toggle('noted', !!v);
    save();
    render();
  });
}

const collections = [...new Set(ENTRIES.map((e) => e.collection))];
let active = 'Alle';
let onlyNoted = false;

const pills = document.getElementById('pills');
pills.innerHTML = ['Alle', ...collections]
  .map((c) => '<button class="pill" data-c="' + esc(c) + '" aria-pressed="' + (c === 'Alle') + '">' + esc(c) + '</button>')
  .join('');
pills.addEventListener('click', (ev) => {
  const b = ev.target.closest('.pill');
  if (!b) return;
  active = b.dataset.c;
  for (const p of pills.querySelectorAll('.pill')) p.setAttribute('aria-pressed', String(p === b));
  render();
});

const onlyBtn = document.getElementById('onlyNoted');
onlyBtn.addEventListener('click', () => {
  onlyNoted = !onlyNoted;
  onlyBtn.setAttribute('aria-pressed', String(onlyNoted));
  render();
});

const q = document.getElementById('q');
q.addEventListener('input', render);

function haystack(e) {
  return [e.title, e.ar, e.latin, e.de, e.en, e.when, e.source, e.grading, e.note, e.id]
    .filter(Boolean).join(' ').toLowerCase();
}

function render() {
  const term = q.value.trim().toLowerCase();
  let shown = 0;
  for (const card of list.querySelectorAll('.card')) {
    const e = ENTRIES.find((x) => x.id === card.dataset.id);
    const hit =
      (active === 'Alle' || e.collection === active) &&
      (!onlyNoted || !!notes[e.id]) &&
      (!term || haystack(e).includes(term));
    card.classList.toggle('hidden', !hit);
    if (hit) shown++;
  }
  for (const g of list.querySelectorAll('.group')) {
    let n = g.nextElementSibling;
    let any = false;
    while (n && n.classList.contains('card')) { if (!n.classList.contains('hidden')) any = true; n = n.nextElementSibling; }
    g.style.display = any ? '' : 'none';
  }
  document.getElementById('empty').classList.toggle('show', shown === 0);
  const noted = Object.keys(notes).length;
  document.getElementById('count').textContent =
    noted + ' von ' + ENTRIES.length + ' kommentiert' + (shown !== ENTRIES.length ? ' · ' + shown + ' sichtbar' : '');
}

function markdown() {
  const lines = ['# Azkar Review', '', 'Stand: ' + new Date().toLocaleString('de-AT'), ''];
  const noted = ENTRIES.filter((e) => notes[e.id]);
  if (noted.length === 0) {
    lines.push('Keine Notizen.');
  } else {
    let last = null;
    for (const e of noted) {
      if (e.collection !== last) { lines.push('## ' + e.collection, ''); last = e.collection; }
      lines.push('### ' + (e.title || short(e.latin)) + ' [' + e.id + ', ' + e.file + ']');
      lines.push('');
      lines.push('> ' + e.de);
      lines.push('');
      lines.push(notes[e.id].trim());
      lines.push('');
    }
  }
  return lines.join('\n');
}

document.getElementById('copy').addEventListener('click', async (ev) => {
  const text = markdown();
  try {
    await navigator.clipboard.writeText(text);
    ev.target.textContent = 'Kopiert';
  } catch (err) {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); ev.target.textContent = 'Kopiert'; }
    catch (e2) { ev.target.textContent = 'Kopieren ging nicht'; }
    ta.remove();
  }
  setTimeout(() => { ev.target.textContent = 'Notizen kopieren'; }, 1800);
});

document.getElementById('download').addEventListener('click', () => {
  const blob = new Blob([markdown()], { type: 'text/markdown;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'azkar-feedback.md';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

render();
</script>
</body>
</html>
`.replace('__DATA__', JSON.stringify(entries))

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, html)
console.log(`${entries.length} Eintraege -> ${OUT}`)
