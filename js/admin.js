'use strict';
// ATTENZIONE: la password è solo un filtro lato browser, non è una vera sicurezza.
// Per cambiarla: calcola lo SHA-256 della nuova password e incollalo qui sotto.
// Password iniziale: "cambiami"
const PW_HASH = 'a45090e56b7639cae365ee553d321fe8ef76300adcab875a064bb3f0abbc08d0';
const DRAFT_KEY = 'prodotti-bozza';
const $ = s => document.querySelector(s);
let data = { prodotti: [], venduti: [] }, tab = 'prodotti', editId = null;

const sha256 = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
  .map(b => b.toString(16).padStart(2, '0')).join('');

$('#login').addEventListener('submit', async e => {
  e.preventDefault();
  if (await sha256($('#pw').value) === PW_HASH) { sessionStorage.setItem('ok', '1'); avvia(); }
  else $('#login-msg').textContent = 'Password errata.';
});

async function avvia() {
  $('#login').hidden = true; $('#app').hidden = false;
  try { data = JSON.parse(localStorage.getItem(DRAFT_KEY)) || await daSito(); } catch { data = await daSito(); }
  disegna();
}
async function daSito() {
  const r = await fetch('prodotti.json', { cache: 'no-cache' });
  const d = await r.json();
  return { prodotti: d.prodotti || [], venduti: d.venduti || [] };
}
const salvaBozza = () => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(data)); } catch {} };

function disegna() {
  const v = tab === 'venduti';
  $('#campo-prezzo').hidden = $('#campo-desc').hidden = $('#campo-disp').hidden = v;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('primary', b.dataset.tab === tab));
  $('#titolo-form').textContent = editId ? 'Modifica elemento' : (v ? 'Nuovo lavoro consegnato' : 'Nuovo prodotto in vendita');
  $('#elenco').replaceChildren(...data[tab].map(x => {
    const row = document.createElement('div'); row.className = 'item';
    const img = Object.assign(document.createElement('img'), { src: x.immagine, alt: '', loading: 'lazy' });
    const s = document.createElement('span'); s.textContent = `${x.titolo} – ${x.categoria}${x.prezzo ? ' – €' + x.prezzo : ''}${x.disponibile === false ? ' (venduto)' : ''}`;
    const mod = Object.assign(document.createElement('button'), { textContent: 'Modifica', onclick: () => carica(x) });
    const del = Object.assign(document.createElement('button'), { textContent: 'Elimina', onclick: () => {
      if (confirm('Eliminare "' + x.titolo + '"?')) { data[tab] = data[tab].filter(y => y !== x); salvaBozza(); disegna(); } } });
    row.append(img, s, mod, del); return row;
  }));
}

function carica(x) {
  editId = x.id;
  const f = $('#form');
  ['titolo', 'categoria', 'prezzo', 'descrizione', 'immagine'].forEach(k => { if (f[k]) f[k].value = x[k] ?? ''; });
  f.disponibile.checked = x.disponibile !== false;
  anteprima(); disegna(); f.scrollIntoView({ behavior: 'smooth' });
}
function reset() { editId = null; $('#form').reset(); $('#form').immagine.value = 'images/placeholder.svg'; anteprima(); disegna(); }
function anteprima(url) {
  const p = $('#preview'); p.src = url || $('#form').immagine.value; p.hidden = false;
}

$('#file').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  $('#form').immagine.value = 'images/prodotti/' + file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  anteprima(URL.createObjectURL(file));
});

$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = tab === 'venduti';
  const item = { id: editId ?? Date.now(), titolo: f.titolo.value.trim(), categoria: f.categoria.value.trim(), immagine: f.immagine.value.trim() };
  if (!v) Object.assign(item, { prezzo: Number(f.prezzo.value) || undefined, descrizione: f.descrizione.value.trim(), disponibile: f.disponibile.checked });
  const i = data[tab].findIndex(x => x.id === editId);
  if (i >= 0) data[tab][i] = item; else data[tab].push(item);
  salvaBozza(); reset();
});
$('#annulla').addEventListener('click', reset);

document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; reset(); }));

$('#scarica').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'prodotti.json' });
  a.click(); URL.revokeObjectURL(a.href);
});
$('#ricarica').addEventListener('click', async () => {
  if (!confirm('Scartare la bozza e ricaricare il file pubblicato?')) return;
  localStorage.removeItem(DRAFT_KEY); data = await daSito(); reset();
});

if (sessionStorage.getItem('ok')) avvia();
