'use strict';
const $ = s => document.querySelector(s);
const fmtPrezzo = n => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const el = (tag, attrs = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), attrs);
  kids.forEach(k => e.append(k));
  return e;
};

/* Card */
const cardProdotto = p => el('article', { className: 'card' + (p.disponibile ? '' : ' sold-out') },
  el('img', { src: p.immagine, alt: p.titolo, loading: 'lazy', width: 600, height: 750 }),
  el('h3', { textContent: p.titolo }),
  el('div', { className: 'meta', textContent: `${p.categoria} – ${p.prezzo ? fmtPrezzo(p.prezzo) : 'prezzo su richiesta'}${p.disponibile ? '' : ' (venduto)'}` }),
  el('p', { textContent: p.descrizione || '' }));

const cardVenduto = v => el('article', { className: 'card archivio' },
  el('img', { src: v.immagine, alt: v.titolo, loading: 'lazy', width: 600, height: 750 }),
  el('h3', { textContent: v.titolo }),
  el('div', { className: 'meta', textContent: v.categoria }));

/* Slider orizzontale con filtri (usato da catalogo e venduti) */
function slider(id, items, cardFn) {
  const track = $(`#${id}-track`), box = $(`#${id}-filtri`), msg = $(`#${id}-msg`);
  let filtro = 'Tutti';

  const renderCards = () => {
    const lista = items.filter(x => filtro === 'Tutti' || x.categoria === filtro);
    msg.textContent = lista.length ? '' : 'Nessun elemento in questa categoria.';
    track.replaceChildren(...lista.map(cardFn));
    track.scrollTo({ left: 0 });
  };
  const renderFiltri = () => {
    box.replaceChildren(...['Tutti', ...new Set(items.map(x => x.categoria))].map(cat => {
      const b = el('button', { className: 'chip', type: 'button', textContent: cat });
      b.setAttribute('aria-pressed', cat === filtro);
      b.addEventListener('click', () => { filtro = cat; renderFiltri(); renderCards(); });
      return b;
    }));
  };
  const scorri = dir => {
    const card = track.querySelector('.card');
    track.scrollBy({ left: dir * (card ? card.offsetWidth + 24 : 300), behavior: 'smooth' });
  };
  $(`#${id}-prev`).addEventListener('click', () => scorri(-1));
  $(`#${id}-next`).addEventListener('click', () => scorri(1));
  renderFiltri(); renderCards();
}

async function carica() {
  try {
    const res = await fetch('prodotti.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    slider('catalogo', data.prodotti || [], cardProdotto);
    slider('venduti', data.venduti || [], cardVenduto);
  } catch (err) {
    $('#catalogo-msg').textContent = 'Non riesco a caricare i prodotti. Apri il sito tramite un server (non con doppio clic sul file).';
    console.error(err);
  }
}

/* Indice: voce attiva */
const sezioni = [...document.querySelectorAll('main section[id]')];
const links = [...document.querySelectorAll('#indice a')];
const osservatore = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting) links.forEach(a => a.classList.toggle('active', a.hash === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
sezioni.forEach(s => osservatore.observe(s));

/* Dissolvenza graduale: ogni sezione sfuma mentre esce dall'alto dello schermo */
const ridotto = matchMedia('(prefers-reduced-motion: reduce)');
let inAttesa = false;
function sfuma() {
  const zona = innerHeight * 0.6;
  sezioni.forEach(s => {
    const fondo = s.getBoundingClientRect().bottom;
    s.style.opacity = ridotto.matches ? 1 : Math.min(1, Math.max(0, fondo / zona)).toFixed(3);
  });
  inAttesa = false;
}
const richiediSfuma = () => { if (!inAttesa) { inAttesa = true; requestAnimationFrame(sfuma); } };
addEventListener('scroll', richiediSfuma, { passive: true });
addEventListener('resize', richiediSfuma);
sfuma();

$('#anno').textContent = new Date().getFullYear();
carica();
